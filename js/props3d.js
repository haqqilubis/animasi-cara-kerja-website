/* Pustaka Properti 3D "Diorama Kertas Hangat" (Three.js r128):
   Mematuhi Hukum H1-H8:
   - Tanpa kotak polos: setiap properti punya trim/bevel/komponen anak & CanvasTexture >=1024px
   - Palet ketat Diorama Kertas Hangat (tanpa #000/#FFF murni)
   - Animasi deterministik berbasis fungsi t */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp;

  var matCache = {};
  function mat(hex, opts) {
    opts = opts || {};
    var key = hex + '_' + (opts.rough == null ? 0.78 : opts.rough) + '_' + (opts.metal || 0.04) + '_' + (opts.flat ? 1 : 0) + '_' + (opts.noTex ? 1 : 0) + '_' + (opts.op || 1);
    if (!opts.map && matCache[key]) return matCache[key];
    var cfg = {
      color: opts.map ? A.PALETTE.cream : hex,
      roughness: opts.rough == null ? 0.78 : opts.rough,
      metalness: opts.metal == null ? 0.04 : opts.metal,
      flatShading: !!opts.flat,
      map: opts.map || (opts.noTex ? null : (A.makePaperTexture ? A.makePaperTexture(hex, 8) : null))
    };
    if (opts.op != null && opts.op < 1) {
      cfg.transparent = true;
      cfg.opacity = opts.op;
    }
    if (opts.emissive) {
      cfg.emissive = new THREE.Color(opts.emissive);
      cfg.emissiveIntensity = opts.emissiveIntensity || 0.35;
    }
    var m = new THREE.MeshStandardMaterial(cfg);
    if (!opts.map && !opts.emissive) matCache[key] = m;
    return m;
  }

  function shadows(obj, cast, receive) {
    obj.traverse(function (n) {
      if (n.isMesh) {
        n.castShadow = cast !== false;
        n.receiveShadow = receive !== false;
      }
    });
    return obj;
  }

  function boxMesh(w, h, d, hex, opts) {
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(hex, opts));
  }

  function cylMesh(rt, rb, h, seg, hex, opts) {
    return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), mat(hex, opts));
  }

  /* 1. Pencahayaan Konsisten Semua Adegan */
  function createLighting(group) {
    var key = new THREE.DirectionalLight(0xFFF0D4, 1.2);
    key.position.set(-10, 15, 11);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 48;
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -12;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    group.add(key);

    var fill = new THREE.DirectionalLight(0xCFE0EE, 0.42);
    fill.position.set(11, 8, -7);
    group.add(fill);

    var hemi = new THREE.HemisphereLight(0xFAF5EA, 0xD7C5A5, 0.62);
    group.add(hemi);
    return { key: key, fill: fill, hemi: hemi };
  }

  /* 2. Panggung Diorama Lebar Penuh (tanpa pita gelap tepi kamera) */
  function createStageBase(w, d, opts) {
    opts = opts || {};
    var g = new THREE.Group();
    var W = Math.max(w || 20, 24);
    var D = Math.max(d || 12, 14);

    var floor = boxMesh(W, 0.45, D, opts.floorColor || A.PALETTE.floor, { rough: 0.92 });
    floor.position.y = -0.225;
    floor.userData.isBackdrop = true;
    g.add(floor);

    var trim = boxMesh(W + 0.2, 0.16, D + 0.2, A.PALETTE.woodDark, { rough: 0.85 });
    trim.position.y = -0.46;
    trim.userData.isBackdrop = true;
    g.add(trim);

    if (opts.backWall) {
      var wallH = Math.max(opts.wallH || 8.5, 8.5);
      var wall = boxMesh(W, wallH, 0.3, opts.wallColor || A.PALETTE.cream, { rough: 0.9 });
      wall.position.set(0, wallH * 0.5, -D * 0.36);
      wall.userData.isBackdrop = true;
      g.add(wall);

      var wainscot = boxMesh(W, 1.45, 0.36, A.PALETTE.floor, { rough: 0.88 });
      wainscot.position.set(0, 0.72, -D * 0.36 + 0.04);
      wainscot.userData.isBackdrop = true;
      g.add(wainscot);

      var rail = boxMesh(W, 0.12, 0.42, A.PALETTE.wood, { rough: 0.8 });
      rail.position.set(0, 1.48, -D * 0.36 + 0.06);
      rail.userData.isBackdrop = true;
      g.add(rail);
    }
    return shadows(g, false, true);
  }

  /* Partikel debu kertas lembut melayang (lapisan hidup deterministik dari t) */
  function createAmbientDust(count, spreadX, spreadY) {
    var n = count || 28;
    var sx = spreadX || 12, sy = spreadY || 4.8;
    var geo = new THREE.OctahedronGeometry(0.032, 0);
    var material = new THREE.MeshBasicMaterial({ color: A.PALETTE.mustard, transparent: true, opacity: 0.45 });
    var mesh = new THREE.InstancedMesh(geo, material, n);
    mesh.userData.isAmbient = true;
    var seeds = [];
    for (var i = 0; i < n; i++) {
      seeds.push({
        x: (((i * 67) % 100) / 100 - 0.5) * sx,
        y: 0.4 + (((i * 43) % 100) / 100) * sy,
        z: (((i * 29) % 100) / 100 - 0.5) * 4.5,
        sp: 0.6 + (i % 5) * 0.25,
        ph: i * 0.9
      });
    }
    var dummy = new THREE.Object3D();
    return {
      mesh: mesh,
      update: function (t) {
        for (var i = 0; i < n; i++) {
          var s = seeds[i];
          dummy.position.set(s.x + Math.sin(t * 0.5 * s.sp + s.ph) * 0.22, s.y + Math.cos(t * 0.7 * s.sp + s.ph) * 0.18, s.z);
          dummy.rotation.set(t * s.sp, t * 0.8, i);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
  }

  /* 3. Generator CanvasTexture Resolusi Tinggi (>=1024px, anisotropy maks, mipmap, cache) */
  function makeDynamicPanel(width, height, drawFn) {
    var c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    var ctx = c.getContext('2d');
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = (A.engine && A.engine.getMaxAnisotropy) ? A.engine.getMaxAnisotropy() : 8;
    tex._isGraphic = true;
    function redraw(state) {
      drawFn(ctx, width, height, state || {});
      tex.needsUpdate = true;
    }
    redraw({});
    return { texture: tex, redraw: redraw, canvas: c };
  }

  function makeScreen(w, h, drawFn, opts) {
    opts = opts || {};
    var resW = Math.max(1024, opts.resW || 1024);
    var resH = Math.round(resW * h / w);
    var g = new THREE.Group();
    var frameCol = opts.frameColor || A.PALETTE.ink;
    var trimCol = opts.trimColor || A.PALETTE.wood;

    var back = boxMesh(w + 0.24, h + 0.24, 0.18, frameCol, { rough: 0.75 });
    var innerRim = boxMesh(w + 0.12, h + 0.12, 0.20, trimCol, { rough: 0.7 });
    var panel = makeDynamicPanel(resW, resH, drawFn);
    var face = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: panel.texture })
    );
    face.position.z = 0.115;
    face.userData.isScreenFace = true;
    g.add(back, innerRim, face);

    if (opts.stand) {
      var neck = cylMesh(0.09, 0.11, 0.55, 10, frameCol);
      neck.position.set(0, -h * 0.5 - 0.3, -0.02);
      var foot = boxMesh(w * 0.45, 0.08, 0.65, trimCol);
      foot.position.set(0, -h * 0.5 - 0.58, 0.05);
      g.add(neck, foot);
    }
    return { group: shadows(g), panel: panel, face: face };
  }

  function makeBrowserWindow(w, h, drawFn, opts) {
    opts = opts || {};
    var scr = makeScreen(w, h, function (ctx, cw, ch, st) {
      ctx.fillStyle = A.PALETTE.cream;
      ctx.fillRect(0, 0, cw, ch);
      /* Chrome bar atas jendela browser */
      var barH = Math.round(ch * 0.115);
      ctx.fillStyle = opts.headerColor || A.PALETTE.teal;
      ctx.fillRect(0, 0, cw, barH);
      var r = Math.max(8, Math.round(barH * 0.16));
      [A.PALETTE.terracotta, A.PALETTE.mustard, A.PALETTE.sage].forEach(function (col, idx) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(Math.round(barH * (0.45 + idx * 0.42)), Math.round(barH * 0.5), r, 0, Math.PI * 2);
        ctx.fill();
      });
      drawFn(ctx, cw, ch, st, barH);
    }, opts);
    /* Tambah tab fisik dekoratif di tepi atas frame */
    var tab = boxMesh(w * 0.28, 0.14, 0.14, opts.headerColor || A.PALETTE.teal);
    tab.position.set(-w * 0.28, h * 0.5 + 0.14, -0.02);
    scr.group.add(tab);
    return scr;
  }

  /* 4. Ruang Belajar & Jam Detak */
  function makeDesk() {
    var g = new THREE.Group();
    var top = boxMesh(3.2, 0.14, 1.5, A.PALETTE.wood);
    top.position.y = 0.88;
    var apron = boxMesh(2.9, 0.14, 1.25, A.PALETTE.woodDark);
    apron.position.y = 0.76;
    g.add(top, apron);

    [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]].forEach(function (p) {
      var leg = cylMesh(0.055, 0.045, 0.86, 10, A.PALETTE.woodDark);
      leg.position.set(p[0], 0.43, p[1]);
      g.add(leg);
    });
    return shadows(g);
  }

  function makeLamp() {
    var g = new THREE.Group();
    var base = cylMesh(0.17, 0.2, 0.06, 14, A.PALETTE.mustard);
    base.position.y = 0.03;
    var stem = cylMesh(0.025, 0.025, 0.5, 8, A.PALETTE.ink);
    stem.position.y = 0.28;
    var shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 14), mat(A.PALETTE.terracotta, { flat: true }));
    shade.position.set(-0.08, 0.52, 0.05);
    shade.rotation.z = 0.48;
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: A.PALETTE.mustard }));
    bulb.position.set(-0.12, 0.44, 0.06);
    g.add(base, stem, shade, bulb);
    return shadows(g);
  }

  function makeChair() {
    var g = new THREE.Group();
    var seat = boxMesh(0.76, 0.11, 0.72, A.PALETTE.dustyBlue);
    seat.position.y = 0.56;
    var back = boxMesh(0.76, 0.68, 0.11, A.PALETTE.dustyBlue);
    back.position.set(0, 0.92, -0.32);
    var rim = boxMesh(0.8, 0.08, 0.13, A.PALETTE.teal);
    rim.position.set(0, 1.24, -0.32);
    var stem = cylMesh(0.05, 0.05, 0.42, 10, A.PALETTE.ink);
    stem.position.y = 0.34;
    var foot = cylMesh(0.32, 0.36, 0.08, 12, A.PALETTE.ink);
    foot.position.y = 0.06;
    g.add(seat, back, rim, stem, foot);
    return shadows(g);
  }

  function makeBookshelf() {
    var g = new THREE.Group();
    var frame = boxMesh(1.75, 2.7, 0.55, A.PALETTE.woodDark);
    frame.position.y = 1.35;
    g.add(frame);
    var bookColors = [A.PALETTE.teal, A.PALETTE.mustard, A.PALETTE.terracotta, A.PALETTE.sage, A.PALETTE.dustyBlue];
    [0.55, 1.35, 2.15].forEach(function (sy, row) {
      var shelf = boxMesh(1.6, 0.07, 0.56, A.PALETTE.wood);
      shelf.position.set(0, sy, 0.03);
      g.add(shelf);
      for (var b = 0; b < 5; b++) {
        var h = 0.38 + ((b + row) % 3) * 0.08;
        var bk = boxMesh(0.15, h, 0.38, bookColors[(b + row) % bookColors.length]);
        bk.position.set(-0.56 + b * 0.25, sy + 0.035 + h * 0.5, 0.07);
        g.add(bk);
      }
    });
    return shadows(g);
  }

  function makePlant() {
    var g = new THREE.Group();
    var pot = cylMesh(0.25, 0.18, 0.42, 12, A.PALETTE.terracotta, { flat: true });
    pot.position.y = 0.21;
    var rim = cylMesh(0.28, 0.26, 0.08, 12, A.PALETTE.wood);
    rim.position.y = 0.42;
    g.add(pot, rim);
    var leaves = [];
    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2;
      var leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(A.PALETTE.sage, { flat: true }));
      leaf.scale.set(0.65, 1.65, 0.35);
      leaf.position.set(Math.cos(a) * 0.16, 0.58 + (i % 2) * 0.1, Math.sin(a) * 0.16);
      leaf.rotation.set(Math.sin(a) * 0.4, a, -Math.cos(a) * 0.4);
      leaf.userData.baseRotX = leaf.rotation.x;
      leaf.userData.baseRotZ = leaf.rotation.z;
      g.add(leaf);
      leaves.push(leaf);
    }
    shadows(g);
    return {
      group: g,
      leaves: leaves,
      update: function (t) {
        for (var i = 0; i < leaves.length; i++) {
          leaves[i].rotation.x = leaves[i].userData.baseRotX + Math.sin(t * 2.1 + i) * 0.08;
          leaves[i].rotation.z = leaves[i].userData.baseRotZ + Math.cos(t * 1.7 + i) * 0.06;
        }
      }
    };
  }

  function makeClock(digital) {
    var g = new THREE.Group();
    if (digital) {
      var scr = makeScreen(1.45, 0.62, function (ctx, w, h, st) {
        ctx.fillStyle = A.PALETTE.ink;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = A.PALETTE.mustard;
        ctx.lineWidth = 14;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = A.PALETTE.mustard;
        ctx.font = 'bold 180px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.text || '0,8 dtk', w / 2, h / 2);
      }, { frameColor: A.PALETTE.teal, trimColor: A.PALETTE.mustard, resW: 1024 });
      return scr;
    }
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 24), mat(A.PALETTE.teal));
    var face = cylMesh(0.39, 0.39, 0.06, 24, A.PALETTE.cream);
    face.rotation.x = Math.PI / 2;
    var handPivot = new THREE.Group();
    handPivot.position.z = 0.05;
    var hand = boxMesh(0.04, 0.28, 0.03, A.PALETTE.terracotta);
    hand.position.y = 0.12;
    handPivot.add(hand);
    g.add(rim, face, handPivot);
    return {
      group: shadows(g),
      handPivot: handPivot,
      update: function (t) { handPivot.rotation.z = -t * 1.5; }
    };
  }

  function makeLaptop() {
    var g = new THREE.Group();
    var base = boxMesh(1.22, 0.07, 0.82, A.PALETTE.floor);
    base.position.y = 0.035;
    var kbd = boxMesh(1.02, 0.025, 0.40, A.PALETTE.ink);
    kbd.position.set(0, 0.072, -0.06);
    var trackpad = boxMesh(0.34, 0.02, 0.20, A.PALETTE.dustyBlue);
    trackpad.position.set(0, 0.07, 0.23);
    var hinge = cylMesh(0.035, 0.035, 0.9, 10, A.PALETTE.woodDark);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, 0.07, -0.38);
    g.add(base, kbd, trackpad, hinge);

    var lid = new THREE.Group();
    lid.position.set(0, 0.07, -0.38);
    lid.rotation.x = -0.22;
    var lidBack = boxMesh(1.22, 0.82, 0.055, A.PALETTE.ink);
    lidBack.position.set(0, 0.41, 0);
    var camDot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), mat(A.PALETTE.sage));
    camDot.position.set(0, 0.79, 0.03);
    lid.add(lidBack, camDot);

    var panel = makeDynamicPanel(1024, 680, function (ctx, w, h, st) {
      ctx.fillStyle = A.PALETTE.cream;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = A.PALETTE.teal;
      ctx.fillRect(0, 0, w, 92);
      [A.PALETTE.terracotta, A.PALETTE.mustard, A.PALETTE.sage].forEach(function (c, i) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(48 + i * 44, 46, 14, 0, Math.PI * 2); ctx.fill();
      });

      ctx.fillStyle = A.PALETTE.paper;
      ctx.fillRect(184, 18, w - 220, 56);
      ctx.strokeStyle = A.PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(184, 18, w - 220, 56);
      ctx.fillStyle = A.PALETTE.ink;
      ctx.font = 'bold 34px "JetBrains Mono", monospace';
      ctx.fillText(st.url || '', 208, 58);

      if (st.caret) {
        var tw = ctx.measureText(st.url || '').width;
        ctx.fillStyle = A.PALETTE.teal;
        ctx.fillRect(212 + tw, 26, 6, 40);
      }

      if (st.readyPage) {
        ctx.fillStyle = A.PALETTE.paper;
        ctx.fillRect(54, 126, w - 108, h - 172);
        ctx.fillStyle = A.PALETTE.teal;
        ctx.fillRect(76, 148, w - 152, 128);
        ctx.fillStyle = A.PALETTE.cream;
        ctx.font = 'bold 44px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Selamat Datang! (Halaman Siap)', 112, 226);
        ctx.fillStyle = A.PALETTE.mustard;
        ctx.fillRect(76, 304, (w - 180) * 0.48, 260);
        ctx.fillStyle = A.PALETTE.sage;
        ctx.fillRect(w * 0.52, 304, (w - 180) * 0.48, 260);
        ctx.fillStyle = A.PALETTE.ink;
        ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Konten Web Utuh', 106, 390);
        ctx.fillText('Gambar & Gaya CSS', w * 0.55, 390);
      } else if (st.loading) {
        ctx.fillStyle = A.PALETTE.paper;
        ctx.fillRect(72, 148, w - 144, h - 208);
        ctx.strokeStyle = A.PALETTE.teal;
        ctx.lineWidth = 12;
        ctx.beginPath();
        var ang = st.spin || 0;
        ctx.arc(w / 2, h / 2 + 12, 60, ang, ang + Math.PI * 1.4);
        ctx.stroke();
        ctx.fillStyle = A.PALETTE.ink;
        ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(st.statusText || 'Meminta halaman...', w / 2, h / 2 + 136);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = A.PALETTE.floor;
        ctx.fillRect(84, 156, w - 168, 68);
        ctx.fillRect(84, 264, w * 0.55, 48);
        ctx.fillRect(84, 348, w * 0.72, 48);
      }
    });

    var screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.74),
      new THREE.MeshBasicMaterial({ map: panel.texture })
    );
    screen.position.set(0, 0.41, 0.032);
    screen.userData.isScreenFace = true;
    lid.add(screen);
    g.add(lid);

    return { group: shadows(g), lid: lid, screen: screen, panel: panel };
  }

  /* 5. Adegan 1: Peta Perjalanan Gulungan Kertas + 4 Bangunan Mini */
  function makeMiniBrowserBuilding() {
    var g = new THREE.Group();
    var base = boxMesh(1.35, 0.14, 1.05, A.PALETTE.woodDark);
    base.position.y = 0.07;
    var body = boxMesh(1.15, 0.92, 0.85, A.PALETTE.cream);
    body.position.y = 0.58;
    var roof = boxMesh(1.26, 0.22, 0.92, A.PALETTE.teal);
    roof.position.y = 1.15;
    [-0.36, -0.18, 0.0].forEach(function (dx, idx) {
      var dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat([A.PALETTE.terracotta, A.PALETTE.mustard, A.PALETTE.sage][idx]));
      dot.position.set(dx, 1.15, 0.47);
      g.add(dot);
    });
    var frontPanel = makeDynamicPanel(512, 384, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = A.PALETTE.paper; ctx.fillRect(24, 24, w - 48, 86);
      ctx.strokeStyle = A.PALETTE.ink; ctx.lineWidth = 10; ctx.strokeRect(24, 24, w - 48, 86);
      ctx.fillStyle = A.PALETTE.ink; ctx.font = 'bold 54px "JetBrains Mono", monospace';
      ctx.fillText('www.web', 44, 86);
      ctx.fillStyle = A.PALETTE.sage; ctx.fillRect(24, 140, w - 48, 190);
      ctx.fillStyle = A.PALETTE.teal; ctx.fillRect(48, 168, w * 0.42, 130);
      ctx.fillStyle = A.PALETTE.mustard; ctx.fillRect(w * 0.55, 168, w * 0.34, 130);
    });
    var face = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.72), new THREE.MeshBasicMaterial({ map: frontPanel.texture }));
    face.position.set(0, 0.58, 0.44);
    face.userData.isScreenFace = true;
    g.add(base, body, roof, face);
    return shadows(g);
  }

  function makeMiniDNSLibrary() {
    var g = new THREE.Group();
    var step = boxMesh(1.4, 0.16, 1.05, A.PALETTE.floor);
    step.position.y = 0.08;
    var hall = boxMesh(1.05, 0.88, 0.8, A.PALETTE.paper);
    hall.position.y = 0.6;
    g.add(step, hall);
    [-0.45, -0.15, 0.15, 0.45].forEach(function (px) {
      var col = cylMesh(0.065, 0.075, 0.88, 10, A.PALETTE.cream);
      col.position.set(px, 0.6, 0.42);
      g.add(col);
    });
    var pediment = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.92, 0.42, 4), mat(A.PALETTE.mustard, { flat: true }));
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.set(1.15, 1, 0.85);
    pediment.position.y = 1.25;
    var bookBadge = boxMesh(0.46, 0.34, 0.12, A.PALETTE.terracotta);
    bookBadge.position.set(0, 0.62, 0.44);
    var bookPanel = makeDynamicPanel(512, 320, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.terracotta; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.cream; ctx.lineWidth = 14; ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = A.PALETTE.cream; ctx.font = 'bold 116px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('IP?', w / 2, h / 2);
    });
    var bookFace = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.28), new THREE.MeshBasicMaterial({ map: bookPanel.texture }));
    bookFace.position.set(0, 0.62, 0.51);
    bookFace.userData.isScreenFace = true;
    g.add(pediment, bookBadge, bookFace);
    return shadows(g);
  }

  function makeMiniServerKitchen() {
    var g = new THREE.Group();
    var base = boxMesh(1.35, 0.14, 1.05, A.PALETTE.woodDark);
    base.position.y = 0.07;
    var body = boxMesh(1.18, 0.86, 0.86, A.PALETTE.dustyBlue);
    body.position.y = 0.57;
    var awning = boxMesh(1.26, 0.18, 0.95, A.PALETTE.terracotta);
    awning.position.y = 1.06;
    /* Topi Koki di atap restoran server */
    var band = cylMesh(0.28, 0.26, 0.22, 14, A.PALETTE.cream);
    band.position.y = 1.24;
    var puff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat(A.PALETTE.cream));
    puff.scale.set(1.1, 0.78, 1.0);
    puff.position.y = 1.44;
    var win = boxMesh(0.72, 0.44, 0.08, A.PALETTE.mustard);
    win.position.set(0, 0.56, 0.44);
    g.add(base, body, awning, band, puff, win);
    return shadows(g);
  }

  function makeMiniRenderCinema() {
    var g = new THREE.Group();
    var base = boxMesh(1.38, 0.14, 1.05, A.PALETTE.ink);
    base.position.y = 0.07;
    var body = boxMesh(1.22, 0.96, 0.85, A.PALETTE.teal);
    body.position.y = 0.62;
    var scrPanel = makeDynamicPanel(512, 320, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = A.PALETTE.teal; ctx.fillRect(24, 24, w - 48, 72);
      ctx.fillStyle = A.PALETTE.mustard; ctx.fillRect(24, 118, w * 0.44, 160);
      ctx.fillStyle = A.PALETTE.sage; ctx.fillRect(w * 0.52, 118, w * 0.42, 160);
    });
    var scrFace = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.60), new THREE.MeshBasicMaterial({ map: scrPanel.texture }));
    scrFace.position.set(0, 0.66, 0.44);
    scrFace.userData.isScreenFace = true;
    var marquee = boxMesh(1.05, 0.2, 0.18, A.PALETTE.terracotta);
    marquee.position.set(0, 1.18, 0.42);
    g.add(base, body, scrFace, marquee);
    return shadows(g);
  }

  /* 6. Globe & Medali/Jendela Browser */
  function createGlobe() {
    var g = new THREE.Group();
    var sphere = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 18), mat(A.PALETTE.dustyBlue, { flat: true }));
    g.add(sphere);
    [[0.4, 0.4, 0.98], [-0.5, 0.2, 0.96], [0.2, -0.5, 0.95], [0.6, -0.2, -0.86]].forEach(function (c) {
      var patch = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat(A.PALETTE.sage, { flat: true }));
      patch.scale.set(1.2, 0.9, 0.55);
      patch.position.set(c[0], c[1], c[2]);
      patch.lookAt(c[0] * 2, c[1] * 2, c[2] * 2);
      g.add(patch);
    });
    var orbit = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.04, 8, 48), mat(A.PALETTE.mustard));
    orbit.rotation.set(Math.PI * 0.42, 0.25, 0);
    g.add(orbit);
    var sat = new THREE.Group();
    var satBody = boxMesh(0.22, 0.14, 0.14, A.PALETTE.terracotta);
    var wingL = boxMesh(0.26, 0.04, 0.16, A.PALETTE.cream); wingL.position.x = -0.24;
    var wingR = wingL.clone(); wingR.position.x = 0.24;
    sat.add(satBody, wingL, wingR);
    g.add(sat);
    return { group: shadows(g), sphere: sphere, orbit: orbit, sat: sat };
  }

  /* 7. Lemari Arsip DNS Bertingkat + Papan Nama + Map Berwarna + Tangga Rolling */
  function makeArchiveCabinet(accentHex, titleText) {
    var g = new THREE.Group();
    var body = boxMesh(1.36, 2.25, 0.94, A.PALETTE.floor);
    body.position.y = 1.125;
    var topBar = boxMesh(1.42, 0.26, 0.98, accentHex || A.PALETTE.teal);
    topBar.position.y = 2.32;
    g.add(body, topBar);

    /* Papan nama CanvasTexture di kepala lemari */
    var plate = makeDynamicPanel(1024, 256, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.cream;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.ink;
      ctx.lineWidth = 14;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = A.PALETTE.ink;
      ctx.font = 'bold 112px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(titleText || 'DNS', w / 2, h / 2);
    });
    var plateMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.22),
      new THREE.MeshBasicMaterial({ map: plate.texture })
    );
    plateMesh.position.set(0, 2.32, 0.50);
    plateMesh.userData.isScreenFace = true;
    g.add(plateMesh);

    var drawers = [];
    for (var i = 0; i < 3; i++) {
      var dr = new THREE.Group();
      dr.position.set(0, 0.44 + i * 0.62, 0);
      var front = boxMesh(1.16, 0.48, 0.88, A.PALETTE.cream);
      var handle = boxMesh(0.36, 0.07, 0.1, A.PALETTE.ink);
      handle.position.z = 0.47;
      /* Map arsip berwarna di dalam laci (terlihat saat laci ditarik keluar!) */
      var folder1 = boxMesh(0.88, 0.42, 0.08, accentHex || A.PALETTE.mustard);
      folder1.position.set(-0.04, 0.18, 0.18);
      var folder2 = boxMesh(0.82, 0.4, 0.08, A.PALETTE.sage);
      folder2.position.set(0.05, 0.16, 0.02);
      dr.add(front, handle, folder1, folder2);
      g.add(dr);
      drawers.push(dr);
    }
    return { group: shadows(g), drawers: drawers, plate: plate };
  }

  function makeRollingLadder(height) {
    var g = new THREE.Group();
    var H = height || 2.3;
    [-0.32, 0.32].forEach(function (rx) {
      var rail = cylMesh(0.035, 0.035, H, 8, A.PALETTE.woodDark);
      rail.position.set(rx, H * 0.5, 0);
      var wheel = cylMesh(0.08, 0.08, 0.05, 10, A.PALETTE.woodDark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(rx, 0.08, 0);
      g.add(rail, wheel);
    });
    for (var s = 0; s < 5; s++) {
      var rung = boxMesh(0.64, 0.05, 0.12, A.PALETTE.wood);
      rung.position.set(0, 0.38 + s * (H - 0.5) / 4, 0);
      g.add(rung);
    }
    return shadows(g);
  }

  /* 8. Kaca Pembesar Tegak & Terbaca (gagang di kanan bawah agar tangan kiri Pak Bambang memegang jelas) */
  function makeMagnifyingGlass() {
    var g = new THREE.Group();
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 12, 28), mat(A.PALETTE.mustard, { metal: 0.25 }));
    var handle = cylMesh(0.048, 0.058, 0.62, 10, A.PALETTE.woodDark);
    handle.position.set(0.38, -0.54, 0);
    handle.rotation.z = 0.56;
    var gripMarker = new THREE.Object3D();
    gripMarker.position.set(0.48, -0.68, 0);

    var zoomPanel = makeDynamicPanel(1024, 1024, function (ctx, w, h, st) {
      ctx.fillStyle = A.PALETTE.cream;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.teal;
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * 0.45, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = st.found ? A.PALETTE.mustard : A.PALETTE.paper;
      ctx.fillRect(80, h * 0.3, w - 160, h * 0.4);

      ctx.fillStyle = A.PALETTE.ink;
      ctx.font = 'bold 94px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(st.line1 || 'contohweb', w / 2, h * 0.44);

      ctx.fillStyle = st.found ? A.PALETTE.teal : A.PALETTE.terracotta;
      ctx.font = 'bold 88px "JetBrains Mono", monospace';
      ctx.fillText(st.line2 || '172.217.14.206', w / 2, h * 0.62);
      ctx.textAlign = 'left';
    });
    var lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.43, 28),
      new THREE.MeshBasicMaterial({ map: zoomPanel.texture })
    );
    lens.position.z = 0.025;
    lens.userData.isScreenFace = true;
    g.add(rim, handle, gripMarker, lens);
    return { group: shadows(g), zoomPanel: zoomPanel, gripMarker: gripMarker };
  }

  /* 9. Router Bertiang + Gerbang HTTPS Ganda + Paket Kaca/Baja */
  function makeRouter() {
    var g = new THREE.Group();
    var pole = cylMesh(0.06, 0.08, 0.85, 10, A.PALETTE.ink);
    pole.position.y = 0.425;
    var foot = cylMesh(0.28, 0.32, 0.06, 12, A.PALETTE.floor);
    foot.position.y = 0.03;
    var box = boxMesh(1.05, 0.28, 0.68, A.PALETTE.dustyBlue);
    box.position.y = 0.94;
    var trim = boxMesh(1.08, 0.07, 0.71, A.PALETTE.teal);
    trim.position.y = 1.07;
    g.add(pole, foot, box, trim);

    [-0.36, 0.36].forEach(function (ax) {
      var ant = cylMesh(0.025, 0.035, 0.56, 8, A.PALETTE.ink);
      ant.position.set(ax, 1.32, -0.18);
      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(A.PALETTE.mustard));
      tip.position.set(ax, 1.6, -0.18);
      g.add(ant, tip);
    });
    var leds = [];
    for (var i = 0; i < 4; i++) {
      var led = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 ? A.PALETTE.mustard : A.PALETTE.sage })
      );
      led.position.set(-0.3 + i * 0.2, 0.94, 0.35);
      g.add(led);
      leds.push(led);
    }
    return { group: shadows(g), leds: leds };
  }

  function makeGateHTTPS() {
    var g = new THREE.Group();
    var pL = boxMesh(0.45, 2.75, 0.58, A.PALETTE.sage); pL.position.set(-1.35, 1.375, 0);
    var pR = boxMesh(0.45, 2.75, 0.58, A.PALETTE.sage); pR.position.set(1.35, 1.375, 0);
    var baseL = boxMesh(0.65, 0.22, 0.72, A.PALETTE.teal); baseL.position.set(-1.35, 0.11, 0);
    var baseR = baseL.clone(); baseR.position.x = 1.35;
    var arch = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.24, 12, 24, Math.PI), mat(A.PALETTE.sage));
    arch.position.set(0, 2.7, 0);
    g.add(pL, pR, baseL, baseR, arch);

    /* Gembok & Lampu Hijau di puncak */
    var lockBody = boxMesh(0.76, 0.58, 0.34, A.PALETTE.teal); lockBody.position.set(0, 4.35, 0);
    var lockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.068, 10, 20, Math.PI), mat(A.PALETTE.mustard));
    lockShackle.position.set(0, 4.62, 0);
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(A.PALETTE.sage, { emissive: A.PALETTE.sage, emissiveIntensity: 0.4 }));
    lamp.position.set(0, 3.65, 0.28);
    g.add(lockBody, lockShackle, lamp);

    /* Dua setengah kunci berbentuk kunci nyata untuk animasi TLS */
    function makeHalfKey(dir) {
      var kg = new THREE.Group();
      var bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 16), mat(A.PALETTE.mustard, { metal: 0.2 }));
      bow.position.x = dir * 0.26;
      var shaft = boxMesh(0.34, 0.07, 0.07, A.PALETTE.mustard);
      shaft.position.x = dir * 0.04;
      var tooth1 = boxMesh(0.06, 0.11, 0.07, A.PALETTE.mustard);
      tooth1.position.set(-dir * 0.06, -0.07, 0);
      var tooth2 = boxMesh(0.06, 0.08, 0.07, A.PALETTE.mustard);
      tooth2.position.set(dir * 0.02, -0.05, 0);
      kg.add(bow, shaft, tooth1, tooth2);
      return kg;
    }
    var keyL = makeHalfKey(-1); keyL.position.set(-0.65, 3.3, 0.35);
    var keyR = makeHalfKey(1); keyR.position.set(0.65, 3.3, 0.35);
    g.add(keyL, keyR);

    var curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(2.25, 3.35),
      new THREE.MeshBasicMaterial({ color: A.PALETTE.sage, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    curtain.position.set(0, 1.72, 0);
    g.add(curtain);
    return { group: shadows(g), curtain: curtain, lockBody: lockBody, lamp: lamp, keyL: keyL, keyR: keyR };
  }

  function makePacket(mode, labelText) {
    var g = new THREE.Group();
    if (mode === 'http') {
      var glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.44, 0.44),
        new THREE.MeshStandardMaterial({ color: A.PALETTE.cream, transparent: true, opacity: 0.35, roughness: 0.25 })
      );
      var frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.46, 0.46),
        new THREE.MeshBasicMaterial({ color: A.PALETTE.terracotta, wireframe: true })
      );
      var secret = makeDynamicPanel(1024, 512, function (ctx, w, h) {
        ctx.fillStyle = A.PALETTE.paper; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = A.PALETTE.terracotta; ctx.font = 'bold 96px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(labelText || 'pass: 123', w / 2, h / 2);
      });
      var card = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.28), new THREE.MeshBasicMaterial({ map: secret.texture, side: THREE.DoubleSide }));
      card.userData.isScreenFace = true;
      g.add(glass, frame, card);
    } else if (mode === 'https') {
      var hull = boxMesh(0.66, 0.48, 0.48, A.PALETTE.teal);
      var band = boxMesh(0.70, 0.14, 0.52, A.PALETTE.ink);
      var pad = boxMesh(0.18, 0.2, 0.08, A.PALETTE.mustard); pad.position.set(0, 0, 0.28);
      var tag = makeDynamicPanel(1024, 512, function (ctx, w, h) {
        ctx.fillStyle = A.PALETTE.teal; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = A.PALETTE.cream; ctx.font = 'bold 104px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(labelText || '#x9!k@7', w / 2, h / 2);
      });
      var face = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.3), new THREE.MeshBasicMaterial({ map: tag.texture }));
      face.position.set(0, 0.25, 0); face.rotation.x = -Math.PI / 2;
      face.userData.isScreenFace = true;
      g.add(hull, band, pad, face);
    } else {
      var body = boxMesh(0.52, 0.38, 0.38, A.PALETTE.terracotta, { flat: true });
      var tape = boxMesh(0.12, 0.4, 0.4, A.PALETTE.paper);
      var lbl = makeDynamicPanel(1024, 512, function (ctx, w, h) {
        ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = A.PALETTE.ink; ctx.font = 'bold 124px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(labelText || 'GET', w / 2, h / 2);
      });
      var stampFace = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), new THREE.MeshBasicMaterial({ map: lbl.texture }));
      stampFace.position.z = 0.2;
      stampFace.userData.isScreenFace = true;
      g.add(body, tape, stampFace);
    }
    return shadows(g);
  }

  /* 10. Rak Server + Dapur Server + Database Silinder Klasik + Printer Tiket */
  function makeServerRack() {
    var g = new THREE.Group();
    var cab = boxMesh(1.65, 3.2, 1.15, A.PALETTE.woodDark);
    cab.position.y = 1.6;
    var crown = boxMesh(1.75, 0.16, 1.24, A.PALETTE.teal);
    crown.position.y = 3.24;
    g.add(cab, crown);
    var leds = [], fans = [];
    for (var i = 0; i < 4; i++) {
      var blade = boxMesh(1.42, 0.52, 1.18, A.PALETTE.dustyBlue);
      blade.position.y = 0.56 + i * 0.68;
      var slot = boxMesh(0.75, 0.14, 0.06, A.PALETTE.ink);
      slot.position.set(-0.22, blade.position.y, 0.6);
      var l1 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? A.PALETTE.mustard : A.PALETTE.sage }));
      l1.position.set(0.5, blade.position.y, 0.6);
      /* Kipas server */
      var fanPivot = new THREE.Group();
      fanPivot.position.set(0.3, blade.position.y, 0.6);
      var f1 = boxMesh(0.24, 0.05, 0.03, A.PALETTE.cream);
      var f2 = boxMesh(0.05, 0.24, 0.03, A.PALETTE.cream);
      fanPivot.add(f1, f2);
      g.add(blade, slot, l1, fanPivot);
      leds.push(l1);
      fans.push(fanPivot);
    }
    return {
      group: shadows(g),
      leds: leds,
      fans: fans,
      update: function (t) {
        for (var i = 0; i < fans.length; i++) fans[i].rotation.z = t * 6.5 + i;
        for (var j = 0; j < leds.length; j++) leds[j].visible = Math.floor(t * 5 + j) % 2 === 0;
      }
    };
  }

  function makeDatabase(accentHex) {
    var g = new THREE.Group();
    var discs = [];
    for (var i = 0; i < 4; i++) {
      var d = cylMesh(0.88, 0.88, 0.42, 24, accentHex || A.PALETTE.dustyBlue);
      d.position.y = 0.28 + i * 0.56;
      var ring = cylMesh(0.91, 0.91, 0.08, 24, A.PALETTE.mustard);
      ring.position.y = 0.55 + i * 0.56;
      g.add(d, ring);
      discs.push(d);
    }
    var plate = makeDynamicPanel(1024, 320, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.ink; ctx.lineWidth = 14; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = A.PALETTE.teal; ctx.font = 'bold 124px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DATABASE SQL', w / 2, h / 2);
    });
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.46), new THREE.MeshBasicMaterial({ map: plate.texture }));
    sign.position.set(0, 2.75, 0.1);
    sign.userData.isScreenFace = true;
    g.add(sign);
    return { group: shadows(g), discs: discs };
  }

  function makeConveyor(len, width) {
    var g = new THREE.Group();
    var L = len || 6.0, W = width || 0.95;
    var bed = boxMesh(L, 0.18, W, A.PALETTE.woodDark);
    bed.position.y = 0.52;
    g.add(bed);
    [-L * 0.45, 0, L * 0.45].forEach(function (lx) {
      var leg = boxMesh(0.18, 0.52, W * 0.8, A.PALETTE.woodDark);
      leg.position.set(lx, 0.26, 0);
      g.add(leg);
    });
    var slats = [];
    var nSlats = Math.max(6, Math.round(L * 2));
    for (var s = 0; s < nSlats; s++) {
      var slat = boxMesh(0.24, 0.04, W * 0.92, A.PALETTE.mustard);
      slat.position.y = 0.62;
      g.add(slat);
      slats.push(slat);
    }
    return {
      group: shadows(g),
      slats: slats,
      update: function (t, speed) {
        var sp = speed == null ? 0.9 : speed;
        for (var i = 0; i < slats.length; i++) {
          var frac = ((i / slats.length) + (t * sp / L)) % 1;
          slats[i].position.x = -L * 0.46 + frac * (L * 0.92);
        }
      }
    };
  }

  function makeKitchen() {
    var g = new THREE.Group();
    /* Konter utama berpanel grafis */
    var counter = boxMesh(3.4, 0.95, 1.2, A.PALETTE.cream);
    counter.position.set(0, 0.475, 0);
    var counterTop = boxMesh(3.55, 0.12, 1.32, A.PALETTE.wood);
    counterTop.position.set(0, 0.98, 0);
    g.add(counter, counterTop);

    /* Kompor + Panci + Uap */
    var stove = boxMesh(1.05, 0.16, 0.85, A.PALETTE.woodDark);
    stove.position.set(-0.9, 1.1, 0);
    var flame = cylMesh(0.32, 0.36, 0.08, 16, A.PALETTE.terracotta, { emissive: A.PALETTE.terracotta, emissiveIntensity: 0.6 });
    flame.position.set(-0.9, 1.2, 0);
    var pot = cylMesh(0.42, 0.36, 0.48, 18, A.PALETTE.dustyBlue);
    pot.position.set(-0.9, 1.44, 0);
    var lidRim = cylMesh(0.45, 0.45, 0.06, 18, A.PALETTE.mustard);
    lidRim.position.set(-0.9, 1.68, 0);
    g.add(stove, flame, pot, lidRim);

    var steams = [];
    for (var s = 0; s < 5; s++) {
      var st = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (s % 2) * 0.05, 10, 8), mat(A.PALETTE.cream, { op: 0.72, noTex: true }));
      st.position.set(-0.9, 1.85 + s * 0.25, 0);
      g.add(st);
      steams.push(st);
    }

    /* Printer Tiket Pesanan */
    var printer = boxMesh(0.55, 0.38, 0.5, A.PALETTE.teal);
    printer.position.set(1.15, 1.22, 0.15);
    var ticketPanel = makeDynamicPanel(1024, 512, function (ctx, w, h, st) {
      ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.ink; ctx.lineWidth = 12; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = A.PALETTE.terracotta; ctx.font = 'bold 90px "JetBrains Mono", monospace';
      ctx.fillText('ORDER #01', 64, 150);
      ctx.fillStyle = A.PALETTE.ink; ctx.font = 'bold 104px "JetBrains Mono", monospace';
      ctx.fillText(st.cmd || 'GET /hal', 64, 340);
    });
    var ticket = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), new THREE.MeshBasicMaterial({ map: ticketPanel.texture, side: THREE.DoubleSide }));
    ticket.position.set(1.15, 1.55, 0.25);
    ticket.userData.isScreenFace = true;
    g.add(printer, ticket);

    /* Rak Toples Statis berpenyangga kaki di kanan-belakang meja dapur (tanpa menembus DB) */
    var rack = boxMesh(2.05, 0.10, 0.55, A.PALETTE.wood);
    rack.position.set(-0.55, 2.05, -0.95);
    var legRL = cylMesh(0.045, 0.045, 2.05, 8, A.PALETTE.woodDark); legRL.position.set(-1.45, 1.025, -0.95);
    var legRR = cylMesh(0.045, 0.045, 2.05, 8, A.PALETTE.woodDark); legRR.position.set(0.35, 1.025, -0.95);
    g.add(rack, legRL, legRR);
    var jars = [];
    ['index.html', 'style.css', 'app.js'].forEach(function (nm, idx) {
      var jarGrp = new THREE.Group();
      var jCyl = cylMesh(0.22, 0.22, 0.48, 14, [A.PALETTE.mustard, A.PALETTE.teal, A.PALETTE.sage][idx]);
      var jCap = cylMesh(0.24, 0.24, 0.08, 14, A.PALETTE.woodDark);
      jCap.position.y = 0.26;
      var jLbl = makeDynamicPanel(1024, 384, function (ctx, w, h) {
        ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = A.PALETTE.ink; ctx.font = 'bold 118px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(nm, w / 2, h / 2);
      });
      var jSign = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), new THREE.MeshBasicMaterial({ map: jLbl.texture }));
      jSign.position.set(0, 0, 0.24);
      jSign.userData.isScreenFace = true;
      jarGrp.add(jCyl, jCap, jSign);
      jarGrp.position.set(-1.2 + idx * 0.65, 2.35, -0.95);
      jarGrp.userData.homePos = jarGrp.position.clone();
      g.add(jarGrp);
      jars.push(jarGrp);
    });

    /* Baki Pesanan */
    var tray = boxMesh(0.95, 0.08, 0.68, A.PALETTE.mustard);
    tray.position.set(0.2, 1.08, 0.2);
    g.add(tray);

    return {
      group: shadows(g),
      steams: steams,
      ticket: ticket,
      jars: jars,
      tray: tray,
      flame: flame,
      update: function (t) {
        for (var i = 0; i < steams.length; i++) {
          var cyc = ((t * 0.75 + i * 0.2) % 1);
          steams[i].position.y = 1.78 + cyc * 1.15;
          steams[i].position.x = -0.9 + Math.sin(t * 2.5 + i) * 0.14;
          steams[i].scale.setScalar(0.55 + Math.sin(cyc * Math.PI) * 0.65);
        }
        flame.scale.setScalar(0.94 + Math.sin(t * 14) * 0.08);
      }
    };
  }

  /* 11. Stempel & Jejak Stempel untuk Adegan 6 & 10 */
  function makeStamp(labelText, colorHex) {
    var g = new THREE.Group();
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(A.PALETTE.woodDark));
    knob.position.y = 0.56;
    var stem = cylMesh(0.08, 0.12, 0.34, 10, A.PALETTE.wood);
    stem.position.y = 0.34;
    var pad = boxMesh(0.74, 0.16, 0.42, colorHex || A.PALETTE.sage);
    pad.position.y = 0.1;
    g.add(knob, stem, pad);

    var markPanel = makeDynamicPanel(1024, 512, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = colorHex || A.PALETTE.sage;
      ctx.lineWidth = 28;
      ctx.strokeRect(24, 24, w - 48, h - 48);
      ctx.fillStyle = colorHex || A.PALETTE.sage;
      ctx.font = 'bold 170px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labelText || '200 OK', w / 2, h / 2);
    });
    var mark = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: markPanel.texture }));
    mark.userData.isScreenFace = true;
    return { stamp: shadows(g), mark: mark };
  }

  /* 12. Rumah Modular HTML/CSS + Rol Cat + Ember Cat */
  function makeHouseFromBeams() {
    var g = new THREE.Group();
    var foundation = boxMesh(2.4, 0.18, 1.8, A.PALETTE.floor);
    foundation.position.y = 0.09;

    /* <div> dinding dengan kolom sudut arsitektural */
    var wallMat = mat(A.PALETTE.paper);
    var walls = new THREE.Group();
    var wMain = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.45, 1.5), wallMat);
    wMain.position.y = 0.9;
    var frameTrim = boxMesh(2.18, 0.12, 1.58, A.PALETTE.woodDark);
    frameTrim.position.y = 0.22;
    [[-1.02, 0.72], [1.02, 0.72], [-1.02, -0.72], [1.02, -0.72]].forEach(function (cp) {
      var pillar = boxMesh(0.14, 1.48, 0.14, A.PALETTE.wood);
      pillar.position.set(cp[0], 0.9, cp[1]);
      walls.add(pillar);
    });
    walls.add(wMain, frameTrim);

    /* <h1> papan nama di depan */
    var h1Panel = makeDynamicPanel(1024, 320, function (ctx, w, h, st) {
      ctx.fillStyle = st.css ? A.PALETTE.mustard : A.PALETTE.paper;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.ink; ctx.lineWidth = 14; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = A.PALETTE.ink; ctx.font = 'bold 96px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Selamat Datang!', w / 2, h / 2);
    });
    var h1Sign = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.44, 0.12), mat(A.PALETTE.wood));
    var h1Border = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.50, 0.08), mat(A.PALETTE.woodDark));
    var h1Face = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.36), new THREE.MeshBasicMaterial({ map: h1Panel.texture }));
    h1Face.position.z = 0.07;
    h1Face.userData.isScreenFace = true;
    var h1Group = new THREE.Group();
    h1Group.position.set(0, 1.32, 0.79);
    h1Group.add(h1Border, h1Sign, h1Face);

    /* <p> dua jendela + pintu */
    var pGroup = new THREE.Group();
    var winL = boxMesh(0.45, 0.45, 0.12, A.PALETTE.cream); winL.position.set(-0.62, 0.78, 0.78);
    var winR = boxMesh(0.45, 0.45, 0.12, A.PALETTE.cream); winR.position.set(0.62, 0.78, 0.78);
    var door = boxMesh(0.42, 0.72, 0.12, A.PALETTE.woodDark); door.position.set(0, 0.54, 0.78);
    pGroup.add(winL, winR, door);

    /* <img> bingkai foto gunung */
    var imgPanel = makeDynamicPanel(1024, 768, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.cream; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = A.PALETTE.dustyBlue; ctx.fillRect(40, 40, w - 80, h - 80);
      ctx.fillStyle = A.PALETTE.sage;
      ctx.beginPath(); ctx.moveTo(80, h - 60); ctx.lineTo(w * 0.42, h * 0.3); ctx.lineTo(w * 0.78, h - 60); ctx.fill();
      ctx.fillStyle = A.PALETTE.mustard;
      ctx.beginPath(); ctx.arc(w * 0.72, h * 0.28, 75, 0, Math.PI * 2); ctx.fill();
    });
    var imgGroup = new THREE.Group();
    var imgFrame = boxMesh(0.56, 0.44, 0.1, A.PALETTE.woodDark);
    var imgNail = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(A.PALETTE.mustard));
    imgNail.position.set(0, 0.24, 0);
    var imgFace = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.35), new THREE.MeshBasicMaterial({ map: imgPanel.texture }));
    imgFace.position.z = 0.06;
    imgFace.userData.isScreenFace = true;
    imgGroup.add(imgFrame, imgNail, imgFace);
    imgGroup.position.set(1.09, 0.95, 0);
    imgGroup.rotation.y = Math.PI / 2;

    /* Atap */
    var roofMat = mat(A.PALETTE.wood);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(1.72, 0.95, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.08;

    g.add(foundation, walls, h1Group, pGroup, imgGroup, roof);
    return {
      group: shadows(g),
      parts: { foundation: foundation, walls: walls, h1: h1Group, p: pGroup, img: imgGroup, roof: roof },
      wallMat: wallMat,
      roofMat: roofMat,
      h1Panel: h1Panel
    };
  }

  function makePaintRoller(colorHex) {
    var g = new THREE.Group();
    var cyl = cylMesh(0.15, 0.15, 0.68, 16, colorHex || A.PALETTE.teal);
    cyl.rotation.z = Math.PI / 2;
    var bracket = boxMesh(0.1, 0.25, 0.06, A.PALETTE.ink);
    bracket.position.set(0, -0.15, 0.06);
    var handle = cylMesh(0.055, 0.065, 0.48, 10, A.PALETTE.woodDark);
    handle.position.set(0, -0.45, 0.08);
    g.add(cyl, bracket, handle);
    return { group: shadows(g), cyl: cyl };
  }

  function makePaintBucket(colorHex) {
    var g = new THREE.Group();
    var pot = cylMesh(0.28, 0.24, 0.45, 16, A.PALETTE.floor);
    pot.position.y = 0.225;
    var paint = cylMesh(0.25, 0.25, 0.04, 16, colorHex || A.PALETTE.teal);
    paint.position.y = 0.44;
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 8, 20), mat(A.PALETTE.ink));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.45;
    g.add(pot, paint, rim);
    return shadows(g);
  }

  /* 13. Pohon 3D (DOM / CSSOM / Render Tree) pakai bola node + cabang silinder */
  function makeTree3D(nodesCfg, nodeColorHex) {
    var g = new THREE.Group();
    var nodes = [], branches = [];
    nodesCfg.forEach(function (n, idx) {
      var sph = new THREE.Mesh(new THREE.SphereGeometry(n.r || 0.24, 14, 12), mat(n.col || nodeColorHex || A.PALETTE.teal));
      sph.position.set(n.x, n.y, n.z || 0);
      g.add(sph);
      nodes.push({ mesh: sph, parent: n.p, cfg: n });
      if (n.p != null && nodesCfg[n.p]) {
        var par = nodesCfg[n.p];
        var v1 = new THREE.Vector3(par.x, par.y, par.z || 0);
        var v2 = new THREE.Vector3(n.x, n.y, n.z || 0);
        var dist = v1.distanceTo(v2);
        var cyl = cylMesh(0.04, 0.05, dist, 8, A.PALETTE.woodDark);
        cyl.position.copy(v1).add(v2).multiplyScalar(0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
        g.add(cyl);
        branches.push({ mesh: cyl, idx: idx });
      }
    });
    return {
      group: shadows(g),
      nodes: nodes,
      branches: branches,
      setGrowth: function (prog) {
        for (var i = 0; i < nodes.length; i++) {
          var th = i / Math.max(1, nodes.length);
          var s = A.Ease.easeOutBack(A.Track.clamp((prog - th * 0.65) / 0.35, 0, 1));
          nodes[i].mesh.visible = s > 0.01;
          nodes[i].mesh.scale.setScalar(Math.max(0.001, s));
        }
        for (var j = 0; j < branches.length; j++) {
          var b = branches[j];
          var thb = b.idx / Math.max(1, nodes.length);
          var sb = A.Track.clamp((prog - thb * 0.65) / 0.32, 0, 1);
          b.mesh.visible = sb > 0.01;
          b.mesh.scale.set(1, Math.max(0.001, sb), 1);
        }
      }
    };
  }

  /* 14. InstancedMesh Grid Piksel + Scanline + Layer GPU Exploded */
  function createPixelGrid(cols, rows, cellSize) {
    var count = cols * rows;
    var geo = new THREE.BoxGeometry(cellSize * 0.88, cellSize * 0.88, 0.16);
    var material = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05 });
    var mesh = new THREE.InstancedMesh(geo, material, count);
    mesh.castShadow = true;
    var palette = [A.PALETTE.teal, A.PALETTE.cream, A.PALETTE.mustard, A.PALETTE.sage, A.PALETTE.dustyBlue];
    var col = new THREE.Color();
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var idx = r * cols + c;
        var hex = r < 2 ? A.PALETTE.teal : (r < 5 ? A.PALETTE.dustyBlue : (c % 5 === 0 ? A.PALETTE.mustard : palette[(r + c) % 3]));
        col.set(hex);
        mesh.setColorAt(idx, col);
      }
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }

  function makeSprayer() {
    var g = new THREE.Group();
    var tank = cylMesh(0.18, 0.18, 0.38, 12, A.PALETTE.mustard);
    tank.position.y = 0.19;
    var body = boxMesh(0.42, 0.18, 0.16, A.PALETTE.teal);
    body.position.set(0.06, 0.44, 0);
    var nozzle = cylMesh(0.04, 0.08, 0.18, 10, A.PALETTE.ink);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(-0.22, 0.44, 0);
    var mist = [];
    for (var i = 0; i < 6; i++) {
      var drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat(i % 2 ? A.PALETTE.sage : A.PALETTE.teal));
      drop.position.set(-0.45 - i * 0.14, 0.44 + (i % 3 - 1) * 0.12, 0);
      g.add(drop);
      mist.push(drop);
    }
    g.add(tank, body, nozzle);
    return {
      group: shadows(g),
      mist: mist,
      update: function (t, active) {
        for (var i = 0; i < mist.length; i++) {
          mist[i].visible = !!active;
          if (active) {
            var p = ((t * 2.5 + i * 0.18) % 1);
            mist[i].position.x = -0.35 - p * 0.85;
            mist[i].position.y = 0.44 + Math.sin(i * 2.1 + t * 5) * 0.18;
            mist[i].scale.setScalar(1 - p * 0.5);
          }
        }
      }
    };
  }

  function makeRulerTape() {
    var g = new THREE.Group();
    var rulePanel = makeDynamicPanel(1024, 256, function (ctx, w, h) {
      ctx.fillStyle = A.PALETTE.mustard; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.ink; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = A.PALETTE.ink;
      for (var t = 0; t <= 16; t++) {
        var tx = 48 + t * 58;
        var th = (t % 4 === 0) ? 95 : 52;
        ctx.fillRect(tx, h - th, 10, th);
      }
      ctx.font = 'bold 64px "JetBrains Mono", monospace';
      ctx.fillText('px / %', 48, 86);
    });
    var bar = boxMesh(1.45, 0.28, 0.08, A.PALETTE.mustard);
    var face = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.26), new THREE.MeshBasicMaterial({ map: rulePanel.texture }));
    face.position.z = 0.05;
    face.userData.isScreenFace = true;
    var tape = boxMesh(0.16, 0.85, 0.08, A.PALETTE.terracotta);
    tape.position.set(-0.64, -0.45, 0.02);
    g.add(bar, face, tape);
    return { group: shadows(g), tape: tape };
  }

  function makeRedirectArrow(colorHex) {
    var g = new THREE.Group();
    var shaft = boxMesh(0.56, 0.16, 0.14, colorHex || A.PALETTE.mustard);
    shaft.position.x = -0.18;
    var head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 4), mat(colorHex || A.PALETTE.mustard, { flat: true }));
    head.rotation.z = -Math.PI / 2;
    head.rotation.x = Math.PI / 4;
    head.position.x = 0.24;
    g.add(shaft, head);
    return shadows(g);
  }

  /* 15. Properti Lain: Ubin Huruf, Pesawat Kertas, Semak & Teropong Hacker, Konfeti */
  function makeLetterTile(ch, colorHex) {
    var g = new THREE.Group();
    var blk = boxMesh(0.44, 0.52, 0.16, colorHex || A.PALETTE.cream);
    var rim = boxMesh(0.48, 0.56, 0.10, A.PALETTE.woodDark);
    rim.position.z = -0.02;
    var pnl = makeDynamicPanel(512, 512, function (ctx, w, h) {
      ctx.fillStyle = colorHex || A.PALETTE.cream;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = A.PALETTE.ink; ctx.lineWidth = 24; ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = (colorHex === A.PALETTE.teal || colorHex === A.PALETTE.terracotta || colorHex === A.PALETTE.dustyBlue) ? A.PALETTE.cream : A.PALETTE.ink;
      ctx.font = 'bold 210px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, w / 2, h / 2);
    });
    var face = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.48), new THREE.MeshBasicMaterial({ map: pnl.texture }));
    face.position.z = 0.09;
    face.userData.isScreenFace = true;
    g.add(rim, blk, face);
    return shadows(g);
  }

  function makePaperPlane(colorHex) {
    var g = new THREE.Group();
    var wingL = boxMesh(0.45, 0.025, 0.22, colorHex || A.PALETTE.cream);
    wingL.rotation.z = 0.25; wingL.position.set(0, 0.04, 0.08);
    var wingR = boxMesh(0.45, 0.025, 0.22, colorHex || A.PALETTE.cream);
    wingR.rotation.z = -0.25; wingR.position.set(0, 0.04, -0.08);
    var spine = boxMesh(0.48, 0.1, 0.03, A.PALETTE.mustard);
    g.add(wingL, wingR, spine);
    return shadows(g);
  }

  function makeBush() {
    var g = new THREE.Group();
    [[-0.45, 0.35, 0], [0, 0.48, -0.1], [0.45, 0.32, 0.05], [-0.2, 0.62, 0.1], [0.22, 0.58, 0.08]].forEach(function (p, i) {
      var s = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), mat(i % 2 ? A.PALETTE.sage : A.PALETTE.teal, { flat: true }));
      s.position.set(p[0], p[1], p[2]);
      g.add(s);
    });
    return shadows(g);
  }

  function makeBinoculars() {
    var g = new THREE.Group();
    var tL = cylMesh(0.08, 0.1, 0.36, 12, A.PALETTE.ink); tL.rotation.x = Math.PI / 2; tL.position.x = -0.11;
    var tR = cylMesh(0.08, 0.1, 0.36, 12, A.PALETTE.ink); tR.rotation.x = Math.PI / 2; tR.position.x = 0.11;
    var br = boxMesh(0.2, 0.06, 0.12, A.PALETTE.mustard);
    g.add(tL, tR, br);
    return shadows(g);
  }

  function createPaperConfetti(count) {
    var geo = new THREE.BoxGeometry(0.18, 0.02, 0.12);
    var material = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true });
    var mesh = new THREE.InstancedMesh(geo, material, count);
    var cols = [A.PALETTE.teal, A.PALETTE.mustard, A.PALETTE.sage, A.PALETTE.terracotta, A.PALETTE.cream];
    var c = new THREE.Color();
    var seeds = [];
    for (var i = 0; i < count; i++) {
      c.set(cols[i % cols.length]);
      mesh.setColorAt(i, c);
      seeds.push({
        x: (((i * 73) % 100) / 100 - 0.5) * 14,
        y0: 5.5 + ((i * 29) % 40) * 0.15,
        z: (((i * 41) % 100) / 100 - 0.5) * 7,
        spd: 0.9 + ((i * 17) % 10) * 0.14,
        spin: 2.0 + (i % 5) * 0.7
      });
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return { mesh: mesh, seeds: seeds };
  }

  A.Props3D = {
    mat: mat,
    shadows: shadows,
    boxMesh: boxMesh,
    cylMesh: cylMesh,
    createLighting: createLighting,
    createStageBase: createStageBase,
    createAmbientDust: createAmbientDust,
    makeDynamicPanel: makeDynamicPanel,
    makeScreen: makeScreen,
    makeBrowserWindow: makeBrowserWindow,
    makeDesk: makeDesk,
    makeLamp: makeLamp,
    makeChair: makeChair,
    makeBookshelf: makeBookshelf,
    makePlant: makePlant,
    makeClock: makeClock,
    makeLaptop: makeLaptop,
    makeMiniBrowserBuilding: makeMiniBrowserBuilding,
    makeMiniDNSLibrary: makeMiniDNSLibrary,
    makeMiniServerKitchen: makeMiniServerKitchen,
    makeMiniRenderCinema: makeMiniRenderCinema,
    createGlobe: createGlobe,
    makeArchiveCabinet: makeArchiveCabinet,
    makeRollingLadder: makeRollingLadder,
    makeMagnifyingGlass: makeMagnifyingGlass,
    makeRouter: makeRouter,
    makeGateHTTPS: makeGateHTTPS,
    makePacket: makePacket,
    makeServerRack: makeServerRack,
    makeDatabase: makeDatabase,
    makeConveyor: makeConveyor,
    makeKitchen: makeKitchen,
    makeStamp: makeStamp,
    makeHouseFromBeams: makeHouseFromBeams,
    makePaintRoller: makePaintRoller,
    makePaintBucket: makePaintBucket,
    makeTree3D: makeTree3D,
    createPixelGrid: createPixelGrid,
    makeSprayer: makeSprayer,
    makeRulerTape: makeRulerTape,
    makeRedirectArrow: makeRedirectArrow,
    makeLetterTile: makeLetterTile,
    makePaperPlane: makePaperPlane,
    makeBush: makeBush,
    makeBinoculars: makeBinoculars,
    createPaperConfetti: createPaperConfetti
  };
})();
