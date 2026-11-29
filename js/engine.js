/* Engine inti 3D Diorama (Three.js r128 WebGL) + fallback Mode B:
   - Palet & konstanta warna terpusat (tanpa #000000 / #FFFFFF murni)
   - Library easing lengkap & sistem keyframe track(t)
   - Rig kamera sinematik (FOV 26-34 deg) + shot list per adegan
   - Transisi deterministik antar adegan (zoom-through, whip-pan, iris)
   - Pool label HTML terproyeksi 3D->2D bebas alokasi ulang tiap frame */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp;

  /* 1. Palet Diorama Kertas Hangat (satu sumber kebenaran CSS + Three.js) */
  A.PALETTE = {
    paper: '#F3EAD8',
    cream: '#FAF5EA',
    floor: '#E4D6BA',
    ink: '#1F2A2E',
    teal: '#1F6F6B',
    terracotta: '#D2603A',
    mustard: '#E3A92B',
    sage: '#8FB39A',
    dustyBlue: '#4C6A8A',
    shadowTint: '#3B2F2A',
    skinA: '#E8B890',
    skinB: '#DFAB82',
    wood: '#C5A27B',
    woodDark: '#8F6F4E'
  };

  A.STATUS_COLOR = {
    200: A.PALETTE.sage,
    301: A.PALETTE.mustard,
    404: A.PALETTE.terracotta,
    500: A.PALETTE.ink,
    '500_accent': A.PALETTE.terracotta
  };

  /* 2. Konstanta & Fungsi Easing Lengkap */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  var Ease = {
    linear: function (x) { return clamp(x, 0, 1); },
    smoothstep: function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); },
    easeInCubic: function (x) { x = clamp(x, 0, 1); return x * x * x; },
    easeOutCubic: function (x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); },
    easeInOutCubic: function (x) {
      x = clamp(x, 0, 1);
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    },
    easeOutBack: function (x, s) {
      x = clamp(x, 0, 1);
      var c1 = s == null ? 1.70158 : s;
      var c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    },
    easeOutElastic: function (x) {
      x = clamp(x, 0, 1);
      if (x === 0 || x === 1) return x;
      return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
    },
    easeOutBounce: function (x) {
      x = clamp(x, 0, 1);
      var n1 = 7.5625, d1 = 2.75;
      if (x < 1 / d1) return n1 * x * x;
      if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
      if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
      return n1 * (x -= 2.625 / d1) * x + 0.984375;
    },
    spring: function (x, damping, freq) {
      x = clamp(x, 0, 1);
      if (x === 0 || x === 1) return x;
      var d = damping == null ? 6.5 : damping;
      var w = freq == null ? 14 : freq;
      return 1 - Math.exp(-d * x) * Math.cos(w * x);
    }
  };
  A.Ease = Ease;

  /* 3. Sistem Keyframe & Track */
  function phase(t, t0, t1) {
    if (t1 <= t0) return t >= t1 ? 1 : 0;
    return clamp((t - t0) / (t1 - t0), 0, 1);
  }

  function lerpVal(a, b, k) {
    if (Array.isArray(a)) {
      var out = new Array(a.length);
      for (var i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * k;
      return out;
    }
    return a + (b - a) * k;
  }

  function track(t, t0, t1, from, to, easeFn) {
    var raw = phase(t, t0, t1);
    var fn = typeof easeFn === 'string' ? (Ease[easeFn] || Ease.easeInOutCubic) : (easeFn || Ease.easeInOutCubic);
    return lerpVal(from, to, fn(raw));
  }

  function keyframes(t, keys) {
    if (!keys || !keys.length) return 0;
    if (t <= keys[0].t) return keys[0].v;
    for (var i = 1; i < keys.length; i++) {
      if (t <= keys[i].t) {
        var a = keys[i - 1], b = keys[i];
        return track(t, a.t, b.t, a.v, b.v, b.ease || Ease.easeInOutCubic);
      }
    }
    return keys[keys.length - 1].v;
  }

  A.Track = {
    clamp: clamp,
    phase: phase,
    lerp: lerpVal,
    track: track,
    keyframes: keyframes
  };

  /* 4. Generator Tekstur Kertas Prosedural (bebas CORS untuk file://) */
  var texCache = {};
  A.makePaperTexture = function (hexColor, grainAmount) {
    var key = hexColor + '_' + (grainAmount || 10);
    if (texCache[key] || !window.THREE) return texCache[key] || null;
    var size = 128;
    var c = document.createElement('canvas');
    c.width = size; c.height = size;
    var g = c.getContext('2d');
    g.fillStyle = hexColor;
    g.fillRect(0, 0, size, size);
    var img = g.getImageData(0, 0, size, size);
    var d = img.data;
    var amp = grainAmount == null ? 10 : grainAmount;
    /* LCG deterministik agar pola kertas konsisten di tiap run */
    var seed = 1337;
    for (var i = 0; i < d.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      var n = ((seed / 2147483647) - 0.5) * 2 * amp;
      d[i] = clamp(d[i] + n, 0, 255);
      d[i + 1] = clamp(d[i + 1] + n * 0.95, 0, 255);
      d[i + 2] = clamp(d[i + 2] + n * 0.85, 0, 255);
    }
    g.putImageData(img, 0, 0);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    texCache[key] = tex;
    return tex;
  };

  /* 5. Engine WebGL Three.js r128 + Shot List Kamera + Label Pool */
  var STAGE_W = 1920, STAGE_H = 1080;
  var TRANSITION_HALF = 0.32;
  var TRANSITION_TYPES = [
    'zoom-through', /* 1 -> 2 */
    'whip-pan',     /* 2 -> 3 */
    'iris',         /* 3 -> 4 */
    'whip-pan',     /* 4 -> 5 */
    'iris',         /* 5 -> 6 */
    'whip-pan',     /* 6 -> 7 */
    'zoom-through', /* 7 -> 8 */
    'zoom-through', /* 8 -> 9 */
    'whip-pan'      /* 9 -> 10 */
  ];

  A.createEngine = function (opts) {
    var canvas = opts.canvas;
    var svgFallback = opts.svgFallback;
    var labelsLayer = opts.labelsLayer;
    var transLayer = opts.transLayer;
    var irisCircle = opts.irisCircle;
    var whipPanel = opts.whipPanel;

    var hasWebGL = false;
    var renderer = null, camera = null, rootScene = null;
    var _projVec = null;
    var freezeCamera = false;

    if (window.THREE && canvas) {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas: canvas,
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance'
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(STAGE_W, STAGE_H, false);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;

        rootScene = new THREE.Scene();
        rootScene.background = new THREE.Color(A.PALETTE.paper);
        rootScene.fog = new THREE.Fog(A.PALETTE.paper, 52, 105);

        camera = new THREE.PerspectiveCamera(28, STAGE_W / STAGE_H, 0.5, 160);
        camera.position.set(0, 6.5, 18);
        camera.lookAt(0, 1.8, 0);
        _projVec = new THREE.Vector3();
        hasWebGL = true;
      } catch (err) {
        hasWebGL = false;
      }
    }

    if (canvas) canvas.style.display = hasWebGL ? 'block' : 'none';
    if (svgFallback) svgFallback.style.display = hasWebGL ? 'none' : 'block';

    /* Pool elemen HTML label (tanpa alokasi DOM tiap frame) */
    var LABEL_POOL_SIZE = 24;
    var labelPool = [];
    var labelMeta = [];
    if (labelsLayer) {
      for (var p = 0; p < LABEL_POOL_SIZE; p++) {
        var el = document.createElement('div');
        el.className = 'stage-label';
        el.style.display = 'none';
        labelsLayer.appendChild(el);
        labelPool.push(el);
        labelMeta.push({ active: false, x: 0, y: 0, hw: 120, hh: 28, scale: 1, op: 1, el: el });
      }
    }

    function resetLabels() {
      for (var i = 0; i < labelPool.length; i++) {
        labelPool[i].style.display = 'none';
        labelMeta[i].active = false;
      }
    }

    /* Tampilkan label 2D tajam di atas koordinat 3D + resolver zona aman H6 */
    var activeLabelCount = 0;
    function beginLabels() {
      activeLabelCount = 0;
      for (var i = 0; i < labelMeta.length; i++) labelMeta[i].active = false;
    }

    function applyLabelTransform(m) {
      m.el.style.transform = 'translate3d(' + m.x.toFixed(1) + 'px,' + m.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + m.scale.toFixed(3) + ')';
    }

    function overlap1D(a0, a1, b0, b1) {
      return a1 > b0 && a0 < b1;
    }

    function endLabels(safeOpts) {
      safeOpts = safeOpts || {};
      for (var i = activeLabelCount; i < labelPool.length; i++) {
        labelPool[i].style.display = 'none';
        labelMeta[i].active = false;
      }

      /* Baca dimensi nyata untuk jaminan bebas tabrakan & margin viewport */
      var active = [];
      for (var k = 0; k < activeLabelCount; k++) {
        var m = labelMeta[k];
        if (!m.active) continue;
        var w = (m.el.offsetWidth || (m.hw * 2)) * m.scale;
        var h = (m.el.offsetHeight || (m.hh * 2)) * m.scale;
        m.hw = Math.max(40, w * 0.5);
        m.hh = Math.max(20, h * 0.5);
        m.x = clamp(m.x, 30 + m.hw, STAGE_W - 30 - m.hw);
        m.y = clamp(m.y, 30 + m.hh, (safeOpts.subVisible ? 905 : 1040) - m.hh);
        active.push(m);
      }

      /* Hindari HUD kiri atas (pakai lebar nyata DOM) dan kartu kata kunci tengah atas (H6) */
      var hudR = safeOpts.hudRight || 720;
      var hudB = safeOpts.hudBottom || 110;
      for (var a = 0; a < active.length; a++) {
        var L = active[a];
        if (safeOpts.hudVisible && L.x - L.hw < hudR && L.y - L.hh < hudB) {
          L.y = Math.max(L.y, hudB + L.hh + 8);
        }
        if (safeOpts.kwActive && overlap1D(L.x - L.hw, L.x + L.hw, 520, 1400) && L.y - L.hh < 170) {
          L.y = Math.max(L.y, 178 + L.hh);
        }
      }

      /* Pisahkan label yang bertabrakan secara vertikal agar terbaca bersih */
      active.sort(function (u, v) { return u.y - v.y; });
      for (var pass = 0; pass < 3; pass++) {
        for (var p0 = 0; p0 < active.length; p0++) {
          for (var p1 = p0 + 1; p1 < active.length; p1++) {
            var A1 = active[p0], B1 = active[p1];
            if (overlap1D(A1.x - A1.hw - 8, A1.x + A1.hw + 8, B1.x - B1.hw, B1.x + B1.hw)) {
              var minGap = A1.hh + B1.hh + 10;
              var dy = B1.y - A1.y;
              if (Math.abs(dy) < minGap) {
                var push = (minGap - Math.abs(dy)) * 0.55;
                A1.y -= push * 0.45;
                B1.y += push * 0.55;
              }
            }
          }
        }
      }

      var maxBottom = safeOpts.subVisible ? 912 : 1044;
      for (var u = 0; u < active.length; u++) {
        var M = active[u];
        M.y = clamp(M.y, 30 + M.hh, maxBottom - M.hh);
        applyLabelTransform(M);
      }
    }

    function putLabel(cfg) {
      if (activeLabelCount >= labelPool.length) return;
      var idx = activeLabelCount++;
      var el = labelPool[idx];
      var m = labelMeta[idx];
      var x = cfg.x || 0, y = cfg.y || 0;
      if (cfg.world && camera && _projVec) {
        _projVec.set(cfg.world[0], cfg.world[1], cfg.world[2]);
        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.x < -1.04 || _projVec.x > 1.04) {
          el.style.display = 'none';
          m.active = false;
          return;
        }
        var firstLine = cfg.text ? String(cfg.text).split('\n')[0] : '';
        var estHalf = clamp(firstLine.length * 9.5 + 36, 110, 340);
        x = clamp((_projVec.x * 0.5 + 0.5) * STAGE_W, 36 + estHalf, STAGE_W - 36 - estHalf);
        y = clamp((-_projVec.y * 0.5 + 0.5) * STAGE_H, 56, STAGE_H - 205);
      }
      var op = cfg.opacity == null ? 1 : clamp(cfg.opacity, 0, 1);
      if (op <= 0.01) { el.style.display = 'none'; m.active = false; return; }

      var cls = 'stage-label';
      if (cfg.mono) cls += ' is-mono';
      if (cfg.tone) cls += ' tone-' + cfg.tone;
      if (cfg.analogy) cls += ' is-analogy';
      if (el.className !== cls) el.className = cls;

      if (cfg.html != null) {
        if (el.innerHTML !== cfg.html) el.innerHTML = cfg.html;
      } else if (el.textContent !== cfg.text) {
        el.textContent = cfg.text || '';
      }

      /* Skala minimal 1.0 agar computed font-size x scale >= 28px di 1080p (H6 / G6) */
      var scale = cfg.scale == null ? 1 : Math.max(1, cfg.scale);
      el.style.display = 'block';
      el.style.opacity = op.toFixed(3);
      m.active = true;
      m.x = x;
      m.y = y;
      m.scale = scale;
      m.op = op;
      applyLabelTransform(m);
    }

    /* Evaluasi shot list kamera untuk satu adegan */
    function applyCameraShots(lt, shots) {
      if (freezeCamera || !camera || !shots || !shots.length) return;
      var posKeys = [], lookKeys = [], fovKeys = [];
      for (var i = 0; i < shots.length; i++) {
        var s = shots[i];
        posKeys.push({ t: s.t, v: s.pos, ease: s.ease });
        lookKeys.push({ t: s.t, v: s.look, ease: s.ease });
        fovKeys.push({ t: s.t, v: s.fov || 28, ease: s.ease });
      }
      var pos = keyframes(lt, posKeys);
      var look = keyframes(lt, lookKeys);
      var fov = keyframes(lt, fovKeys);
      camera.position.set(pos[0], pos[1], pos[2]);
      camera.lookAt(look[0], look[1], look[2]);
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }

    function getActiveLabels() {
      var list = [];
      for (var i = 0; i < activeLabelCount; i++) {
        var m = labelMeta[i];
        if (!m.active || m.el.style.display === 'none') continue;
        list.push({
          x: m.x,
          y: m.y,
          scale: m.scale,
          op: m.op,
          className: m.el.className,
          text: m.el.textContent || '',
          width: m.el.offsetWidth || (m.hw * 2),
          height: m.el.offsetHeight || (m.hh * 2)
        });
      }
      return list;
    }

    function getTransitionState(t) {
      var activeEdge = -1, dist = 999;
      for (var i = 1; i < A.sceneInfo.length; i++) {
        var boundary = A.sceneInfo[i].start;
        var d = t - boundary;
        if (Math.abs(d) < TRANSITION_HALF && Math.abs(d) < Math.abs(dist)) {
          activeEdge = i - 1;
          dist = d;
        }
      }
      if (activeEdge < 0) return null;
      var prog = 1 - Math.abs(dist) / TRANSITION_HALF;
      var eased = Ease.easeInOutCubic(prog);
      var type = TRANSITION_TYPES[activeEdge] || 'iris';
      var norm = (dist + TRANSITION_HALF) / (TRANSITION_HALF * 2);
      return {
        type: type,
        eased: eased,
        irisRadius: Math.max(0, (1 - eased) * 1180),
        whipTx: (1 - Ease.easeInOutCubic(norm)) * 2400 - 1200,
        zoomAlpha: eased * 0.85
      };
    }

    /* Render transisi deterministik antar adegan pada batas 30, 60, ..., 270 detik */
    function renderTransition(t) {
      if (!transLayer) return;
      var tr = getTransitionState(t);
      if (!tr) {
        transLayer.style.display = 'none';
        return;
      }
      transLayer.style.display = 'block';

      if (tr.type === 'iris') {
        if (whipPanel) whipPanel.style.opacity = '0';
        if (irisCircle) {
          /* Radius mengecil menuju 0 di titik batas adegan */
          irisCircle.setAttribute('r', tr.irisRadius.toFixed(1));
          irisCircle.parentNode.parentNode.style.display = 'block';
        }
      } else if (tr.type === 'whip-pan') {
        if (irisCircle) irisCircle.parentNode.parentNode.style.display = 'none';
        if (whipPanel) {
          whipPanel.style.opacity = '1';
          whipPanel.style.background = A.PALETTE.floor;
          whipPanel.style.transform = 'translate3d(' + tr.whipTx.toFixed(1) + 'px,0,0) skewX(-8deg)';
        }
      } else {
        /* zoom-through: tirai krem/teal hangat memudar cepat agar tidak pernah frame hitam kosong */
        if (irisCircle) irisCircle.parentNode.parentNode.style.display = 'none';
        if (whipPanel) {
          whipPanel.style.opacity = tr.zoomAlpha.toFixed(3);
          whipPanel.style.background = A.PALETTE.paper;
          whipPanel.style.transform = 'translate3d(0,0,0)';
        }
      }
    }

    return {
      hasWebGL: hasWebGL,
      renderer: renderer,
      scene: rootScene,
      camera: camera,
      setFreezeCamera: function (f) { freezeCamera = !!f; },
      isCameraFrozen: function () { return freezeCamera; },
      getMaxAnisotropy: function () {
        return (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy)
          ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
      },
      beginLabels: beginLabels,
      putLabel: putLabel,
      endLabels: endLabels,
      resetLabels: resetLabels,
      getActiveLabels: getActiveLabels,
      getTransitionState: getTransitionState,
      applyCameraShots: applyCameraShots,
      renderTransition: renderTransition,
      renderFrame: function () {
        if (hasWebGL && renderer && rootScene && camera) {
          renderer.render(rootScene, camera);
        }
      }
    };
  };
})();
