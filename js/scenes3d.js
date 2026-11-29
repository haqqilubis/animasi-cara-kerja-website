/* Implementasi 10 Adegan Edukasi 3D ("Diorama Kertas Hangat") + Shot List Kamera:
   1. Intro (0-30)         2. Browser & Domain (30-60)   3. DNS Server (60-90)
   4. HTTP & HTTPS (90-120) 5. Web Server & DB (120-150)  6. Kode Status HTTP (150-180)
   7. HTML & CSS (180-210)  8. JavaScript (210-240)        9. Proses Rendering (240-270)
   10. Outro (270-300) */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp;
  var C = A.Chars3D, P = A.Props3D, PAL = A.PALETTE, T = A.Track, E = A.Ease;

  function hasActiveSub(t) {
    for (var i = 0; i < A.subtitles.length; i++) {
      if (t >= A.subtitles[i].start && t < A.subtitles[i].end - 0.15) return true;
    }
    return false;
  }

  function makeBox(w, h, d, hex) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), A.Props3D.mat(hex));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* Helper untuk mencegah redraw CanvasTexture tiap frame jika state tidak berubah */
  function redrawIf(panel, key, state) {
    if (panel._lastKey === key) return;
    panel._lastKey = key;
    panel.redraw(state);
  }

  var S3D = [];

  /* ==================== ADEGAN 1: INTRO (0–30) ==================== */
  S3D[0] = {
    shots: [
      { t: 0,    pos: [3.6, 4.1, 10.6], look: [0.0, 1.45, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 5.5,  pos: [2.5, 2.8, 6.6],  look: [0.05, 1.38, 0.1], fov: 28, ease: 'easeInOutCubic' },
      { t: 10.0, pos: [1.75, 2.25, 4.1], look: [0.05, 1.35, 0.15], fov: 27, ease: 'easeInOutCubic' },
      { t: 14.5, pos: [2.0, 4.3, 10.6], look: [-0.1, 2.0, -0.5], fov: 30, ease: 'easeInOutCubic' },
      { t: 21.0, pos: [-0.5, 4.4, 10.8], look: [0.1, 2.0, -0.5],  fov: 30, ease: 'easeInOutCubic' },
      { t: 26.2, pos: [1.6, 3.6, 9.6],  look: [0.0, 1.55, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 30.0, pos: [0.32, 1.45, 1.55], look: [0.05, 1.35, -0.15], fov: 25, ease: 'easeInCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(26, 11, 4.5);
      var shelf = P.makeBookshelf(); shelf.position.set(-4.3, 0, -2.5); shelf.rotation.y = 0.25;
      var plant = P.makePlant(); plant.group.position.set(4.1, 0, -2.1);
      var lamp = P.makeLamp(); lamp.position.set(1.22, 0.95, -0.45);
      var desk = P.makeDesk(); desk.position.set(0, 0, -0.15);
      var chair = P.makeChair(); chair.position.set(-0.08, 0, 0.72); chair.rotation.y = Math.PI - 0.12;

      var clock = P.makeClock(true);
      clock.group.position.set(-2.05, 1.48, -0.35);
      clock.group.rotation.y = 0.16;

      var raka = C.createRaka();
      raka.root.position.set(-0.08, 0.14, 0.72);
      raka.root.rotation.y = Math.PI - 0.12;
      raka.shadow.visible = false;

      var laptop = P.makeLaptop();
      laptop.group.position.set(0.08, 0.95, 0.18);
      laptop.group.rotation.y = -0.12;

      /* Peta Perjalanan Diorama Gulungan Kertas + 4 Bangunan Mini */
      var mapGroup = new THREE.Group();
      var scrollPaper = P.boxMesh(6.7, 0.08, 1.75, PAL.paper);
      scrollPaper.position.set(0, 2.38, -1.25);
      var rollL = P.cylMesh(0.22, 0.22, 1.9, 14, PAL.mustard);
      rollL.rotation.x = Math.PI / 2; rollL.position.set(-3.35, 2.48, -1.25);
      var rollR = P.cylMesh(0.22, 0.22, 1.9, 14, PAL.mustard);
      rollR.rotation.x = Math.PI / 2; rollR.position.set(3.35, 2.48, -1.25);
      mapGroup.add(scrollPaper, rollL, rollR);

      /* Jalan kertas berkelok di atas gulungan */
      var roadSegs = [];
      for (var s = 0; s < 10; s++) {
        var rx = -2.75 + s * 0.61;
        var rz = -1.25 + Math.sin(s * 0.85) * 0.26;
        var seg = P.boxMesh(0.56, 0.06, 0.40, s % 2 ? PAL.dustyBlue : PAL.floor);
        seg.position.set(rx, 2.44, rz);
        seg.rotation.y = Math.cos(s * 0.85) * 0.3;
        mapGroup.add(seg);
        roadSegs.push(seg);
      }

      var bldgPos = [[-2.45, 2.46, -1.3], [-0.85, 2.46, -1.05], [0.85, 2.46, -1.3], [2.45, 2.46, -1.05]];
      var buildings = [
        P.makeMiniBrowserBuilding(),
        P.makeMiniDNSLibrary(),
        P.makeMiniServerKitchen(),
        P.makeMiniRenderCinema()
      ];
      buildings.forEach(function (b, idx) {
        b.position.set(bldgPos[idx][0], bldgPos[idx][1], bldgPos[idx][2]);
        b.scale.setScalar(0.001);
        mapGroup.add(b);
      });

      var miniDina = C.createDina();
      miniDina.root.scale.setScalar(0.42);
      miniDina.root.visible = false;
      mapGroup.add(miniDina.root);

      g.add(dust.mesh, shelf, plant.group, lamp, desk, chair, clock.group, raka.root, laptop.group, mapGroup);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.plant = plant;
      this.lamp = lamp;
      this.clock = clock;
      this.raka = raka;
      this.laptop = laptop;
      this.mapGroup = mapGroup;
      this.rollL = rollL;
      this.rollR = rollR;
      this.scrollPaper = scrollPaper;
      this.buildings = buildings;
      this.bldgPos = bldgPos;
      this.miniDina = miniDina;
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);
      this.plant.update(t);
      this.lamp.rotation.y = Math.sin(t * 1.4) * 0.05;

      var typing = lt >= 8.8 && lt <= 13.5;
      var mood = lt < 13.8 ? 'confused' : (lt < 23 ? 'neutral' : 'happy');
      C.animateIdle(this.raka, t, { mood: mood, speaking: hasActiveSub(t) });
      C.poseSit(this.raka, t, typing);
      if (lt < 8.8) this.raka.head.rotation.z = Math.sin(t * 1.8) * 0.14;
      else this.raka.head.rotation.z = 0;

      /* Jam digital 0,0 -> 0,8 dtk */
      var secVal = lt < 13.6 ? 0.0 : T.track(lt, 13.6, 23.0, 0.1, 0.8);
      var secKey = secVal.toFixed(1);
      redrawIf(this.clock.panel, secKey, { text: secKey.replace('.', ',') + ' dtk' });

      /* Ketikan URL & kursor presisi di layar laptop -> Halaman Siap di lt >= 24 */
      var url = 'www.contohweb.com';
      var count = Math.floor(T.phase(lt, 9.2, 13.4) * url.length + 0.001);
      var readyPage = lt >= 24.0;
      var loading = lt >= 13.8 && !readyPage;
      var spinTick = loading ? Math.floor(lt * 20) : 0;
      var caretOn = lt < 13.8 && (Math.floor(lt * 2.5) % 2 === 0);
      var key = count + '_' + (caretOn ? 1 : 0) + '_' + (readyPage ? 2 : (loading ? 1 : 0)) + '_' + spinTick;
      redrawIf(this.laptop.panel, key, {
        url: url.substr(0, count),
        caret: caretOn,
        loading: loading,
        readyPage: readyPage,
        spin: lt * 6.5,
        statusText: 'Meminta halaman...'
      });

      /* Title overlay awal */
      var titleOp = (1 - T.phase(lt, 4.8, 5.8)) * T.phase(lt, 0.2, 0.8);
      if (titleOp > 0.01) {
        eng.putLabel({ x: 960, y: 145, text: 'Bagaimana Cara Kerja Website?', tone: 'teal', opacity: titleOp, scale: 1.35 });
      }

      /* Peta Perjalanan menggulung terbuka (lt = 6..14) + 4 Bangunan Pop + Mini Dina berlari */
      var mapOpen = T.track(lt, 6.0, 12.0, 0.02, 1, E.easeOutCubic);
      this.mapGroup.visible = lt >= 5.8;
      this.scrollPaper.scale.x = mapOpen;
      this.rollL.position.x = -3.35 * mapOpen;
      this.rollR.position.x = 3.35 * mapOpen;
      this.rollL.rotation.z = mapOpen * Math.PI * 3;
      this.rollR.rotation.z = -mapOpen * Math.PI * 3;

      var names = ['Browser', 'DNS', 'Web Server', 'Render'];
      var tones = ['teal', 'mustard', 'blue', 'sage'];
      for (var i = 0; i < 4; i++) {
        var sc = T.track(lt, 12.5 + i * 1.4, 13.5 + i * 1.4, 0.001, 0.65, E.easeOutBack);
        this.buildings[i].scale.setScalar(sc);
        this.buildings[i].position.y = this.bldgPos[i][1] + Math.sin(t * 2.5 + i) * 0.04;
        if (sc > 0.35 && lt < 26.8) {
          eng.putLabel({
            world: [this.bldgPos[i][0], this.bldgPos[i][1] + 1.25, this.bldgPos[i][2]],
            text: names[i],
            mono: true,
            tone: tones[i],
            opacity: Math.min(1, sc / 0.65) * (1 - T.phase(lt, 26.0, 26.8))
          });
        }
      }

      if (lt >= 13.2 && lt <= 26.5) {
        this.miniDina.root.visible = true;
        var pProg = T.phase(lt, 13.2, 26.0);
        var dPos = T.keyframes(pProg, [
          { t: 0.0, v: [-2.75, 2.46, -0.75] },
          { t: 0.22, v: [-0.95, 2.46, -0.65] },
          { t: 0.44, v: [0.85, 2.46, -0.75] },
          { t: 0.66, v: [2.45, 2.46, -0.65] },
          { t: 1.0, v: [-2.45, 2.46, -0.75] }
        ]);
        this.miniDina.root.position.set(dPos[0], dPos[1], dPos[2]);
        this.miniDina.root.rotation.y = pProg > 0.66 ? -Math.PI / 2 : Math.PI / 2;
        C.animateIdle(this.miniDina, t, { mood: 'happy', speaking: false });
        C.poseWalk(this.miniDina, t, 10.5, true);
      } else {
        this.miniDina.root.visible = false;
      }
    }
  };

  /* ==================== ADEGAN 2: BROWSER & DOMAIN (30–60) ==================== */
  S3D[1] = {
    shots: [
      { t: 0,  pos: [-0.4, 3.4, 13.4], look: [-0.2, 1.9, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 6,  pos: [-1.0, 3.1, 11.6], look: [-0.9, 1.95, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 12, pos: [-0.8, 2.8, 11.2], look: [-0.8, 1.85, 0.0],  fov: 29, ease: 'easeInOutCubic' },
      { t: 19, pos: [1.6, 3.1, 10.8],  look: [1.3, 1.8, 0.0],  fov: 29, ease: 'easeInOutCubic' },
      { t: 25, pos: [0.0, 3.4, 12.8],  look: [0.0, 1.85, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 30, pos: [0.4, 3.5, 12.6],  look: [0.2, 1.85, -0.2], fov: 29, ease: 'easeInOutCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(24, 13, 4.5);

      var raka = C.createRaka();
      raka.root.position.set(-3.95, 0, 0.9);
      raka.root.rotation.y = 0.45;

      /* Jendela Browser besar beresolusi tinggi */
      var board = P.makeBrowserWindow(5.2, 2.9, function (ctx, w, h, st, barH) {
        ctx.fillStyle = PAL.paper;
        ctx.fillRect(48, barH + 22, w - 96, 86);
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6; ctx.strokeRect(48, barH + 22, w - 96, 86);
        ctx.font = 'bold 44px "JetBrains Mono", monospace';
        var x = 76;
        var u1 = 'https://', u2 = 'www.contohweb.com', u3 = '/halaman';
        ctx.fillStyle = st.stage >= 0 ? PAL.sage : PAL.ink; ctx.fillText(u1, x, barH + 80); x += ctx.measureText(u1).width;
        ctx.fillStyle = st.stage >= 1 ? PAL.teal : PAL.ink; ctx.fillText(u2, x, barH + 80); x += ctx.measureText(u2).width;
        ctx.fillStyle = st.stage >= 2 ? PAL.terracotta : PAL.ink; ctx.fillText(u3, x, barH + 80);

        /* Blok ilustrasi kontak <-> nomor telepon (tanpa terpotong teks) */
        ctx.fillStyle = PAL.cream; ctx.fillRect(48, barH + 135, w - 96, h - barH - 165);
        ctx.strokeStyle = PAL.floor; ctx.lineWidth = 6; ctx.strokeRect(48, barH + 135, w - 96, h - barH - 165);
        ctx.fillStyle = PAL.teal; ctx.fillRect(82, barH + 175, 535, 140);
        ctx.fillStyle = PAL.cream; ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Nama: contohweb.com', 106, barH + 258);
        ctx.fillStyle = PAL.mustard; ctx.fillRect(645, barH + 175, 535, 140);
        ctx.fillStyle = PAL.ink;
        ctx.fillText('IP: 172.217.14.206', 670, barH + 258);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(st.ipMode ? 'Komputer memproses angka biner -> alamat IP' : 'Browser menerjemahkan URL menjadi halaman', 84, h - 55);
      }, { stand: true, resW: 1280 });
      board.group.position.set(-1.1, 2.48, -0.85);

      /* 3 Jendela Browser Mini (tanpa logo merek) */
      var bCols = [PAL.terracotta, PAL.mustard, PAL.teal];
      var miniBrowsers = bCols.map(function (col, idx) {
        var mb = P.makeBrowserWindow(1.12, 0.82, function (ctx, w, h, st, barH) {
          ctx.fillStyle = col; ctx.fillRect(80, barH + 55, w - 160, 110);
          ctx.fillStyle = PAL.floor; ctx.fillRect(80, barH + 195, w - 160, 75);
        }, { resW: 1024, headerColor: col });
        mb.group.position.set(-2.95 + idx * 1.35, 0.55, 1.35);
        g.add(mb.group);
        return mb;
      });

      /* 3 Gerbong Slot URL (Protokol, Domain, Path) */
      var slotDefs = [
        { lbl: 'Protokol', val: 'https://', col: PAL.sage, x: -2.85 },
        { lbl: 'Domain', val: 'contohweb', col: PAL.teal, x: -1.1 },
        { lbl: 'Path', val: '/halaman', col: PAL.terracotta, x: 0.65 }
      ];
      var slots = slotDefs.map(function (sd) {
        var car = P.makeScreen(1.48, 0.70, function (ctx, w, h, st) {
          ctx.fillStyle = st.lit ? sd.col : PAL.floor; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = (st.lit && sd.col !== PAL.sage) ? PAL.cream : PAL.ink;
          ctx.font = 'bold 116px "JetBrains Mono", monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(sd.val, w / 2, h / 2);
        }, { resW: 1024, frameColor: PAL.woodDark });
        car.group.position.set(sd.x, 0.65, 0.25);
        car.group.scale.setScalar(0.001);
        g.add(car.group);
        return car;
      });

      /* Ubin Huruf Domain yang jatuh pecah menjadi biner */
      var domChars = ['c', 'o', 'n', 't', 'o', 'h'];
      var letterTiles = domChars.map(function (ch, idx) {
        var ltTile = P.makeLetterTile(ch, idx % 2 ? PAL.teal : PAL.mustard);
        ltTile.position.set(-2.1 + idx * 0.44, 2.15, 0.55);
        ltTile.visible = false;
        g.add(ltTile);
        return ltTile;
      });

      /* Cascade Digit Biner 0/1 InstancedMesh -> Panel IP + Globe */
      var binGeo = new THREE.BoxGeometry(0.14, 0.22, 0.08);
      var binMat = new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true });
      var binMesh = new THREE.InstancedMesh(binGeo, binMat, 36);
      var bCol = new THREE.Color();
      for (var bi = 0; bi < 36; bi++) {
        bCol.set(bi % 2 ? PAL.teal : PAL.ink);
        binMesh.setColorAt(bi, bCol);
      }
      if (binMesh.instanceColor) binMesh.instanceColor.needsUpdate = true;
      binMesh.visible = false;

      var ipScreen = P.makeScreen(2.25, 0.90, function (ctx, w, h, st) {
        ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = PAL.mustard; ctx.font = 'bold 96px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(st.ipReady ? '172.217.14.206' : '10101100 110110', w / 2, h / 2);
      }, { stand: true, resW: 1024, frameColor: PAL.mustard });
      ipScreen.group.position.set(2.95, 0.88, 1.05);

      var globe = P.createGlobe();
      globe.group.position.set(2.95, 2.55, -0.35);

      g.add(dust.mesh, raka.root, board.group, binMesh, ipScreen.group, globe.group);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.raka = raka;
      this.board = board;
      this.miniBrowsers = miniBrowsers;
      this.slots = slots;
      this.slotDefs = slotDefs;
      this.letterTiles = letterTiles;
      this.binMesh = binMesh;
      this.ipScreen = ipScreen;
      this.globe = globe;
      this._dummy = new THREE.Object3D();
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);

      C.animateIdle(this.raka, t, { mood: lt > 18 ? 'happy' : 'neutral', speaking: hasActiveSub(t) });
      C.poseStand(this.raka, t, lt < 6);
      if (lt >= 8 && lt < 22) {
        C.solveArmIK(this.raka, 'right', new THREE.Vector3(-2.6, 1.35 + Math.sin(t * 2) * 0.1, 0.5));
      }

      /* 3 Jendela browser mini melompat ceria (0..9s) lalu memudar */
      for (var i = 0; i < 3; i++) {
        var pop = T.track(lt, 0.6 + i * 0.7, 1.4 + i * 0.7, 0.001, 0.85, E.easeOutBack);
        var hide = 1 - T.phase(lt, 8.8, 9.6);
        this.miniBrowsers[i].group.visible = hide > 0.02;
        this.miniBrowsers[i].group.scale.setScalar(Math.max(0.001, pop * hide));
        this.miniBrowsers[i].group.position.y = 0.55 + Math.abs(Math.sin(t * 3.8 + i * 1.1)) * 0.35;
      }

      if (lt >= 4.5 && lt < 9.2) {
        eng.putLabel({ world: [-1.6, 0.35, 1.75], text: 'Browser = Penerjemah Web', analogy: true, tone: 'teal' });
      }

      /* 3 Gerbong Slot URL menyala berurutan (9.5..18s) */
      var stage = lt < 9.8 ? -1 : (lt < 12.2 ? 0 : (lt < 14.8 ? 1 : 2));
      var ipMode = lt >= 19.5;
      redrawIf(this.board.panel, stage + '_' + (ipMode ? 1 : 0), { stage: stage, ipMode: ipMode });

      for (var s = 0; s < 3; s++) {
        var sc = T.track(lt, 9.5 + s * 1.5, 10.6 + s * 1.5, 0.001, 1, E.easeOutBack);
        this.slots[s].group.scale.setScalar(sc);
        var lit = stage >= s;
        redrawIf(this.slots[s].panel, s + '_' + (lit ? 1 : 0), { lit: lit });
        if (sc > 0.4 && lt >= 9.5 && lt < 19.8) {
          eng.putLabel({ world: [this.slotDefs[s].x, 1.25, 0.25], text: this.slotDefs[s].lbl, mono: true });
        }
      }

      /* Ubin huruf jatuh -> cascade biner -> IP (15.5..26s) */
      for (var ti = 0; ti < this.letterTiles.length; ti++) {
        var tile = this.letterTiles[ti];
        tile.visible = lt >= 15.0 && lt <= 21.0;
        var dropP = T.phase(lt, 15.8 + ti * 0.22, 18.2 + ti * 0.22);
        tile.position.y = 2.15 - dropP * 1.55;
        tile.rotation.z = dropP * (ti % 2 ? 0.5 : -0.5);
      }

      this.binMesh.visible = lt >= 18.5;
      if (this.binMesh.visible) {
        var dummy = this._dummy;
        for (var bi = 0; bi < 36; bi++) {
          var cx = 2.0 + (bi % 9) * 0.22;
          var cy = 2.25 - (((bi / 9 | 0) * 0.45 + (t * 0.9)) % 1.35);
          dummy.position.set(cx, cy, 0.95);
          dummy.rotation.y = t * 2 + bi;
          dummy.updateMatrix();
          this.binMesh.setMatrixAt(bi, dummy.matrix);
        }
        this.binMesh.instanceMatrix.needsUpdate = true;
      }

      var ipReady = lt >= 22.0;
      redrawIf(this.ipScreen.panel, ipReady ? '1' : '0', { ipReady: ipReady });
      if (lt >= 19.5) {
        eng.putLabel({ world: [2.95, 1.75, 1.05], text: ipReady ? 'IP: 172.217.14.206' : 'Biner 0 & 1', mono: true, tone: ipReady ? 'mustard' : 'ink' });
      }

      /* Globe & satelit berputar searah cincin orbit */
      this.globe.sphere.rotation.y = t * 0.5;
      if (!this._satVec) this._satVec = new THREE.Vector3();
      this._satVec.set(Math.cos(t * 1.7) * 1.65, Math.sin(t * 1.7) * 1.65, 0).applyQuaternion(this.globe.orbit.quaternion);
      this.globe.sat.position.copy(this._satVec);
    }
  };

  /* ==================== ADEGAN 3: DNS SERVER (60–90) ==================== */
  S3D[2] = {
    shots: [
      { t: 0,  pos: [-0.2, 4.0, 14.0], look: [-0.15, 1.65, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 6,  pos: [-0.3, 3.2, 11.2], look: [-0.3, 1.65, -0.2],  fov: 28, ease: 'easeInOutCubic' },
      { t: 13, pos: [1.2, 2.8, 9.2],   look: [1.1, 1.65, -0.2],   fov: 28, ease: 'easeInOutCubic' },
      { t: 19, pos: [2.4, 2.7, 8.6],   look: [2.2, 1.65, -0.2],   fov: 28, ease: 'easeInOutCubic' },
      { t: 24, pos: [-0.2, 3.8, 13.8], look: [-0.15, 1.65, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 30, pos: [0.1, 3.9, 13.9],  look: [-0.1, 1.65, -0.2],  fov: 29, ease: 'easeInOutCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(26, 13, 4.5);

      /* Panel Browser + Countdown Cache TTL */
      var clientBox = P.makeBrowserWindow(2.35, 1.65, function (ctx, w, h, st, barH) {
        ctx.fillStyle = PAL.ink;
        ctx.font = 'bold 70px "JetBrains Mono", monospace';
        ctx.fillText('contohweb.com?', 52, barH + 130);
        ctx.fillStyle = st.ip ? PAL.teal : PAL.terracotta;
        ctx.font = 'bold 76px "JetBrains Mono", monospace';
        ctx.fillText(st.ip ? '172.217.14.206' : 'Cache kosong...', 52, barH + 265);
        if (st.ttl > 0) {
          ctx.fillStyle = PAL.sage;
          ctx.fillRect(52, barH + 335, w - 104, 135);
          ctx.fillStyle = PAL.ink;
          ctx.font = 'bold 68px "JetBrains Mono", monospace';
          ctx.fillText('TTL: ' + st.ttl + ' dtk', 88, barH + 425);
        }
      }, { stand: true, resW: 1024 });
      clientBox.group.position.set(-4.15, 1.52, 0.95);
      clientBox.group.rotation.y = 0.24;

      /* 5 Lemari Arsip Berjenjang: Cache -> ISP -> Root . -> TLD .com -> Authoritative */
      var cabDefs = [
        { title: 'CACHE', col: PAL.sage, x: -2.1, h: 0.85 },
        { title: 'ISP',   col: PAL.dustyBlue, x: -0.6, h: 1.0 },
        { title: 'ROOT .', col: PAL.mustard, x: 0.9, h: 1.08 },
        { title: '.COM',  col: PAL.terracotta, x: 2.4, h: 1.02 },
        { title: 'AUTH',  col: PAL.teal, x: 3.9, h: 1.12 }
      ];
      var cabinets = cabDefs.map(function (d, idx) {
        var c = P.makeArchiveCabinet(d.col, d.title);
        c.group.position.set(d.x, 0, -1.25 + Math.abs(idx - 2) * 0.14);
        c.group.scale.y = d.h;
        g.add(c.group);
        return c;
      });

      var ladder = P.makeRollingLadder(2.45);
      ladder.position.set(-1.3, 0, -0.45);

      var plane = P.makePaperPlane(PAL.mustard);
      plane.visible = false;

      var bambang = C.createBambang();
      bambang.root.position.set(-1.1, 0, 1.15);

      /* Kaca pembesar di sisi kiri Pak Bambang agar wajah & kacamata terlihat utuh + tangan kiri menggenggam gagangnya */
      var mag = P.makeMagnifyingGlass();
      mag.group.scale.setScalar(0.82);
      mag.group.position.set(-1.92, 1.62, 1.38);

      /* Kartu Catatan IP Terbang */
      var ipCard = P.makeScreen(0.95, 0.52, function (ctx, w, h) {
        ctx.fillStyle = PAL.mustard; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 124px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('172.217.14.206', w / 2, h / 2);
      }, { resW: 1024, frameColor: PAL.teal });
      ipCard.group.visible = false;

      g.add(dust.mesh, clientBox.group, ladder, plane, bambang.root, mag.group, ipCard.group);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.clientBox = clientBox;
      this.cabinets = cabinets;
      this.cabDefs = cabDefs;
      this.ladder = ladder;
      this.plane = plane;
      this.bambang = bambang;
      this.mag = mag;
      this.ipCard = ipCard;
      this._gripWorld = new THREE.Vector3();
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);

      var found = lt >= 19.5;
      var ttlActive = lt >= 22.5;
      var ttlSec = ttlActive ? Math.max(285, 300 - Math.floor((lt - 22.5) * 2)) : 0;
      redrawIf(this.clientBox.panel, (found ? 1 : 0) + '_' + ttlSec, { ip: found, ttl: ttlSec });

      /* Pesawat kertas Query dari Browser ke Cache */
      if (lt >= 0.4 && lt <= 5.2) {
        this.plane.visible = true;
        var pp = T.track(lt, 0.4, 4.8, [-3.9, 1.9, 0.9], [-2.0, 1.7, 0.4], E.easeInOutCubic);
        this.plane.position.set(pp[0], pp[1] + Math.sin(T.phase(lt, 0.4, 4.8) * Math.PI) * 0.7, pp[2]);
        this.plane.rotation.z = Math.sin(t * 4) * 0.12;
      } else {
        this.plane.visible = false;
      }

      /* 5 Laci Lemari bergantian terbuka */
      var cabLabels = ['Cache', 'ISP Resolver', 'Root (.)', 'TLD (.com)', 'Authoritative'];
      for (var i = 0; i < 5; i++) {
        var openP = T.track(lt, 4.5 + i * 3.1, 5.6 + i * 3.1, 0, 0.48, E.easeOutBack);
        if (lt > 21.5) openP *= (1 - T.phase(lt, 21.5, 23.0));
        this.cabinets[i].drawers[1].position.z = openP;
        if (lt >= 1.0 && lt < 26.8) {
          eng.putLabel({
            world: [this.cabDefs[i].x, 2.85, -1.0],
            text: cabLabels[i],
            mono: true,
            tone: i === 4 && found ? 'sage' : undefined,
            opacity: T.phase(lt, 1.0, 1.8) * (1 - T.phase(lt, 26.0, 26.8))
          });
        }
      }

      /* Pak Bambang berjalan sepanjang 5 lemari sambil memegang kaca pembesar di samping badan */
      var bx = T.keyframes(lt, [
        { t: 0,    v: -1.9 },
        { t: 5.5,  v: -0.6, ease: 'easeInOutCubic' },
        { t: 9.0,  v: 0.9,  ease: 'easeInOutCubic' },
        { t: 12.5, v: 2.4,  ease: 'easeInOutCubic' },
        { t: 16.5, v: 3.75, ease: 'easeInOutCubic' },
        { t: 22.0, v: 3.0,  ease: 'easeInOutCubic' },
        { t: 29.5, v: 2.3,  ease: 'easeInOutCubic' }
      ]);
      var walking = (lt > 1.0 && lt < 16.5) || (lt > 22.0 && lt < 28.0);
      this.bambang.root.position.x = bx;
      this.bambang.root.rotation.y = lt > 20 ? -0.25 : 0.15;
      this.ladder.position.x = bx + 0.95;

      C.animateIdle(this.bambang, t, { mood: found ? 'happy' : 'neutral', speaking: hasActiveSub(t) });
      if (walking) C.poseWalk(this.bambang, t, 6.5, false);
      else C.poseStand(this.bambang, t, false);

      /* Kaca pembesar di sisi kiri Pak Bambang; tangan kiri menggenggam ujung gagang secara presisi */
      this.mag.group.position.set(bx - 0.80, 1.62 + Math.sin(t * 2.4) * 0.06, 1.38);
      this.mag.group.rotation.set(0, 0.08, 0);
      this.mag.group.updateMatrixWorld(true);
      this.mag.gripMarker.getWorldPosition(this._gripWorld);
      C.solveArmIK(this.bambang, 'left', this._gripWorld);

      /* Teks lensa besar terbaca tajam */
      var scanIdx = Math.min(4, Math.floor(Math.max(0, lt - 4.0) / 3.2));
      var scanDomains = ['cache?', 'isp.net?', 'root (.)', 'ns1.com', 'contohweb'];
      redrawIf(this.mag.zoomPanel, scanIdx + '_' + (found ? 1 : 0), {
        found: found,
        line1: scanDomains[scanIdx],
        line2: found ? '172.217.14.206' : 'cari arsip...'
      });

      if (lt >= 4.5 && lt < 9.5) {
        eng.putLabel({ world: [bx, 2.38, 1.25], text: 'Pak Bambang (DNS)', analogy: true, tone: 'mustard' });
      }

      /* Kartu IP terbang ke Browser & Cache */
      if (lt >= 19.6 && lt <= 24.5) {
        this.ipCard.group.visible = true;
        var ipPos = T.track(lt, 19.6, 23.0, [3.9, 1.8, 0.2], [-3.9, 2.0, 1.0], E.easeInOutCubic);
        this.ipCard.group.position.set(ipPos[0], ipPos[1] + Math.sin(T.phase(lt, 19.6, 23.0) * Math.PI) * 1.15, ipPos[2]);
        this.ipCard.group.rotation.y = Math.sin(t * 3) * 0.2;
      } else {
        this.ipCard.group.visible = false;
      }
      if (lt >= 23.2) {
        eng.putLabel({ world: [-4.05, 2.75, 1.0], text: 'TTL: ' + ttlSec + 's', mono: true, tone: 'sage' });
      }
    }
  };

  /* ==================== ADEGAN 4: HTTP & HTTPS (90–120) ==================== */
  S3D[3] = {
    shots: [
      { t: 0,  pos: [-0.8, 4.3, 13.6], look: [-0.4, 1.7, 0.0], fov: 29, ease: 'easeInOutCubic' },
      { t: 5,  pos: [0.0, 3.7, 11.8],  look: [0.0, 1.8, 0.0],  fov: 29, ease: 'easeInOutCubic' },
      { t: 10, pos: [0.8, 3.3, 10.2],  look: [0.8, 2.1, 0.2],  fov: 28, ease: 'easeInOutCubic' },
      { t: 15, pos: [-2.0, 3.3, 10.6], look: [-1.8, 1.65, 0.0], fov: 29, ease: 'easeInOutCubic' },
      { t: 21, pos: [1.4, 3.5, 11.6],  look: [1.0, 1.7, 0.0],  fov: 29, ease: 'easeInOutCubic' },
      { t: 26, pos: [2.2, 3.6, 11.8],  look: [1.8, 1.7, 0.0],  fov: 29, ease: 'easeInOutCubic' },
      { t: 30, pos: [4.6, 3.2, 10.2],  look: [3.8, 1.7, 0.0],  fov: 28, ease: 'easeInCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(26, 14, 4.5);

      /* Jalan paralel 2 jalur: Jalur HTTP (belakang z=-0.9) & Jalur HTTPS (depan z=0.85) */
      var roadGroup = new THREE.Group();
      var roadHttp = P.boxMesh(13.6, 0.06, 1.25, PAL.terracotta);
      roadHttp.position.set(0, 0.03, -0.9);
      var roadHttps = P.boxMesh(13.6, 0.06, 1.45, PAL.dustyBlue);
      roadHttps.position.set(0, 0.03, 0.85);
      var divider = P.boxMesh(13.6, 0.1, 0.18, PAL.paper);
      divider.position.set(0, 0.05, 0.0);
      roadGroup.add(roadHttp, roadHttps, divider);
      g.add(roadGroup);

      /* Client Laptop Station kiri & Server Rack kanan */
      var deskPad = P.makeDesk(); deskPad.scale.set(0.55, 0.9, 1.0); deskPad.position.set(-5.3, 0, 0.2);
      var clientStation = P.makeLaptop();
      clientStation.group.position.set(-5.3, 0.85, 0.2);
      clientStation.group.rotation.y = Math.PI / 2;
      var server = P.makeServerRack();
      server.group.scale.setScalar(0.85);
      server.group.position.set(5.3, 0, 0.2);

      /* 3 Router bertiang sepanjang rute */
      var routers = [];
      [-3.1, -0.7, 2.8].forEach(function (rx) {
        var r = P.makeRouter();
        r.group.position.set(rx, 0, -2.05);
        g.add(r.group);
        routers.push(r);
      });

      /* Gerbang HTTPS ukuran besar di jalur depan */
      var gate = P.makeGateHTTPS();
      gate.group.position.set(0.8, 0, 0.85);
      gate.group.rotation.y = Math.PI / 2;

      /* Paket HTTP polos bening (jalur atas) + Dina membawa paket HTTPS baja (jalur depan) */
      var httpPacket = P.makePacket('http', 'pass: 123');
      httpPacket.scale.setScalar(1.22);
      httpPacket.position.set(-4.3, 0.68, -0.9);
      var dina = C.createDina();
      dina.root.position.set(-4.3, 0, 0.85);
      dina.root.rotation.y = Math.PI / 2;
      var httpsShield = P.makePacket('https', '#x9!k@7');
      httpsShield.scale.setScalar(0.75);
      httpsShield.position.set(0, 0.48, 0.48);
      dina.torso.add(httpsShield);
      httpsShield.visible = false;

      /* Penyadap di balik semak dengan teropong + layar tampilan teropong */
      var bush = P.makeBush(); bush.position.set(-1.6, 0, -2.35);
      var hacker = C.createHacker();
      hacker.root.position.set(-1.6, 0, -2.75);
      hacker.root.rotation.y = 0.25;
      var binoc = P.makeBinoculars();
      binoc.position.set(0, 1.4, 0.35);
      hacker.root.add(binoc);

      var spyScr = P.makeScreen(2.25, 0.9, function (ctx, w, h, st) {
        ctx.fillStyle = st.enc ? PAL.teal : PAL.terracotta;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = PAL.cream;
        ctx.font = 'bold 92px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(st.txt || 'TERBACA: pass: 123', w / 2, h / 2);
      }, { resW: 1024, frameColor: PAL.ink });
      spyScr.group.position.set(-1.6, 3.02, -2.55);

      /* Bola TCP 3-way handshake */
      var hsBall = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), P.mat(PAL.mustard, { emissive: PAL.mustard, emissiveIntensity: 0.4 }));
      hsBall.visible = false;

      g.add(dust.mesh, deskPad, clientStation.group, server.group, gate.group, httpPacket, dina.root, bush, hacker.root, spyScr.group, hsBall);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.server = server;
      this.routers = routers;
      this.gate = gate;
      this.httpPacket = httpPacket;
      this.dina = dina;
      this.httpsShield = httpsShield;
      this.hacker = hacker;
      this.spyScr = spyScr;
      this.hsBall = hsBall;
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);
      this.server.update(t);

      this.routers.forEach(function (r, idx) {
        r.leds.forEach(function (l, li) {
          l.visible = (Math.floor(t * 6) + idx) % 4 === li;
        });
      });

      /* Fase 1 (lt=3.8..9.5): TCP 3-Way Handshake; Fase 2 (9.5..13.5): TLS Kunci menyatu */
      if (lt >= 3.8 && lt <= 13.6) {
        this.hsBall.visible = true;
        var hx, hTxt, hTone = 'mustard';
        if (lt < 9.5) {
          var sub = (lt - 3.8) / 5.7;
          if (sub < 0.33) { hx = T.track(sub, 0, 0.33, -3.8, 3.8); hTxt = 'TCP: SYN ->'; }
          else if (sub < 0.66) { hx = T.track(sub, 0.33, 0.66, 3.8, -3.8); hTxt = 'TCP: <- SYN-ACK'; hTone = 'blue'; }
          else { hx = T.track(sub, 0.66, 1.0, -3.8, 3.8); hTxt = 'TCP: ACK ->'; hTone = 'sage'; }
        } else {
          hx = T.track(lt, 9.5, 13.4, 3.8, -3.8);
          hTxt = 'TLS: Kunci HTTPS';
          hTone = 'teal';
        }
        this.hsBall.position.set(hx, 1.72 + Math.sin(t * 7) * 0.14, 0.45);
        eng.putLabel({ world: [hx, 2.38, 0.45], text: hTxt, mono: true, tone: hTone });
      } else {
        this.hsBall.visible = false;
      }

      /* Animasi 2 setengah kunci menyatu di puncak gerbang HTTPS */
      var keyMerge = T.phase(lt, 9.5, 12.8);
      this.gate.keyL.position.x = -0.65 + keyMerge * 0.45;
      this.gate.keyR.position.x = 0.65 - keyMerge * 0.45;
      var gateActive = lt >= 12.5;
      this.gate.curtain.material.opacity = gateActive ? (0.3 + Math.sin(t * 4) * 0.08) : 0.06;

      /* Jalur paralel: HTTP paket terbuka + Dina HTTPS berjalan lewat gerbang */
      var dx = T.track(lt, 13.8, 26.8, -4.3, 4.3, E.easeInOutCubic);
      var walking = lt >= 13.8 && lt <= 26.8;
      this.httpPacket.position.x = dx;
      this.httpPacket.position.y = 0.68 + Math.sin(t * 5) * 0.08;
      this.dina.root.position.x = dx;
      var encrypted = dx > 0.8;
      this.httpsShield.visible = encrypted;
      this.dina.props.parcel.visible = !encrypted;
      C.animateIdle(this.dina, t, { mood: 'happy', speaking: hasActiveSub(t) });
      if (walking) C.poseWalk(this.dina, t, 8.0, true);
      else C.poseStand(this.dina, t, false);

      if (lt >= 14.0) {
        eng.putLabel({
          world: [dx, 2.85, 0.85],
          text: encrypted ? 'HTTPS: #x9!k@7' : 'GET /halaman',
          mono: true,
          tone: encrypted ? 'sage' : 'terracotta'
        });
      }

      /* Layar teropong hacker: melihat teks HTTP lalu terkunci oleh HTTPS */
      var spyEnc = lt >= 19.5;
      var randIdx = Math.floor(t * 4) % 3;
      var scrams = ['Acak: #x9!k@7', 'Acak: @8$mP!', 'Acak: z!4*Q2'];
      redrawIf(this.spyScr.panel, (spyEnc ? 1 : 0) + '_' + (spyEnc ? randIdx : 0), {
        enc: spyEnc,
        txt: spyEnc ? scrams[randIdx] : 'TERBACA: pass: 123'
      });
      C.animateIdle(this.hacker, t, { mood: spyEnc ? 'confused' : 'happy', speaking: false });
      C.poseStand(this.hacker, t, spyEnc);
    }
  };

  /* ==================== ADEGAN 5: WEB SERVER & DATABASE (120–150) ==================== */
  S3D[4] = {
    shots: [
      { t: 0,  pos: [0.0, 4.6, 13.0],  look: [0.1, 1.55, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 5,  pos: [0.6, 4.1, 10.6],  look: [0.3, 1.5, -0.2],  fov: 28, ease: 'easeInOutCubic' },
      { t: 10, pos: [-0.8, 3.8, 10.2], look: [-1.0, 1.5, -0.3], fov: 28, ease: 'easeInOutCubic' },
      { t: 16, pos: [-1.6, 3.8, 10.2], look: [-1.8, 1.5, -0.3], fov: 28, ease: 'easeInOutCubic' },
      { t: 21, pos: [0.8, 3.8, 9.8],   look: [0.8, 1.45, 0.0],  fov: 28, ease: 'easeInOutCubic' },
      { t: 26, pos: [0.8, 4.2, 12.6],  look: [0.6, 1.5, 0.0],   fov: 29, ease: 'easeInOutCubic' },
      { t: 30, pos: [1.1, 4.1, 12.8],  look: [0.7, 1.5, 0.0],   fov: 29, ease: 'easeInOutCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(26, 13, 4.5);

      /* Dapur lengkap Chef Agus + Rak Server + Database Silinder + Pipa Query + Conveyor */
      var kitchen = P.makeKitchen();
      kitchen.group.position.set(0.65, 0, -0.2);

      var rack = P.makeServerRack();
      rack.group.scale.setScalar(0.85);
      rack.group.position.set(-0.9, 0, -2.5);

      var db = P.makeDatabase(PAL.dustyBlue);
      db.group.position.set(-2.85, 0, -0.45);

      /* Pipa penghubung Server <-> Database dengan flensa sambungan */
      var dbPipeGrp = new THREE.Group();
      var dbPipe = P.cylMesh(0.08, 0.08, 2.8, 10, PAL.teal);
      dbPipe.rotation.z = Math.PI * 0.42;
      dbPipe.rotation.y = -0.68;
      var flL = P.cylMesh(0.14, 0.14, 0.12, 12, PAL.mustard);
      flL.position.set(-1.0, -0.35, 0.85);
      flL.rotation.copy(dbPipe.rotation);
      var flR = flL.clone();
      flR.position.set(1.0, 0.35, -0.85);
      dbPipeGrp.add(dbPipe, flL, flR);
      dbPipeGrp.position.set(-1.95, 1.15, -1.45);

      var conveyor = P.makeConveyor(3.3, 0.85);
      conveyor.group.position.set(3.5, 0, 0.35);

      var agus = C.createAgus();
      agus.root.scale.setScalar(1.08);
      agus.root.position.set(0.7, 0, -1.35);

      var dina = C.createDina();
      dina.root.position.set(4.7, 0, 1.05);
      dina.root.rotation.y = -Math.PI / 2;

      /* Bola Query SQL biru & Data Dinamis hijau bergerak sepanjang jalur pipa */
      var queryOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), P.mat(PAL.dustyBlue, { emissive: PAL.dustyBlue, emissiveIntensity: 0.35 }));
      queryOrb.visible = false;
      var dataOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), P.mat(PAL.sage, { emissive: PAL.sage, emissiveIntensity: 0.35 }));
      dataOrb.visible = false;

      var responseBox = P.makePacket('normal', '200 HTML');
      responseBox.scale.setScalar(0.85);
      responseBox.visible = false;

      g.add(dust.mesh, kitchen.group, rack.group, db.group, dbPipeGrp, conveyor.group, agus.root, dina.root, queryOrb, dataOrb, responseBox);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.kitchen = kitchen;
      this.rack = rack;
      this.db = db;
      this.conveyor = conveyor;
      this.agus = agus;
      this.dina = dina;
      this.queryOrb = queryOrb;
      this.dataOrb = dataOrb;
      this.responseBox = responseBox;
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);
      this.rack.update(t);
      this.kitchen.update(t);
      this.conveyor.update(t, 0.9);

      /* Tiket pesanan keluar bergetar ringan */
      this.kitchen.ticket.position.y = 1.48 + Math.min(0.22, lt * 0.08);

      /* Dina datang mengantar pesanan (0..4.5s) lalu pulang membawa response (24..30s) */
      var dx = T.keyframes(lt, [
        { t: 0, v: 4.7 },
        { t: 4.5, v: 3.1, ease: 'easeOutCubic' },
        { t: 24.2, v: 3.1 },
        { t: 29.8, v: 4.9, ease: 'easeInCubic' }
      ]);
      var walkingDina = (lt < 4.5) || (lt >= 24.2);
      this.dina.root.position.x = dx;
      this.dina.root.rotation.y = lt >= 24.2 ? Math.PI / 2 : -Math.PI / 2;
      this.dina.props.parcel.visible = lt < 5.0 || lt >= 24.0;
      C.animateIdle(this.dina, t, { mood: 'happy', speaking: hasActiveSub(t) });
      if (walkingDina) C.poseWalk(this.dina, t, 7.5, true);
      else C.poseStand(this.dina, t, false);

      /* Chef Agus mengambil file statis, berjalan ke DB, lalu memasak di panci */
      var ax = T.keyframes(lt, [
        { t: 0,    v: 0.7 },
        { t: 8.5,  v: -1.4, ease: 'easeInOutCubic' },
        { t: 13.5, v: -2.0, ease: 'easeInOutCubic' },
        { t: 18.5, v: -0.2, ease: 'easeInOutCubic' },
        { t: 24.0, v: 0.65, ease: 'easeInOutCubic' }
      ]);
      var chefWalk = (lt > 8.6 && lt < 13.4) || (lt > 18.5 && lt < 20.5);
      this.agus.root.position.x = ax;
      this.agus.root.rotation.y = lt > 12 && lt < 18 ? -0.45 : 0.12;
      C.animateIdle(this.agus, t, { mood: 'happy', speaking: hasActiveSub(t) });
      if (chefWalk) C.poseWalk(this.agus, t, 6.0, false);
      else C.poseStand(this.agus, t, false);

      if (lt >= 19.0 && lt <= 23.8) {
        this.agus.armL.shoulder.rotation.set(-0.95 + Math.sin(t * 9) * 0.28, 0, -0.2);
        this.agus.armR.shoulder.rotation.set(-0.95 - Math.sin(t * 9) * 0.28, 0, 0.2);
      }

      /* Toples Statis (index.html, style.css, app.js) melompat ke baki (9..14s) */
      for (var j = 0; j < this.kitchen.jars.length; j++) {
        var jar = this.kitchen.jars[j];
        var jProg = T.track(lt, 9.2 + j * 1.1, 11.4 + j * 1.1, 0, 1, E.easeOutBack);
        var hp = jar.userData.homePos;
        jar.position.set(T.lerp(hp.x, -0.1 + j * 0.3, jProg), T.lerp(hp.y, 1.32, jProg) + Math.sin(jProg * Math.PI) * 0.55, T.lerp(hp.z, 0.2, jProg));
        jar.visible = lt < 19.8;
      }
      if (lt >= 9.0 && lt < 14.2) {
        eng.putLabel({ world: [0.0, 2.95, -0.9], text: 'File Statis: HTML/CSS/JS', mono: true, tone: 'mustard' });
      }

      /* Query ke Database Silinder -> Cakram DB berdenyut -> Data Dinamis kembali (14..19.5s) */
      var qOut = T.phase(lt, 14.2, 16.5);
      var dBack = T.phase(lt, 16.6, 19.2);
      this.queryOrb.visible = qOut > 0 && qOut < 1;
      if (this.queryOrb.visible) {
        this.queryOrb.position.set(T.lerp(-1.1, -2.75, qOut), 1.35 + Math.sin(qOut * Math.PI) * 0.35, -1.25);
      }
      this.dataOrb.visible = dBack > 0 && dBack < 1;
      if (this.dataOrb.visible) {
        this.dataOrb.position.set(T.lerp(-2.75, -0.2, dBack), 1.55 + Math.sin(dBack * Math.PI) * 0.5, -0.35);
      }
      for (var d = 0; d < this.db.discs.length; d++) {
        var pulse = (lt >= 15.5 && lt <= 17.8) ? 1 + Math.sin(t * 10 + d) * 0.06 : 1;
        this.db.discs[d].scale.set(pulse, 1, pulse);
      }
      if (lt >= 14.0 && lt < 19.8) {
        eng.putLabel({ world: [-2.85, 3.25, -0.45], text: 'Database (Query SQL)', analogy: true, tone: 'blue' });
      }

      /* Paket Response matang di konveyor menuju Dina (19.8..24.5s) */
      this.responseBox.visible = lt >= 19.8 && lt < 24.4;
      if (this.responseBox.visible) {
        var rP = T.phase(lt, 19.8, 24.0);
        this.responseBox.position.set(T.lerp(1.3, 3.2, rP), 0.92, 0.35);
        eng.putLabel({ world: [2.2, 1.95, 0.35], text: 'HTTP Response', mono: true, tone: 'teal' });
      }
      if (lt >= 4.5 && lt < 9.0) {
        eng.putLabel({ world: [0.7, 2.55, -1.2], text: 'Chef Agus (Web Server)', analogy: true, tone: 'teal' });
      }
    }
  };

  /* ==================== ADEGAN 6: KODE STATUS HTTP (150–180) ==================== */
  S3D[5] = {
    shots: [
      { t: 0,  pos: [0.0, 3.8, 13.4],  look: [0.0, 1.5, 0.0], fov: 29, ease: 'easeInOutCubic' },
      { t: 5,  pos: [-3.6, 2.65, 9.2], look: [-3.8, 1.55, 0.1], fov: 28, ease: 'easeInOutCubic' },
      { t: 10, pos: [-1.3, 2.65, 9.2], look: [-1.3, 1.55, 0.1], fov: 28, ease: 'easeInOutCubic' },
      { t: 15, pos: [1.3, 2.65, 9.2],  look: [1.3, 1.55, 0.1],  fov: 28, ease: 'easeInOutCubic' },
      { t: 20, pos: [3.8, 2.65, 9.2],  look: [3.8, 1.55, 0.1],  fov: 28, ease: 'easeInOutCubic' },
      { t: 25, pos: [0.0, 4.0, 13.8],  look: [0.0, 1.55, 0.0],  fov: 30, ease: 'easeInOutCubic' },
      { t: 30, pos: [0.4, 4.1, 13.6],  look: [0.0, 1.55, 0.0],  fov: 30, ease: 'easeInOutCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(26, 13, 4.5);

      /* 4 Loket Pos Terbuka di belakang (z=-0.65) agar Chef Agus terlihat utuh di depan (z=0.72) */
      var defs = [
        { code: '200 OK', sub: '2xx · Berhasil', col: PAL.sage, x: -4.05, txCol: PAL.ink },
        { code: '301 Pindah', sub: '3xx · Redirect', col: PAL.mustard, x: -1.35, txCol: PAL.ink },
        { code: '404 Kosong', sub: '4xx · Salah Klien', col: PAL.terracotta, x: 1.35, txCol: PAL.cream },
        { code: '500 Server', sub: '5xx · Error Server', col: PAL.shadowTint, x: 4.05, txCol: PAL.cream }
      ];

      var booths = [], stamps = [];
      defs.forEach(function (d, idx) {
        var b = new THREE.Group();
        b.position.set(d.x, 0, -0.65);
        var desk = P.boxMesh(2.25, 0.68, 1.05, PAL.cream); desk.position.y = 0.34;
        var trim = P.boxMesh(2.35, 0.10, 1.12, idx === 3 ? PAL.terracotta : d.col); trim.position.y = 0.71;
        var pL = P.boxMesh(0.16, 2.15, 0.16, PAL.woodDark); pL.position.set(-1.02, 1.80, -0.35);
        var pR = pL.clone(); pR.position.x = 1.02;

        var signScr = P.makeScreen(2.15, 0.65, function (ctx, w, h) {
          ctx.fillStyle = d.col; ctx.fillRect(0, 0, w, h);
          if (idx === 3) {
            ctx.fillStyle = PAL.terracotta;
            for (var s = 0; s < w; s += 90) ctx.fillRect(s, h - 42, 46, 42);
          }
          ctx.fillStyle = d.txCol;
          ctx.font = 'bold 148px "JetBrains Mono", monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(d.code, w / 2, h / 2 - 14);
        }, { resW: 1024, frameColor: idx === 3 ? PAL.terracotta : PAL.ink });
        signScr.group.position.set(0, 2.95, -0.25);

        /* Slip kertas di atas meja konter sebagai landasan stempel */
        var slip = P.boxMesh(0.85, 0.03, 0.56, PAL.paper);
        slip.position.set(0.62, 0.77, 0.22);

        b.add(desk, trim, pL, pR, signScr.group, slip);
        P.shadows(b);
        g.add(b);
        booths.push(b);

        var st = P.makeStamp(d.code.split(' ')[0], idx === 3 ? PAL.terracotta : d.col);
        st.stamp.position.set(d.x + 0.62, 1.15, -0.43);
        st.mark.position.set(d.x + 0.62, 0.79, -0.43);
        st.mark.rotation.x = -Math.PI / 2;
        st.mark.visible = false;
        g.add(st.stamp, st.mark);
        stamps.push(st);
      });

      /* Vignette Loket 1 (200): Paket Web Siap di meja + Mini Dina */
      var readyWeb = P.makePacket('normal', 'HTML 200');
      readyWeb.scale.setScalar(0.75);
      readyWeb.position.set(-4.35, 0.92, -0.45);
      var miniDina = C.createDina();
      miniDina.root.scale.setScalar(0.78);
      miniDina.root.position.set(-4.55, 0, 1.25);
      miniDina.root.rotation.y = 0.25;

      /* Vignette Loket 2 (301): Panah 3D nyata + Paket Redirect */
      var arrow = P.makeRedirectArrow(PAL.mustard);
      arrow.position.set(-1.55, 1.45, -0.45);
      var moveBox = P.makePacket('normal', 'URL baru');
      moveBox.scale.setScalar(0.65);
      moveBox.position.set(-1.85, 0.94, -0.45);

      /* Vignette Loket 3 (404): Layar typo "/halman" */
      var typoScr = P.makeScreen(1.22, 0.65, function (ctx, w, h) {
        ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = PAL.terracotta; ctx.lineWidth = 18; ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = PAL.terracotta; ctx.font = 'bold 124px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('/halman ?', w / 2, h / 2);
      }, { resW: 1024 });
      typoScr.group.position.set(1.05, 1.22, -0.55);

      /* Vignette Loket 4 (500): Server kecil miring + lampu peringatan terakota + kepulan asap */
      var errRack = P.makeServerRack();
      errRack.group.scale.setScalar(0.48);
      errRack.group.position.set(3.82, 0.76, -0.75);
      var beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.22, 12), P.mat(PAL.terracotta, { emissive: PAL.terracotta, emissiveIntensity: 0.6 }));
      beacon.position.set(3.82, 2.42, -0.75);
      var smokes = [];
      for (var sm = 0; sm < 4; sm++) {
        var sk = new THREE.Mesh(new THREE.SphereGeometry(0.12 + sm * 0.03, 10, 8), P.mat(PAL.paper, { op: 0.78, noTex: true }));
        sk.position.set(3.82, 2.55, -0.75);
        g.add(sk);
        smokes.push(sk);
      }

      /* Chef Agus berdiri jelas di depan loket (z=0.72) tanpa tertutup papan/pilar */
      var agus = C.createAgus();
      agus.root.scale.setScalar(1.02);
      agus.root.position.set(-3.3, 0, 0.72);

      g.add(dust.mesh, readyWeb, miniDina.root, arrow, moveBox, typoScr.group, errRack.group, beacon, agus.root);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.agus = agus;
      this.miniDina = miniDina;
      this.readyWeb = readyWeb;
      this.arrow = arrow;
      this.moveBox = moveBox;
      this.errRack = errRack;
      this.beacon = beacon;
      this.smokes = smokes;
      this.stamps = stamps;
      this.defs = defs;
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);
      this.errRack.update(t);

      /* Chef Agus berjalan antar loket di depan konter sehingga gerakan & ekspresi terlihat 100% */
      var ax = T.keyframes(lt, [
        { t: 0,    v: -3.45 },
        { t: 5.5,  v: -3.45 },
        { t: 10.5, v: -1.15, ease: 'easeInOutCubic' },
        { t: 15.5, v: 1.45,  ease: 'easeInOutCubic' },
        { t: 20.5, v: 3.65,  ease: 'easeInOutCubic' },
        { t: 26.0, v: 0.0,   ease: 'easeInOutCubic' }
      ]);
      var walking = (lt > 6.5 && lt < 10.3) || (lt > 11.2 && lt < 15.3) || (lt > 16.2 && lt < 20.3) || (lt > 21.5 && lt < 25.8);
      this.agus.root.position.x = ax;
      this.agus.root.rotation.y = lt > 24.5 ? 0 : -0.18;
      var mood = lt < 10 ? 'proud' : (lt < 15 ? 'neutral' : (lt < 20 ? 'confused' : 'panic'));
      C.animateIdle(this.agus, t, { mood: mood, speaking: hasActiveSub(t) });
      if (walking) C.poseWalk(this.agus, t, 6.5, false);
      else C.poseStand(this.agus, t, lt < 9 || lt > 25);
      if (mood === 'panic' && !walking) {
        /* Klem sudut bahu ke maks -1.45 rad agar mesh tangan tidak melebihi y=2.25 batas rig G5 */
        this.agus.armL.shoulder.rotation.set(-1.45, 0, -0.3 + Math.sin(t * 14) * 0.2);
        this.agus.armR.shoulder.rotation.set(-1.45, 0, 0.3 - Math.sin(t * 14) * 0.2);
      }

      /* Vignette animasi tiap loket */
      this.readyWeb.position.y = 0.92 + Math.sin(t * 3) * 0.06;
      C.animateIdle(this.miniDina, t, { mood: 'happy', speaking: false });
      C.poseWalk(this.miniDina, t, lt >= 6 && lt < 9.5 ? 7.5 : 0, true);
      this.miniDina.root.position.x = lt >= 7.0 ? T.track(lt, 7.0, 9.8, -4.55, -3.95) : -4.55;

      this.arrow.position.x = -1.55 + Math.sin(t * 3.5) * 0.14;
      this.moveBox.position.x = -1.95 + ((t * 0.45) % 1) * 0.72;

      var errActive = lt >= 19.5;
      this.beacon.visible = errActive;
      this.beacon.scale.setScalar(0.9 + Math.abs(Math.sin(t * 12)) * 0.35);
      this.errRack.group.rotation.z = errActive && lt < 25 ? Math.sin(t * 18) * 0.06 : 0;
      for (var sm = 0; sm < this.smokes.length; sm++) {
        this.smokes[sm].visible = errActive;
        if (errActive) {
          var cyc = ((t * 0.8 + sm * 0.25) % 1);
          this.smokes[sm].position.y = 2.48 + cyc * 0.95;
          this.smokes[sm].position.x = 3.82 + Math.sin(t * 3 + sm) * 0.15;
          this.smokes[sm].scale.setScalar(0.6 + Math.sin(cyc * Math.PI) * 0.7);
        }
      }

      /* Stempel menumbuk kertas di konter saat masing-masing loket disorot (tanpa mengambang aneh) */
      for (var i = 0; i < 4; i++) {
        var hitT = 5.5 + i * 5.0;
        var st = this.stamps[i];
        var dropP = T.phase(lt, hitT, hitT + 0.65);
        var liftP = T.phase(lt, hitT + 0.75, hitT + 1.3);
        var sy = dropP === 0 ? 1.18 : (dropP < 1 ? T.track(dropP, 0, 1, 1.35, 0.78, E.easeOutBounce) : T.track(liftP, 0, 1, 0.78, 1.18));
        st.stamp.position.y = sy;
        var sq = (dropP > 0.82 && liftP < 0.2) ? 1.25 : 1.0;
        st.stamp.scale.set(sq, 2 - sq, sq);
        st.mark.visible = lt >= hitT + 0.55;

        if (lt >= 24.5 || Math.abs(lt - (hitT + 1.5)) < 3.0) {
          eng.putLabel({
            world: [this.defs[i].x, 2.38, -0.55],
            text: this.defs[i].sub,
            mono: true,
            tone: i === 0 ? 'sage' : (i === 1 ? 'mustard' : (i === 2 ? 'terracotta' : 'ink'))
          });
        }
      }
      if (lt >= 15.2 && lt < 20.5) {
        eng.putLabel({ world: [1.05, 1.85, -0.45], text: 'Typo: /halman', mono: true, tone: 'terracotta' });
      }
    }
  };

  /* ==================== ADEGAN 7: HTML & CSS (180–210) ==================== */
  S3D[6] = {
    shots: [
      { t: 0,  pos: [0.0, 3.3, 12.6], look: [0.0, 1.75, 0.0], fov: 28, ease: 'easeInOutCubic' },
      { t: 6,  pos: [-0.8, 2.85, 10.6], look: [-0.5, 1.8, 0.0], fov: 28, ease: 'easeInOutCubic' },
      { t: 13, pos: [0.8, 2.75, 10.4], look: [0.9, 1.65, 0.2], fov: 28, ease: 'easeInOutCubic' },
      { t: 22, pos: [0.0, 2.95, 12.6], look: [0.1, 1.85, 0.0], fov: 29, ease: 'easeInOutCubic' },
      { t: 27, pos: [0.8, 2.7, 9.6],   look: [1.1, 1.95, 0.1], fov: 28, ease: 'easeInOutCubic' },
      { t: 30, pos: [1.5, 2.15, 3.8],  look: [1.6, 2.1, 0.1],  fov: 26, ease: 'easeInCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(24, 12, 4.5);

      var htmlLines = [
        '<div>Rumah Web</div>',
        '<h1>Selamat Datang!</h1>',
        '<p>Konten Jendela</p>',
        '<img src="alam.jpg">'
      ];
      var cssLines = [
        'background: #1F6F6B;',
        'roof: #D2603A; padding: 20px;'
      ];
      var totalHtmlChars = htmlLines.join('').length;
      var totalCssChars = cssLines.join('').length;

      /* Panel Editor Kode Kiri (CanvasTexture >=1024px, panel terpisah HTML & CSS + swatch warna) */
      var codeBoard = P.makeBrowserWindow(4.2, 3.0, function (ctx, w, h, st, barH) {
        ctx.fillStyle = '#26353B'; ctx.fillRect(0, barH, w, h * 0.48);
        ctx.fillStyle = '#2B3A40'; ctx.fillRect(0, barH + h * 0.48, w, h - barH - h * 0.48);
        ctx.fillStyle = '#33464D'; ctx.fillRect(0, barH, 92, h - barH);
        ctx.fillStyle = PAL.teal; ctx.fillRect(0, h - 54, w, 54);
        ctx.fillStyle = PAL.cream; ctx.font = 'bold 34px "JetBrains Mono", monospace';
        ctx.fillText('index.html & style.css', 160, 56);
        ctx.fillText('HTML5 + CSS3 · Preview Aktif', 48, h - 16);
        for (var ln = 1; ln <= 7; ln++) {
          ctx.fillStyle = PAL.sage; ctx.font = 'bold 34px "JetBrains Mono", monospace';
          ctx.fillText(String(ln), 34, barH + 92 + (ln - 1) * 74);
          ctx.fillStyle = '#3B4E54'; ctx.fillRect(108, barH + 106 + (ln - 1) * 74, w - 140, 4);
        }
        [PAL.teal, PAL.terracotta, PAL.mustard, PAL.sage].forEach(function (sw, idx) {
          ctx.fillStyle = sw;
          ctx.fillRect(w - 300 + idx * 62, barH + h * 0.52, 48, 48);
        });

        ctx.fillStyle = PAL.mustard; ctx.font = 'bold 42px "JetBrains Mono", monospace';
        var rem = st.hChars || 0;
        for (var i = 0; i < htmlLines.length; i++) {
          var take = Math.max(0, Math.min(htmlLines[i].length, rem));
          if (take > 0) ctx.fillText(htmlLines[i].substr(0, take), 120, barH + 92 + i * 74);
          rem -= htmlLines[i].length;
        }

        ctx.fillStyle = PAL.sage; ctx.font = 'bold 42px "JetBrains Mono", monospace';
        var cRem = st.cChars || 0;
        for (var j = 0; j < cssLines.length; j++) {
          var cTake = Math.max(0, Math.min(cssLines[j].length, cRem));
          if (cTake > 0) ctx.fillText(cssLines[j].substr(0, cTake), 120, barH + 410 + j * 74);
          cRem -= cssLines[j].length;
        }
      }, { stand: true, resW: 1280, headerColor: PAL.teal });
      codeBoard.group.position.set(-2.15, 2.32, -0.45);

      /* Paket berkas kode datang ke editor pada lt=0..4.5 */
      var codeBundle = P.makePacket('normal', 'HTML+CSS');
      codeBundle.scale.setScalar(0.95);
      codeBundle.visible = false;

      /* Rumah Modular yang dirakit balok demi balok sesuai tag HTML lalu dicat Raka! */
      var house = P.makeHouseFromBeams();
      house.group.position.set(1.55, 0, 0.35);

      /* Halaman browser jadi yang menggantikan rumah saat flip di lt=24..28 */
      var finalPage = P.makeBrowserWindow(3.8, 2.75, function (ctx, w, h, st, barH) {
        ctx.fillStyle = PAL.teal;
        ctx.fillRect(64, barH + 44, w - 128, 175);
        ctx.fillStyle = PAL.cream;
        ctx.font = 'bold 64px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Selamat Datang!', 110, barH + 154);

        ctx.fillStyle = PAL.mustard; ctx.fillRect(64, barH + 255, 520, 390);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 44px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Konten & Gaya CSS', 100, barH + 340);
        ctx.fillStyle = PAL.cream; ctx.fillRect(100, barH + 380, 440, 40);
        ctx.fillRect(100, barH + 440, 360, 40);

        ctx.fillStyle = PAL.sage; ctx.fillRect(620, barH + 255, w - 684, 390);
        ctx.fillStyle = PAL.dustyBlue; ctx.fillRect(660, barH + 295, w - 764, 240);
        ctx.fillStyle = PAL.terracotta; ctx.fillRect(64, h - 105, w - 128, 70);
      }, { stand: false, resW: 1280 });
      finalPage.group.position.set(1.55, 2.1, 0.35);
      finalPage.group.visible = false;

      var bucket = P.makePaintBucket(PAL.teal);
      bucket.position.set(3.4, 0, 1.25);

      var raka = C.createRaka();
      raka.root.position.set(3.35, 0, 1.05);
      raka.root.rotation.y = -0.65;

      var roller = P.makePaintRoller(PAL.teal);
      roller.group.position.set(2.75, 1.15, 1.15);

      g.add(dust.mesh, codeBoard.group, codeBundle, house.group, finalPage.group, bucket, raka.root, roller.group);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.codeBoard = codeBoard;
      this.codeBundle = codeBundle;
      this.totalHtmlChars = totalHtmlChars;
      this.totalCssChars = totalCssChars;
      this.house = house;
      this.finalPage = finalPage;
      this.raka = raka;
      this.roller = roller;
      this._wallCol = new THREE.Color(PAL.paper);
      this._tealCol = new THREE.Color(PAL.teal);
      this._woodCol = new THREE.Color(PAL.wood);
      this._terraCol = new THREE.Color(PAL.terracotta);
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);

      /* Berkas HTML+CSS datang terbang ke editor pada 2.5 detik awal */
      if (lt < 2.8) {
        this.codeBundle.visible = true;
        var bp = T.track(lt, 0.2, 2.5, [3.2, 1.6, 0.6], [-1.8, 2.2, 0.1], E.easeInOutCubic);
        this.codeBundle.position.set(bp[0], bp[1] + Math.sin(T.phase(lt, 0.2, 2.5) * Math.PI) * 0.75, bp[2]);
        this.codeBundle.rotation.y = t * 2.5;
      } else {
        this.codeBundle.visible = false;
      }

      /* Ketik HTML huruf demi huruf sampai tuntas (lt = 1.6..13.8), lalu CSS tuntas (lt = 14.2..21.5) */
      var hChars = Math.floor(T.phase(lt, 1.6, 13.8) * this.totalHtmlChars + 0.001);
      var cChars = Math.floor(T.phase(lt, 14.2, 21.5) * this.totalCssChars + 0.001);
      redrawIf(this.codeBoard.panel, hChars + '_' + cChars, { hChars: hChars, cChars: cChars });

      /* Rakit rumah tepat saat tiap tag diketik! */
      var pFound = T.track(lt, 1.5, 3.4, 0.001, 1, E.easeOutBack);
      var pWalls = T.track(lt, 3.6, 6.2, 0.001, 1, E.easeOutBack);
      var pH1    = T.track(lt, 6.6, 9.0, 0.001, 1, E.easeOutBack);
      var pWin   = T.track(lt, 9.4, 11.4, 0.001, 1, E.easeOutBack);
      var pImg   = T.track(lt, 11.8, 14.0, 0.001, 1, E.easeOutBack);
      var parts = this.house.parts;
      parts.foundation.scale.setScalar(pFound);
      parts.walls.scale.setScalar(pWalls);
      parts.h1.scale.setScalar(pH1);
      parts.p.scale.setScalar(pWin);
      parts.img.scale.setScalar(pImg);
      parts.roof.scale.setScalar(pImg);

      /* Raka mendekat ke sisi kanan-depan rumah agar tangan kiri menggenggam rol cat presisi tanpa menutupi papan H1 */
      var paintP = T.phase(lt, 15.0, 22.0);
      this.house.wallMat.color.lerpColors(this._wallCol, this._tealCol, paintP);
      this.house.roofMat.color.lerpColors(this._woodCol, this._terraCol, paintP);
      redrawIf(this.house.h1Panel, paintP > 0.35 ? 'css' : 'html', { css: paintP > 0.35 });

      var painting = lt >= 14.8 && lt <= 22.8;
      var rakaX = painting ? (2.95 + Math.sin(lt * 2.4) * 0.25) : 3.35;
      this.raka.root.position.x = rakaX;
      C.animateIdle(this.raka, t, { mood: paintP > 0.5 ? 'happy' : 'neutral', speaking: hasActiveSub(t) });
      C.poseStand(this.raka, t, lt >= 24.5);

      if (painting) {
        var rx = rakaX - 0.52 + Math.sin(lt * 5.2) * 0.14;
        var ry = 1.12 + Math.cos(lt * 3.8) * 0.22;
        this.roller.group.position.set(rx, ry, 1.16);
        this.roller.group.rotation.z = Math.sin(lt * 5.2) * 0.15;
        C.solveArmIK(this.raka, 'left', new THREE.Vector3(rx, ry - 0.42, 1.16));
      } else {
        var idleSwing = lt >= 24.5 ? Math.sin(t * 4.5) * 0.12 : 0;
        this.roller.group.position.set(rakaX - 0.55 + idleSwing, 1.12, 1.15);
        this.roller.group.rotation.z = idleSwing * 1.2;
        C.solveArmIK(this.raka, 'left', new THREE.Vector3(rakaX - 0.55 + idleSwing, 0.72, 1.15));
      }

      /* Flip rumah menjadi halaman browser tegak + gerak melayang lembut (lt = 23.5..30) */
      var flipP = T.phase(lt, 23.5, 25.8);
      if (flipP < 0.5) {
        this.house.group.visible = true;
        this.finalPage.group.visible = false;
        this.house.group.rotation.y = E.easeInCubic(flipP * 2) * (Math.PI * 0.5);
      } else {
        this.house.group.visible = false;
        this.finalPage.group.visible = true;
        this.finalPage.group.rotation.y = (1 - E.easeOutBack((flipP - 0.5) * 2)) * (-Math.PI * 0.5) + Math.sin(t * 2.2) * 0.05;
        this.finalPage.group.position.y = 2.1 + Math.sin(t * 2.6) * 0.08;
      }

      if (lt >= 5.0 && lt < 10.0) {
        eng.putLabel({ world: [1.55, 2.7, 0.35], text: 'Kerangka Rumah = HTML', analogy: true, tone: 'mustard' });
      } else if (lt >= 15.5 && lt < 22.5) {
        eng.putLabel({ world: [1.55, 2.8, 0.35], text: 'Rol Cat = CSS', analogy: true, tone: 'teal' });
      }
    }
  };

  /* ==================== ADEGAN 8: JAVASCRIPT (210–240) ==================== */
  S3D[7] = {
    shots: [
      { t: 0,  pos: [0.0, 2.85, 12.8], look: [0.0, 1.95, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 9,  pos: [0.1, 2.9, 11.4],  look: [0.1, 2.05, -0.3], fov: 29, ease: 'easeInOutCubic' },
      { t: 15, pos: [-0.6, 2.6, 10.8], look: [-0.3, 1.85, -0.3], fov: 29, ease: 'easeInOutCubic' },
      { t: 21, pos: [1.0, 2.9, 11.8],  look: [0.6, 1.95, -0.2], fov: 29, ease: 'easeInOutCubic' },
      { t: 27, pos: [-0.4, 2.7, 11.4], look: [-0.6, 2.05, -0.4], fov: 29, ease: 'easeInOutCubic' },
      { t: 30, pos: [-0.8, 2.4, 4.2],  look: [-0.8, 2.25, -0.5], fov: 26, ease: 'easeInCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(24, 13, 4.5);

      var raka = C.createRaka();
      raka.root.position.set(-3.85, 0, 0.9);
      raka.root.rotation.y = 0.45;

      /* Jendela Browser tegak lurus kamera (1280px, font tajam, layout bersih) */
      var dash = P.makeBrowserWindow(5.3, 3.25, function (ctx, w, h, st, barH) {
        ctx.fillStyle = PAL.paper; ctx.fillRect(48, barH + 18, w - 96, 68);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 34px "JetBrains Mono", monospace';
        ctx.fillText('contohweb.com/interaktif', 76, barH + 64);

        /* Menu Produk di kanan navbar */
        ctx.fillStyle = st.hoverMenu ? PAL.mustard : PAL.cream;
        ctx.fillRect(w - 360, barH + 22, 280, 60);
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4; ctx.strokeRect(w - 360, barH + 22, 280, 60);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Produk v', w - 315, barH + 63);

        /* Dropdown di bawah Produk dengan sorotan baris bergantian */
        if (st.dropdown) {
          ctx.fillStyle = PAL.cream; ctx.fillRect(w - 380, barH + 90, 310, 175);
          ctx.fillStyle = PAL.mustard;
          ctx.fillRect(w - 368, barH + (st.dropPick === 1 ? 178 : 102), 286, 68);
          ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6; ctx.strokeRect(w - 380, barH + 90, 310, 175);
          ctx.fillStyle = PAL.ink;
          ctx.fillText('Kelas Web', w - 350, barH + 152);
          ctx.fillText('Grafika 3D', w - 350, barH + 224);
        }

        /* Konten DOM kiri + Penghitung Suka + Reload Dicoret */
        ctx.fillStyle = st.clicked ? PAL.teal : PAL.ink;
        ctx.font = 'bold 52px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(st.clicked ? 'DOM Berubah!' : 'Halaman Statis', 68, barH + 170);

        ctx.fillStyle = st.pressed ? PAL.terracotta : PAL.mustard;
        ctx.fillRect(68, barH + 215, 340, 105);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Klik Aku!', 140, barH + 282);

        /* Counter Suka & Tanpa Reload */
        ctx.fillStyle = PAL.terracotta; ctx.fillRect(68, barH + 360, 260, 88);
        ctx.fillStyle = PAL.cream; ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Suka: ' + (st.clicked ? '1' : '0'), 112, barH + 418);

        if (st.clicked) {
          ctx.fillStyle = PAL.sage; ctx.fillRect(360, barH + 360, 390, 88);
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('TANPA RELOAD', 415, barH + 418);
        }
        if (st.fetched) {
          ctx.fillStyle = PAL.dustyBlue; ctx.fillRect(68, h - 125, w - 136, 90);
          ctx.fillStyle = PAL.cream; ctx.font = 'bold 38px "JetBrains Mono", monospace';
          ctx.fillText('fetch() JSON: { produk: "Grafika 3D", 200 OK }', 100, h - 68);
        } else if (st.fetching) {
          ctx.fillStyle = PAL.floor; ctx.fillRect(68, h - 125, w - 136, 90);
          ctx.fillStyle = PAL.dustyBlue; ctx.fillRect(68, h - 125, Math.round((w - 136) * st.fetchFrac), 90);
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 38px "JetBrains Mono", monospace';
          ctx.fillText('fetch() mengambil data...', 100, h - 68);
        }
      }, { stand: true, resW: 1280 });
      dash.group.position.set(-0.9, 2.35, -0.45);

      /* Rantai Domino Mekanis di atas podium berbingkai agar jelas terlihat di atas subtitle */
      var domStage = new THREE.Group();
      var domPlinth = P.boxMesh(2.45, 0.32, 0.72, PAL.wood);
      domPlinth.position.set(-1.35, 0.16, 1.15);
      var domTrim = P.boxMesh(2.55, 0.08, 0.80, PAL.woodDark);
      domTrim.position.set(-1.35, 0.34, 1.15);
      domStage.add(domPlinth, domTrim);
      var dominoes = [];
      for (var d = 0; d < 4; d++) {
        var domGrp = new THREE.Group();
        var domSlab = P.boxMesh(0.14, 0.62, 0.36, d % 2 ? PAL.mustard : PAL.teal);
        domSlab.position.y = 0.31;
        var domDot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), P.mat(PAL.cream));
        domDot.position.set(0, 0.48, 0.19);
        var domDot2 = domDot.clone(); domDot2.position.y = 0.20;
        domGrp.add(domSlab, domDot, domDot2);
        domGrp.position.set(-2.15 + d * 0.52, 0.38, 1.15);
        P.shadows(domGrp);
        domStage.add(domGrp);
        dominoes.push(domGrp);
      }
      g.add(domStage);

      var domMiniTree = P.makeTree3D([
        { x: 0, y: 1.5, r: 0.24, col: PAL.teal },
        { x: -0.42, y: 0.9, p: 0, r: 0.18, col: PAL.dustyBlue },
        { x: 0.42, y: 0.9, p: 0, r: 0.18, col: PAL.mustard },
        { x: 0.42, y: 0.3, p: 2, r: 0.16, col: PAL.sage }
      ], PAL.teal);
      domMiniTree.group.position.set(2.45, 1.35, -0.2);

      var srv = P.makeServerRack();
      srv.group.scale.setScalar(0.75);
      srv.group.position.set(4.15, 0, -0.4);

      var fetchPlane = P.makePaperPlane(PAL.dustyBlue);
      fetchPlane.visible = false;

      var cursor3D = new THREE.Group();
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 4), P.mat(PAL.terracotta, { flat: true }));
      tip.rotation.z = 0.65;
      /* Geser mesh sehingga (0,0,0) pada cursor3D tepat berada di ujung runcing panah */
      tip.position.set(0.109, -0.143, 0);
      var stem = P.cylMesh(0.03, 0.03, 0.19, 8, PAL.ink);
      stem.position.set(0.229, -0.300, 0);
      stem.rotation.z = 0.65;
      cursor3D.add(tip, stem);

      var hearts = [];
      for (var h = 0; h < 3; h++) {
        var hrt = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), P.mat(PAL.terracotta));
        hrt.visible = false;
        g.add(hrt);
        hearts.push(hrt);
      }

      g.add(dust.mesh, raka.root, dash.group, domMiniTree.group, srv.group, fetchPlane, cursor3D);
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.raka = raka;
      this.dash = dash;
      this.dominoes = dominoes;
      this.domMiniTree = domMiniTree;
      this.srv = srv;
      this.fetchPlane = fetchPlane;
      this.cursor3D = cursor3D;
      this.hearts = hearts;
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);
      this.srv.update(t);

      C.animateIdle(this.raka, t, { mood: lt > 16 ? 'happy' : 'neutral', speaking: hasActiveSub(t) });
      C.poseStand(this.raka, t, lt >= 23.5);

      /* Jalur kursor disinkronkan persis dengan koordinat CanvasTexture tombol Produk v, item dropdown, dan Klik Aku! */
      var cPos = T.keyframes(lt, [
        { t: 0,    v: [0.60, 1.85, -0.20] },
        { t: 9.4,  v: [1.13, 3.35, -0.20], ease: 'easeInOutCubic' },
        { t: 10.3, v: [1.13, 3.35, -0.20] },
        { t: 10.9, v: [1.09, 3.01, -0.20], ease: 'easeInOutCubic' },
        { t: 12.1, v: [1.09, 3.01, -0.20] },
        { t: 12.6, v: [1.09, 2.70, -0.20], ease: 'easeInOutCubic' },
        { t: 13.9, v: [1.09, 2.70, -0.20] },
        { t: 15.5, v: [-2.08, 2.44, -0.20], ease: 'easeInOutCubic' },
        { t: 30.0, v: [-2.08, 2.44, -0.20] }
      ]);
      var pressZ = (lt >= 15.8 && lt <= 16.4) ? -0.10 : 0;
      var pressScale = (lt >= 15.8 && lt <= 16.4) ? 0.88 : 1.0;
      this.cursor3D.position.set(cPos[0], cPos[1], cPos[2] + pressZ);
      this.cursor3D.scale.setScalar(pressScale);

      var hoverMenu = lt >= 9.3 && lt <= 14.0;
      var dropdown = lt >= 10.0 && lt <= 14.0;
      var dropPick = dropdown && lt >= 12.35 ? 1 : 0;
      var pressed = lt >= 15.8 && lt <= 16.4;
      var clicked = lt >= 16.0;
      var fetching = lt >= 18.5 && lt < 22.8;
      var fetchFrac = fetching ? T.phase(lt, 18.5, 22.8) : 0;
      var fStep = Math.round(fetchFrac * 16);
      var fetched = lt >= 22.8;
      var key = [hoverMenu ? 1 : 0, dropdown ? 1 : 0, dropPick ? 1 : 0, pressed ? 1 : 0, clicked ? 1 : 0, fetching ? fStep : -1, fetched ? 1 : 0].join('_');
      redrawIf(this.dash.panel, key, { hoverMenu: hoverMenu, dropdown: dropdown, dropPick: dropPick, pressed: pressed, clicked: clicked, fetching: fetching, fetchFrac: fetchFrac, fetched: fetched });

      /* Rantai Domino roboh saat tombol diklik */
      for (var d = 0; d < this.dominoes.length; d++) {
        var fall = T.phase(lt, 15.9 + d * 0.25, 16.4 + d * 0.25);
        this.dominoes[d].rotation.z = -E.easeOutBounce(fall) * 1.15;
      }

      /* Hati suka meletup ke atas saat klik */
      for (var h = 0; h < this.hearts.length; h++) {
        var hp = T.phase(lt, 16.1 + h * 0.12, 18.2 + h * 0.12);
        this.hearts[h].visible = hp > 0 && hp < 1;
        if (this.hearts[h].visible) {
          this.hearts[h].position.set(-2.3 + (h - 1) * 0.45, 1.5 + hp * 1.4, 0.2);
          this.hearts[h].rotation.y = t * 5;
        }
      }

      /* Pohon DOM mini membesar & berputar lembut */
      this.domMiniTree.setGrowth(T.phase(lt, 4.0, 10.0));
      this.domMiniTree.group.rotation.y = Math.sin(t * 1.8) * 0.28;
      var activeNode = this.domMiniTree.nodes[3].mesh;
      activeNode.scale.setScalar(clicked ? 1.2 + Math.sin(t * 7) * 0.15 : 1.0);
      if (lt >= 14.5) {
        eng.putLabel({ world: [2.45, 3.2, -0.2], text: clicked ? 'DOM Update!' : 'Pohon DOM', mono: true, tone: clicked ? 'mustard' : undefined });
      }

      /* Pesawat Kertas Fetch -> Server Rack -> Kembali membawa JSON (18.5..23.5s) */
      if (lt >= 18.5 && lt <= 23.6) {
        this.fetchPlane.visible = true;
        var out = lt < 21.0;
        var fp = out
          ? T.track(lt, 18.5, 20.9, [0.8, 1.5, 0.1], [4.0, 2.2, -0.2], E.easeInOutCubic)
          : T.track(lt, 21.0, 23.4, [4.0, 2.2, -0.2], [0.8, 1.5, 0.1], E.easeInOutCubic);
        this.fetchPlane.position.set(fp[0], fp[1] + Math.sin(t * 4) * 0.18, fp[2]);
        this.fetchPlane.scale.setScalar(1.35);
        this.fetchPlane.rotation.y = out ? 0 : Math.PI;
        eng.putLabel({ world: [fp[0], fp[1] + 0.65, fp[2]], text: out ? 'fetch()' : 'JSON 200', mono: true, tone: 'blue' });
      } else {
        this.fetchPlane.visible = false;
      }
    }
  };

  /* ==================== ADEGAN 9: PROSES RENDERING (240–270) ==================== */
  S3D[8] = {
    shots: [
      { t: 0,  pos: [0.6, 3.9, 14.2], look: [0.5, 1.85, 0.0], fov: 30, ease: 'easeInOutCubic' },
      { t: 5,  pos: [-1.6, 3.0, 9.2],  look: [-1.5, 1.9, 0.0],  fov: 28, ease: 'easeInOutCubic' },
      { t: 10, pos: [0.9, 2.9, 8.8],  look: [0.9, 1.9, 0.0],  fov: 28, ease: 'easeInOutCubic' },
      { t: 16, pos: [3.0, 2.8, 8.4],   look: [2.8, 1.95, 0.0],  fov: 28, ease: 'easeInOutCubic' },
      { t: 21, pos: [5.2, 2.6, 6.8],   look: [5.2, 2.0, 0.1],   fov: 27, ease: 'easeInOutCubic' },
      { t: 25, pos: [1.0, 3.9, 14.4],  look: [1.1, 1.9, 0.0],   fov: 30, ease: 'easeInOutCubic' },
      { t: 30, pos: [1.4, 4.0, 14.2],  look: [1.1, 1.9, 0.0],   fov: 30, ease: 'easeInOutCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallH: 8.5 }));

      var dust = P.createAmbientDust(26, 13, 4.5);
      var conveyor = P.makeConveyor(12.4, 1.25);
      conveyor.group.position.set(1.1, 0, 0);

      var raka = C.createRaka();
      raka.root.position.set(-4.35, 0, 1.55);
      raka.root.rotation.y = 0.62;

      /* Stasiun 1 & 2: Pohon 3D DOM & CSSOM tumbuh cabang demi cabang */
      var domTree = P.makeTree3D([
        { x: 0, y: 1.4, r: 0.22 },
        { x: -0.42, y: 0.85, p: 0, r: 0.17 },
        { x: 0.42, y: 0.85, p: 0, r: 0.17 },
        { x: -0.62, y: 0.3, p: 1, r: 0.14 },
        { x: -0.18, y: 0.3, p: 1, r: 0.14 },
        { x: 0.42, y: 0.3, p: 2, r: 0.14 }
      ], PAL.dustyBlue);
      domTree.group.position.set(-3.1, 1.85, 0);

      var cssomTree = P.makeTree3D([
        { x: 0, y: 1.4, r: 0.22 },
        { x: -0.40, y: 0.85, p: 0, r: 0.17, col: PAL.terracotta },
        { x: 0.40, y: 0.85, p: 0, r: 0.17, col: PAL.teal },
        { x: 0.40, y: 0.3, p: 2, r: 0.14, col: PAL.sage }
      ], PAL.mustard);
      cssomTree.group.position.set(-1.5, 1.85, 0);

      /* Stasiun 3: Render Tree (gabungan DOM + CSSOM berwarna) */
      var renderTree = P.makeTree3D([
        { x: 0, y: 1.45, r: 0.24, col: PAL.teal },
        { x: -0.45, y: 0.88, p: 0, r: 0.18, col: PAL.dustyBlue },
        { x: 0.45, y: 0.88, p: 0, r: 0.18, col: PAL.mustard },
        { x: -0.60, y: 0.32, p: 1, r: 0.15, col: PAL.sage },
        { x: 0.45, y: 0.32, p: 2, r: 0.15, col: PAL.terracotta }
      ], PAL.teal);
      renderTree.group.position.set(0.15, 1.85, 0);

      /* Stasiun 4: Layout (Papan koordinat kotak + penggaris siku jelas, terpisah bersih dari Paint) */
      var ruler = P.makeRulerTape();
      ruler.group.position.set(1.85, 3.18, 0.12);
      var layoutScr = P.makeScreen(1.35, 1.85, function (ctx, w, h, st) {
        ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 10;
        var p = st.snap || 0;
        var hy = 80 + p * 10;
        ctx.strokeRect(80, hy, w - 160, 220);
        ctx.strokeRect(80, 340 + (1 - p) * 180, (w - 200) * 0.48, 480);
        ctx.strokeRect(w / 2 + 20, 340 - (1 - p) * 140, (w - 200) * 0.48, 480);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 54px "JetBrains Mono", monospace';
        ctx.fillText('x:40 y:20', 110, hy + 130);
      }, { resW: 1024 });
      layoutScr.group.position.set(1.85, 2.05, 0);

      /* Stasiun 5: Paint (Penyemprot cat + kanvas terisi warna, gap bersih 0.45 unit dari Layout) */
      var sprayer = P.makeSprayer();
      sprayer.group.position.set(4.45, 2.15, 0.72);
      var paintScr = P.makeScreen(1.35, 1.85, function (ctx, w, h, st) {
        ctx.fillStyle = PAL.cream; ctx.fillRect(0, 0, w, h);
        var f = st.fill || 0;
        ctx.fillStyle = f > 0.2 ? PAL.teal : PAL.floor; ctx.fillRect(80, 90, w - 160, 220);
        ctx.fillStyle = f > 0.55 ? PAL.mustard : PAL.floor; ctx.fillRect(80, 340, (w - 200) * 0.48, 480);
        ctx.fillStyle = f > 0.85 ? PAL.sage : PAL.floor; ctx.fillRect(w / 2 + 20, 340, (w - 200) * 0.48, 480);
      }, { resW: 1024 });
      paintScr.group.position.set(3.65, 2.05, 0);

      /* Stasiun 6: Rasterisasi Grid Piksel (12x10 InstancedMesh) + Scanline + Layer GPU Exploded */
      var cols = 12, rows = 10, cell = 0.14;
      var pixelGrid = P.createPixelGrid(cols, rows, cell);
      pixelGrid.position.set(5.65, 2.05, 0.15);

      var scanline = new THREE.Group();
      var scanBar = P.boxMesh(1.90, 0.07, 0.24, PAL.terracotta, { emissive: PAL.terracotta, emissiveIntensity: 0.5 });
      var capL = P.boxMesh(0.12, 0.16, 0.28, PAL.mustard); capL.position.x = -0.96;
      var capR = capL.clone(); capR.position.x = 0.96;
      scanline.add(scanBar, capL, capR);
      scanline.position.set(5.65, 2.9, 0.25);

      /* Layer GPU tambahan untuk compositing */
      var gpuLayer1 = P.makeScreen(1.25, 0.40, function (ctx, w, h) {
        ctx.fillStyle = PAL.teal; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = PAL.cream; ctx.font = 'bold 120px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Header GPU', w / 2, h / 2);
      }, { resW: 1024 });
      gpuLayer1.group.position.set(5.65, 2.55, 0.68);

      g.add(
        dust.mesh, conveyor.group, raka.root,
        domTree.group, cssomTree.group, renderTree.group,
        ruler.group, layoutScr.group,
        sprayer.group, paintScr.group,
        pixelGrid, scanline, gpuLayer1.group
      );
      eng.scene.add(g);
      this.group = g;
      this.dust = dust;
      this.conveyor = conveyor;
      this.raka = raka;
      this.domTree = domTree;
      this.cssomTree = cssomTree;
      this.renderTree = renderTree;
      this.ruler = ruler;
      this.layoutScr = layoutScr;
      this.sprayer = sprayer;
      this.paintScr = paintScr;
      this.pixelGrid = pixelGrid;
      this.scanline = scanline;
      this.gpuLayer1 = gpuLayer1;
      this.cols = cols; this.rows = rows; this.cell = cell;
      this._dummy = new THREE.Object3D();
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);
      this.conveyor.update(t, 0.95);

      C.animateIdle(this.raka, t, { mood: lt > 23 ? 'happy' : 'neutral', speaking: hasActiveSub(t) });
      C.poseStand(this.raka, t, lt > 23);

      /* Tahap 1-2: DOM & CSSOM Tree tumbuh + gabung jadi Render Tree */
      var pDom = T.phase(lt, 1.4, 6.8);
      var pCss = T.phase(lt, 3.4, 8.6);
      var pRt  = T.phase(lt, 7.6, 11.6);
      this.domTree.setGrowth(pDom);
      this.cssomTree.setGrowth(pCss);
      this.renderTree.setGrowth(pRt);

      if (pDom > 0.25) eng.putLabel({ world: [-3.1, 3.65, 0], text: 'DOM', mono: true, tone: 'blue' });
      if (pCss > 0.25) eng.putLabel({ world: [-1.5, 3.65, 0], text: 'CSSOM', mono: true, tone: 'mustard' });
      if (pRt > 0.25)  eng.putLabel({ world: [0.15, 3.65, 0], text: 'Render Tree', mono: true, tone: 'teal' });

      /* Tahap 4: Layout */
      var pLay = T.phase(lt, 11.2, 15.2);
      this.ruler.tape.scale.y = 0.25 + pLay * 0.85;
      redrawIf(this.layoutScr.panel, Math.round(pLay * 20), { snap: E.easeOutBack(pLay) });
      if (lt >= 11.0) eng.putLabel({ world: [1.85, 3.65, 0], text: 'Layout', mono: true });

      /* Tahap 5: Paint */
      var pPaint = T.phase(lt, 14.8, 19.2);
      this.sprayer.update(t, lt >= 14.8 && lt <= 19.5);
      redrawIf(this.paintScr.panel, Math.round(pPaint * 20), { fill: pPaint });
      if (lt >= 14.8) eng.putLabel({ world: [3.65, 3.65, 0], text: 'Paint', mono: true, tone: 'sage' });

      /* Tahap 6: Rasterisasi Scanline + GPU Composite */
      var dummy = this._dummy;
      var rastBase = lt >= 18.8 ? T.phase(lt, 18.8, 23.2) : 0;
      this.scanline.visible = lt >= 18.8 && lt <= 23.4;
      this.scanline.position.y = 2.85 - rastBase * 1.55;
      for (var r = 0; r < this.rows; r++) {
        for (var c = 0; c < this.cols; c++) {
          var idx = r * this.cols + c;
          var delay = (r * this.cols + c) / (this.rows * this.cols) * 0.72;
          var k = E.easeOutBack(T.clamp((rastBase - delay) / 0.28, 0, 1));
          dummy.position.set((c - (this.cols - 1) * 0.5) * this.cell, ((this.rows - 1) * 0.5 - r) * this.cell, 0);
          dummy.scale.setScalar(Math.max(0.001, k));
          dummy.updateMatrix();
          this.pixelGrid.setMatrixAt(idx, dummy.matrix);
        }
      }
      this.pixelGrid.instanceMatrix.needsUpdate = true;

      var gpuZ = T.track(lt, 23.2, 25.6, 0.76, 0.34, E.easeOutBack);
      this.gpuLayer1.group.visible = lt >= 22.0;
      this.gpuLayer1.group.position.z = gpuZ;
      if (lt >= 18.8) {
        eng.putLabel({ world: [5.65, 3.65, 0.2], text: lt >= 23.5 ? 'GPU Composite!' : 'Raster', mono: true, tone: 'teal' });
      }
    }
  };

  /* ==================== ADEGAN 10: OUTRO (270–300) ==================== */
  S3D[9] = {
    shots: [
      { t: 0,  pos: [-2.4, 3.8, 12.2], look: [0.0, 1.85, 0.0], fov: 29, ease: 'easeInOutCubic' },
      { t: 8,  pos: [0.0, 3.4, 11.4],  look: [0.0, 1.8, 0.0],  fov: 29, ease: 'easeInOutCubic' },
      { t: 16, pos: [1.6, 3.7, 12.0],  look: [0.3, 1.9, 0.0],  fov: 29, ease: 'easeInOutCubic' },
      { t: 23, pos: [-0.8, 4.1, 13.4], look: [0.0, 2.0, 0.0],  fov: 30, ease: 'easeInOutCubic' },
      { t: 30, pos: [0.6, 4.3, 14.0],  look: [0.0, 2.1, 0.0],  fov: 30, ease: 'easeInOutCubic' }
    ],
    build: function (eng) {
      var P = A.Props3D, C = A.Chars3D, PAL = A.PALETTE;
      var g = new THREE.Group();
      P.createLighting(g);
      g.add(P.createStageBase(24, 14, { backWall: true, wallColor: PAL.cream, floorColor: PAL.floor, wallH: 8.5 }));

      var dust = P.createAmbientDust(24, 13, 4.5);

      /* Pita bendera kertas hangat meriah di dinding belakang (mengganti blok teal polos) */
      var flags = [];
      var fCols = [PAL.teal, PAL.mustard, PAL.terracotta, PAL.sage, PAL.dustyBlue];
      for (var fl = 0; fl < 13; fl++) {
        var fg = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 3), P.mat(fCols[fl % fCols.length], { flat: true }));
        fg.rotation.z = Math.PI;
        fg.position.set(-5.4 + fl * 0.9, 4.95 - Math.cos((fl - 6) * 0.22) * 0.30, -3.5);
        g.add(fg);
        flags.push(fg);
      }

      /* 4 Karakter di podium rendah berjejer rapi di kiri-tengah */
      var raka = C.createRaka(); raka.root.position.set(-3.4, 0, 0.65);
      var bambang = C.createBambang(); bambang.root.position.set(-1.6, 0, 0.55);
      var dina = C.createDina(); dina.root.position.set(-4.6, 0, 1.6);
      var agus = C.createAgus(); agus.root.position.set(1.15, 0, 0.65);

      /* Jalan berkelok + 9 Tonggak Perjalanan */
      var labels = ['URL', 'Browser', 'DNS', 'TCP/TLS', 'HTTPS', 'Server', 'HTML/CSS', 'JS', 'Render'];
      var totems = [];
      for (var i = 0; i < 9; i++) {
        var x = -4.4 + i * 1.1;
        var z = 1.65 + Math.sin(i * 0.85) * 0.28;
        var tile = P.boxMesh(0.85, 0.06, 0.65, i % 2 ? PAL.dustyBlue : PAL.paper);
        tile.position.set(x, 0.03, z);
        g.add(tile);

        var tGrp = new THREE.Group();
        tGrp.position.set(x, 0, -1.35);
        var baseDisc = P.cylMesh(0.26, 0.30, 0.14, 12, PAL.wood); baseDisc.position.y = 0.07;
        var post = P.cylMesh(0.08, 0.1, 2.75, 10, PAL.woodDark); post.position.y = 1.375;
        var badge = P.makeScreen(0.95, 0.52, (function (lbl) {
          return function (ctx, w, h, st) {
            ctx.fillStyle = st.lit ? PAL.mustard : PAL.paper;
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = PAL.ink; ctx.lineWidth = 14; ctx.strokeRect(8, 8, w - 16, h - 16);
            ctx.fillStyle = PAL.ink; ctx.font = 'bold 148px "JetBrains Mono", monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(lbl, w / 2, h / 2);
          };
        })(labels[i]), { resW: 1024 });
        badge.group.position.set(0, 2.85, 0);
        tGrp.add(baseDisc, post, badge.group);
        g.add(tGrp);
        totems.push({ grp: tGrp, badge: badge, lit: false });
      }

      /* 3 Kartu Inti Terbang (lt=14.5..21s) */
      var coreTexts = ['1. Domain -> IP', '2. HTTPS Aman', '3. Browser Render'];
      var coreCards = coreTexts.map(function (txt, idx) {
        var c = P.makeScreen(2.2, 0.8, function (ctx, w, h) {
          ctx.fillStyle = [PAL.mustard, PAL.sage, PAL.cream][idx]; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = PAL.ink; ctx.lineWidth = 16; ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 94px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(txt, w / 2, h / 2);
        }, { resW: 1024 });
        c.group.position.set(-2.6 + idx * 2.6, 3.85, -0.35);
        c.group.scale.setScalar(0.001);
        g.add(c.group);
        return c;
      });

      /* Teaser CDN & Caching: Globe + 4 mini edge servers di ruang kanan bebas tabrakan */
      var cdnGroup = new THREE.Group();
      cdnGroup.position.set(4.15, 1.55, 0.95);
      var cdnGlobe = P.createGlobe();
      cdnGlobe.group.scale.setScalar(0.68);
      var edgeServers = [];
      for (var e = 0; e < 4; e++) {
        var ang = (e / 4) * Math.PI * 2;
        var es = P.makeServerRack();
        es.group.scale.setScalar(0.28);
        es.group.position.set(Math.cos(ang) * 1.35, Math.sin(ang) * 0.65, 0.4);
        cdnGroup.add(es.group);
        edgeServers.push(es);
      }
      cdnGroup.add(cdnGlobe.group);
      cdnGroup.scale.setScalar(0.001);

      var confetti = P.createPaperConfetti(56);
      g.add(dust.mesh, raka.root, bambang.root, dina.root, agus.root, cdnGroup, confetti.mesh);
      eng.scene.add(g);

      this.group = g;
      this.dust = dust;
      this.raka = raka;
      this.bambang = bambang;
      this.dina = dina;
      this.agus = agus;
      this.totems = totems;
      this.coreCards = coreCards;
      this.cdnGroup = cdnGroup;
      this.cdnGlobe = cdnGlobe;
      this.edgeServers = edgeServers;
      this.confetti = confetti;
      this._dummy = new THREE.Object3D();
    },
    update: function (lt, eng, t) {
      var T = A.Track, E = A.Ease;
      eng.applyCameraShots(lt, this.shots);
      this.dust.update(t);

      /* Replay: Dina berlari cepat sepanjang rute 9 stop (lt=0.5..12.5), lalu berdiri bergabung melambai */
      if (lt < 12.5) {
        var rP = T.phase(lt, 0.5, 12.2);
        var dx = T.lerp(-4.5, 4.4, rP);
        this.dina.root.position.set(dx, 0, 1.65 + Math.sin(rP * 8) * 0.25);
        this.dina.root.rotation.y = Math.PI / 2;
        this.dina.props.parcel.visible = true;
        C.poseWalk(this.dina, t, 11.0, true);
      } else {
        this.dina.root.position.set(-0.2, 0, 0.75);
        this.dina.root.rotation.y = 0;
        this.dina.props.parcel.visible = false;
        C.poseStand(this.dina, t + 1.1, true);
      }
      C.animateIdle(this.dina, t, { mood: 'happy', phase: 0.3, speaking: hasActiveSub(t) });
      [this.raka, this.bambang, this.agus].forEach(function (ch, idx) {
        C.animateIdle(ch, t, { mood: 'happy', phase: idx * 0.7, speaking: hasActiveSub(t) });
        C.poseStand(ch, t + idx * 0.65, true);
      });

      /* 9 Tonggak Perjalanan menyala saat Dina melewatinya */
      for (var i = 0; i < 9; i++) {
        var triggerT = 1.0 + i * 1.2;
        var lit = lt >= triggerT;
        var sc = T.track(lt, triggerT - 0.5, triggerT + 0.3, 0.75, 1.0, E.easeOutBack);
        this.totems[i].grp.scale.setScalar(sc);
        redrawIf(this.totems[i].badge.panel, lit ? '1' : '0', { lit: lit });
      }

      /* 3 Kartu Inti & Teaser CDN */
      for (var cIdx = 0; cIdx < 3; cIdx++) {
        var cs = T.track(lt, 14.6 + cIdx * 0.7, 15.6 + cIdx * 0.7, 0.001, 1, E.easeOutBack);
        if (lt >= 22.8) cs *= (1 - T.phase(lt, 22.8, 23.6));
        this.coreCards[cIdx].group.scale.setScalar(Math.max(0.001, cs));
        this.coreCards[cIdx].group.position.y = 3.85 + Math.sin(t * 2.2 + cIdx) * 0.06;
      }

      var cdnSc = T.track(lt, 20.0, 21.4, 0.001, 1, E.easeOutBack);
      this.cdnGroup.scale.setScalar(cdnSc);
      this.cdnGlobe.sphere.rotation.y = t * 0.9;
      this.edgeServers.forEach(function (es) { es.update(t); });
      if (lt >= 20.5 && lt < 24.5) {
        eng.putLabel({ world: [4.15, 2.75, 0.95], text: 'Teaser: CDN & Cache', tone: 'mustard' });
      }

      if (lt >= 23.5) {
        eng.putLabel({ x: 960, y: 140, text: 'Terima Kasih Sudah Menonton!', tone: 'mustard', scale: 1.3 });
        eng.putLabel({ x: 960, y: 235, text: 'Tafazzul, Bayu, Satria (TRPL 5A)', scale: 1.0 });
      }

      /* Konfeti kertas palet hangat */
      var dummy = this._dummy, seeds = this.confetti.seeds;
      var cVis = T.phase(lt, 12, 14);
      for (var c = 0; c < seeds.length; c++) {
        var sd = seeds[c];
        var y = ((sd.y0 - lt * sd.spd) % 6.2 + 6.2) % 6.2;
        dummy.position.set(sd.x, y, sd.z);
        dummy.rotation.set(t * sd.spin, t * sd.spin * 0.7, c);
        dummy.scale.setScalar(cVis);
        dummy.updateMatrix();
        this.confetti.mesh.setMatrixAt(c, dummy.matrix);
      }
      this.confetti.mesh.instanceMatrix.needsUpdate = true;
    }
  };

  A.scenes3D = S3D;
})();
