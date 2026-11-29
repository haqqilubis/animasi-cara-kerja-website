/* Engine timeline 300 detik (Fase 2): mendukung Mode A (Three.js 3D) dan fallback Mode B (SVG),
   sistem kamera sinematik, transisi deterministik, HUD peta perjalanan, dan Mode Rekam stabil. */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp, TOTAL = A.TOTAL;
  function $(id) { return document.getElementById(id); }

  var stage = $('stage'), view = $('viewport'), ctrl = $('controls');
  var canvas = $('glCanvas'), svg = $('scene'), labelsLayer = $('labelsLayer');
  var transLayer = $('transitionLayer'), irisCircle = $('irisCircle'), whipPanel = $('whipPanel');
  var subWrap = $('subtitle'), subEl = $('subText'), hudEl = $('journeyHud'), kwEl = $('keywordCard');
  var timerEl = $('timer'), seekEl = $('seek'), playBtn = $('btnPlay'), sbWrap = $('sceneBtns'), recBtn = $('btnRec');

  var engine = A.createEngine({
    canvas: canvas,
    svgFallback: svg,
    labelsLayer: labelsLayer,
    transLayer: transLayer,
    irisCircle: irisCircle,
    whipPanel: whipPanel
  });
  A.engine = engine;

  var t = 0, playing = false, lastTs = 0, cur = -1, svgCtx = null, svgLayer = null, subIdx = -2;
  var sceneBtns = [], hudDots = [], hudLabel = null;
  var activeScene3D = null;

  /* Bangun tombol navigasi adegan & HUD Peta Perjalanan 10 titik */
  A.sceneInfo.forEach(function (s, i) {
    var b = document.createElement('button');
    b.textContent = s.no;
    b.title = 'Adegan ' + s.no + ': ' + s.title;
    b.addEventListener('click', function () { jump(i); b.blur(); });
    sbWrap.appendChild(b);
    sceneBtns.push(b);

    var dot = document.createElement('span');
    dot.className = 'journey-dot';
    hudEl.appendChild(dot);
    hudDots.push(dot);
  });

  hudLabel = document.createElement('span');
  hudLabel.className = 'journey-label';
  hudEl.appendChild(hudLabel);

  function two(n) { return ('0' + n).slice(-2); }
  function fmt(x) { x = Math.floor(x); return two(Math.floor(x / 60)) + ':' + two(x % 60); }

  function fit() {
    var recMode = document.body.classList.contains('rec');
    var ch = recMode ? 0 : ctrl.offsetHeight;
    var s = Math.min(window.innerWidth / 1920, (window.innerHeight - ch) / 1080);
    if (s <= 0) s = 0.1;
    view.style.width = (1920 * s) + 'px';
    view.style.height = (1080 * s) + 'px';
    stage.style.transform = 'scale(' + s + ')';
  }

  /* Panggung pratinjau 3D bawaan untuk Mode A sebelum Fase 4 mengisi semua 10 adegan 3D */
  var previewGroup = null, previewBox = null;
  function ensurePreviewStage() {
    if (previewGroup || !engine.hasWebGL || !window.THREE) return;
    previewGroup = new THREE.Group();
    var baseMat = new THREE.MeshStandardMaterial({ color: A.PALETTE.floor, roughness: 0.9, flatShading: true });
    var base = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 7), baseMat);
    base.position.y = -0.25;
    base.receiveShadow = true;
    previewGroup.add(base);

    var keyLight = new THREE.DirectionalLight(0xFFF3E0, 1.15);
    keyLight.position.set(-8, 12, 8);
    keyLight.castShadow = true;
    previewGroup.add(keyLight);
    previewGroup.add(new THREE.HemisphereLight(0xFAF5EA, 0x4C6A8A, 0.55));

    previewBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.6, 1.6),
      new THREE.MeshStandardMaterial({ color: A.PALETTE.teal, roughness: 0.7, flatShading: true })
    );
    previewBox.position.y = 1.2;
    previewBox.castShadow = true;
    previewGroup.add(previewBox);
    engine.scene.add(previewGroup);
  }

  function enter(i) {
    cur = i;
    engine.resetLabels();
    var info = A.sceneInfo[i];

    if (engine.hasWebGL && A.scenes3D && A.scenes3D[i]) {
      if (previewGroup) previewGroup.visible = false;
      if (activeScene3D && activeScene3D.group) activeScene3D.group.visible = false;
      activeScene3D = A.scenes3D[i];
      if (!activeScene3D.built) {
        activeScene3D.build(engine);
        activeScene3D.built = true;
      }
      if (activeScene3D.group) activeScene3D.group.visible = true;
    } else if (engine.hasWebGL) {
      ensurePreviewStage();
      if (previewGroup) previewGroup.visible = true;
    } else {
      svg.innerHTML = '<g id="layer">' + A.scenes[i].build() + '</g>';
      svgLayer = svg.firstChild;
      svgCtx = A.makeCtx(svg);
    }

    hudEl.classList.toggle('hidden', i === 0 || i === 9);
    hudLabel.textContent = info.no + '/10 · ' + info.title;
    hudDots.forEach(function (d, k) {
      d.classList.toggle('done', k < i);
      d.classList.toggle('active', k === i);
    });
    sceneBtns.forEach(function (b, k) { b.classList.toggle('active', k === i); });
    kwEl.textContent = info.keyword;
  }

  var activeOpts = { freezeCamera: false };

  function render() {
    var i = A.sceneAt(t);
    if (i !== cur) enter(i);
    var info = A.sceneInfo[i], lt = t - info.start;

    /* Kartu kata kunci muncul di 3 detik terakhir adegan 1-9 (dihitung sebelum endLabels agar label dunia bisa menghindari zona kartu) */
    var rem = info.end - t;
    var kwAlpha = (i < 9 && rem <= 3.2 && rem > 0) ? Math.min(1, (3.2 - rem) / 0.4) * Math.min(1, rem / 0.4) : 0;
    kwEl.style.opacity = kwAlpha.toFixed(3);
    /* Geser HUD jika keywordCard hadir agar tidak beririsan saat nama adegan panjang */
    hudEl.style.opacity = kwAlpha > 0.08 ? '0.00' : '1.00';

    /* Subtitle sinkron dengan t (termasuk t=0) */
    var si = -1, k;
    for (k = 0; k < A.subtitles.length; k++) {
      if (t >= A.subtitles[k].start && t < A.subtitles[k].end) { si = k; break; }
    }
    if (t >= TOTAL) si = A.subtitles.length - 1;
    if (si !== subIdx) {
      subIdx = si;
      var text = si >= 0 ? A.subtitles[si].text : '';
      subEl.textContent = text;
      subWrap.style.display = text ? 'flex' : 'none';
    }

    engine.beginLabels();
    if (engine.hasWebGL && A.scenes3D && A.scenes3D[i]) {
      A.scenes3D[i].update(lt, engine, t);
      engine.renderFrame();
    } else if (engine.hasWebGL) {
      if (previewBox) {
        previewBox.rotation.y = t * 0.7;
        previewBox.position.y = 1.2 + Math.sin(t * 2) * 0.15;
      }
      engine.applyCameraShots(lt, [
        { t: 0, pos: [-4, 5.5, 13], look: [0, 1.0, 0], fov: 28 },
        { t: 30, pos: [4, 5.5, 13], look: [0, 1.0, 0], fov: 28 }
      ]);
      engine.putLabel({ world: [0, 2.7, 0], text: info.no + '. ' + info.title, tone: 'teal' });
      engine.renderFrame();
    } else if (svgCtx) {
      A.scenes[i].update(lt, svgCtx, t);
      svgLayer.setAttribute('opacity', i === 0 ? 1 : Math.min(1, lt / 0.6).toFixed(3));
    }
    var hudActive = !hudEl.classList.contains('hidden') && kwAlpha <= 0.08;
    engine.endLabels({
      kwActive: kwAlpha > 0.05,
      hudVisible: hudActive,
      hudRight: hudActive ? (hudEl.offsetLeft + hudEl.offsetWidth + 24) : 0,
      hudBottom: hudActive ? (hudEl.offsetTop + hudEl.offsetHeight + 16) : 0,
      subVisible: subWrap.style.display !== 'none'
    });
    engine.renderTransition(t);

    if (A.audio && A.audio.update) A.audio.update(t, playing);

    timerEl.textContent = fmt(t) + ' / 05:00';
    seekEl.value = t.toFixed(1);
  }

  function setPlay(p) {
    if (p && t >= TOTAL) { t = 0; cur = -1; }
    playing = p;
    if (A.audio && A.audio.onPlayState) A.audio.onPlayState(p, t);
    playBtn.textContent = p ? '❚❚ Pause' : (t >= TOTAL ? '⟲ Putar Ulang' : '▶ Play');
  }

  function seekTo(x) {
    var old = A.sceneAt(t);
    t = Math.max(0, Math.min(TOTAL, x));
    if (A.sceneAt(t) !== old) cur = -1;
    if (t < TOTAL && !playing) playBtn.textContent = '▶ Play';
    if (A.audio && A.audio.onSeek) A.audio.onSeek(t, playing);
    render();
  }

  function jump(i) { seekTo(A.sceneInfo[i].start); }
  function restart() { cur = -1; seekTo(0); setPlay(true); }

  function toggleRec() {
    document.body.classList.toggle('rec');
    recBtn.classList.toggle('active', document.body.classList.contains('rec'));
    fit();
  }

  function loop(ts) {
    if (playing) {
      var d = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
      if (d > 0.1) d = 1 / 60;
      if (d < 0) d = 0;
      t += d;
      if (t >= TOTAL) { t = TOTAL; setPlay(false); }
      render();
    }
    lastTs = ts;
    requestAnimationFrame(loop);
  }

  playBtn.addEventListener('click', function () {
    if (A.audio && A.audio.unlock) A.audio.unlock();
    setPlay(!playing);
    playBtn.blur();
  });
  $('btnRestart').addEventListener('click', function () {
    if (A.audio && A.audio.unlock) A.audio.unlock();
    restart();
    $('btnRestart').blur();
  });
  recBtn.addEventListener('click', function () { toggleRec(); recBtn.blur(); });
  seekEl.addEventListener('input', function () {
    if (A.audio && A.audio.unlock) A.audio.unlock();
    seekTo(parseFloat(seekEl.value));
  });
  seekEl.addEventListener('change', function () { seekEl.blur(); });

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var key = e.key;
    if (key === 'h' || key === 'H') { toggleRec(); }
    else if (key === ' ' || e.code === 'Space') {
      e.preventDefault();
      if (A.audio && A.audio.unlock) A.audio.unlock();
      setPlay(!playing);
    }
    else if (key === 'ArrowRight') { seekTo(t + 5); }
    else if (key === 'ArrowLeft') { seekTo(t - 5); }
    else if (key >= '1' && key <= '9') { jump(parseInt(key, 10) - 1); }
    else if (key === '0') { jump(9); }
  });
  window.addEventListener('resize', fit);

  A.getTime = function () { return t; };
  A.setTime = function (sec) { seekTo(sec); };
  A.isPlaying = function () { return playing; };
  A.setPlay = setPlay;
  A.getStageState = function () {
    return {
      t: t,
      sceneIdx: cur,
      subText: subWrap.style.display !== 'none' ? (subEl.textContent || '') : '',
      kwText: kwEl.textContent || '',
      kwAlpha: parseFloat(kwEl.style.opacity || '0') || 0,
      hudVisible: !hudEl.classList.contains('hidden'),
      hudAlpha: parseFloat(hudEl.style.opacity || '1') || 0,
      hudLabel: hudLabel ? hudLabel.textContent : ''
    };
  };

  /* Hook deterministik untuk QA visual — seek lalu render 1 frame penuh */
  window.__renderAt = function (sec, opts) {
    opts = opts || {};
    setPlay(false);
    engine.setFreezeCamera(!!opts.freezeCamera);
    seekTo(sec);
    engine.setFreezeCamera(false);
    return { t: t, scene: A.sceneAt(t), subIdx: subIdx };
  };

  fit();
  render();
  requestAnimationFrame(loop);
})();
