/* Modul karakter:
   - A.Characters: fallback 2D SVG (Mode B)
   - A.Chars3D: rig karakter 3D bergaya paper-toy / clay diorama (Three.js r128)
     tanpa CapsuleGeometry, lengkap dengan hierarki sendi, IK 2-segmen, walk cycle,
     kedip mata, napas, ekspresi alis, dan gerak mulut mengikuti subtitle aktif. */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp;
  var PAL = {
    ink: '#1F2A2E',
    cream: '#FAF5EA',
    paper: '#F3EAD8',
    teal: '#1F6F6B',
    terracotta: '#D2603A',
    mustard: '#E3A92B',
    sage: '#8FB39A',
    dustyBlue: '#4C6A8A',
    skinA: '#E8B890',
    skinB: '#DFAB82',
    floor: '#E4D6BA'
  };
  A.PAL = PAL;

  /* ==================== MODE B: FALLBACK SVG 2D ==================== */
  function wrap2D(o, inner) {
    var x = o.x || 0, y = o.y || 0, s = o.s || 1, t = o.time || 0;
    var breathe = o.still ? 1 : (1 + Math.sin(t * 2.1) * 0.014);
    return '<g' + (o.id ? ' id="' + o.id + '"' : '') + ' transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<g transform="scale(1 ' + breathe.toFixed(4) + ')">' + inner + '</g></g>';
  }
  function face2D(mood, t) {
    var blink = (t % 4.0) > 3.84 ? 0.1 : 1;
    var m = mood === 'happy'
      ? '<path d="M-13 -117 Q0 -100 13 -117 Z" fill="' + PAL.cream + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      : (mood === 'sad' || mood === 'panic'
        ? '<path d="M-11 -108 Q0 -119 11 -108" fill="none" stroke="' + PAL.ink + '" stroke-width="3" stroke-linecap="round"/>'
        : '<path d="M-10 -112 Q0 -106 10 -112" fill="none" stroke="' + PAL.ink + '" stroke-width="3" stroke-linecap="round"/>');
    return '<g transform="translate(0 -134) scale(1 ' + blink.toFixed(2) + ') translate(0 134)">' +
      '<circle cx="-13" cy="-134" r="4.5" fill="' + PAL.ink + '"/><circle cx="13" cy="-134" r="4.5" fill="' + PAL.ink + '"/></g>' + m;
  }
  function head2D(skin) {
    return '<rect x="-11" y="-102" width="22" height="18" fill="' + skin + '"/><circle cx="0" cy="-134" r="38" fill="' + skin + '"/>';
  }
  function arm2D(sx, col, skin, id) {
    return '<g' + (id ? ' id="' + id + '"' : '') + '><path d="M' + sx + ' -80 L' + (sx * 1.17) + ' -30" stroke="' + col + '" stroke-width="22" stroke-linecap="round" fill="none"/>' +
      '<circle cx="' + (sx * 1.17) + '" cy="-24" r="10" fill="' + skin + '"/></g>';
  }
  A.Characters = {
    raka: function (o) {
      o = o || {};
      return wrap2D(o, '<rect x="-48" y="-98" width="96" height="98" rx="28" fill="' + PAL.teal + '"/>' +
        arm2D(-46, PAL.teal, PAL.skinA, o.leftArmId) + arm2D(46, PAL.teal, PAL.skinA, o.rightArmId) + head2D(PAL.skinA) +
        '<path d="M-41 -136 Q-46 -181 0 -181 Q46 -181 41 -136 Z" fill="' + PAL.ink + '"/>' + face2D(o.mood, o.time || 0));
    },
    bambang: function (o) {
      o = o || {};
      return wrap2D(o, '<rect x="-48" y="-98" width="96" height="98" rx="20" fill="' + PAL.mustard + '"/>' +
        (o.customLeftArm ? '' : arm2D(-46, PAL.mustard, PAL.skinB, o.leftArmId)) +
        arm2D(46, PAL.mustard, PAL.skinB, o.rightArmId) + head2D(PAL.skinB) + face2D(o.mood, o.time || 0));
    },
    dina: function (o) {
      o = o || {};
      return wrap2D(o, '<rect x="-48" y="-98" width="96" height="98" rx="24" fill="' + PAL.mustard + '"/>' +
        arm2D(-46, PAL.mustard, PAL.skinA) + arm2D(46, PAL.mustard, PAL.skinA) + head2D(PAL.skinA) +
        '<path d="M-40 -140 Q-42 -183 0 -183 Q42 -183 40 -140 Z" fill="' + PAL.teal + '"/>' + face2D(o.mood, o.time || 0));
    },
    agus: function (o) {
      o = o || {};
      return wrap2D(o, '<rect x="-52" y="-98" width="104" height="98" rx="22" fill="' + PAL.cream + '"/>' +
        arm2D(-50, PAL.cream, PAL.skinB) + arm2D(50, PAL.cream, PAL.skinB) + head2D(PAL.skinB) +
        '<rect x="-34" y="-188" width="68" height="28" rx="7" fill="' + PAL.cream + '"/>' + face2D(o.mood, o.time || 0));
    }
  };

  /* ==================== MODE A: KARAKTER 3D DIORAMA ==================== */
  var matCache = {};
  function clayMat(hex, opts) {
    opts = opts || {};
    var key = hex + '_' + (opts.rough || 0.78) + '_' + (opts.metal || 0.04) + '_' + (opts.flat ? 1 : 0);
    if (matCache[key]) return matCache[key];
    var m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: opts.rough == null ? 0.78 : opts.rough,
      metalness: opts.metal == null ? 0.04 : opts.metal,
      flatShading: !!opts.flat,
      map: A.makePaperTexture ? A.makePaperTexture(hex, 7) : null
    });
    matCache[key] = m;
    return m;
  }

  function addCastShadow(obj) {
    obj.traverse(function (n) {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    return obj;
  }

  /* Buat kapsul manual dari Cylinder + 2 Sphere (pengganti CapsuleGeometry di r128) */
  function makeSegment(rTop, rBot, len, mat) {
    var g = new THREE.Group();
    var cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 14), mat);
    cyl.position.y = -len * 0.5;
    g.add(cyl);
    var capTop = new THREE.Mesh(new THREE.SphereGeometry(rTop, 12, 10), mat);
    g.add(capTop);
    var capBot = new THREE.Mesh(new THREE.SphereGeometry(rBot, 12, 10), mat);
    capBot.position.y = -len;
    g.add(capBot);
    return g;
  }

  function makeContactShadow(rx, rz) {
    var geo = new THREE.CircleGeometry(1, 24);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshBasicMaterial({
      color: PAL.ink,
      transparent: true,
      opacity: 0.2,
      depthWrite: false
    });
    var m = new THREE.Mesh(geo, mat);
    m.scale.set(rx, 1, rz);
    m.position.y = 0.015;
    return m;
  }

  function buildBaseRig(cfg) {
    var root = new THREE.Group();
    var shadow = makeContactShadow(0.55, 0.45);
    root.add(shadow);

    var hips = new THREE.Group();
    hips.position.y = 0.58;
    root.add(hips);

    /* Kaki kiri & kanan */
    function buildLeg(xSign) {
      var hip = new THREE.Group();
      hip.position.set(xSign * 0.16, 0, 0);
      var thigh = makeSegment(0.11, 0.095, 0.28, clayMat(cfg.pants));
      hip.add(thigh);
      var knee = new THREE.Group();
      knee.position.y = -0.28;
      thigh.add(knee);
      var shin = makeSegment(0.092, 0.08, 0.24, clayMat(cfg.pants));
      knee.add(shin);
      var shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.10, 0.29), clayMat(PAL.ink, { rough: 0.65 }));
      shoe.position.set(0, -0.24, 0.05);
      var sole = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.035, 0.30), clayMat(PAL.paper, { rough: 0.85 }));
      sole.position.set(0, -0.295, 0.05);
      knee.add(shoe, sole);
      hips.add(hip);
      return { hip: hip, knee: knee };
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    /* Badan (Lathe/Cylinder + bevel spheres) */
    var torso = new THREE.Group();
    hips.add(torso);
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.68, 18), clayMat(cfg.shirt));
    body.position.y = 0.36;
    torso.add(body);
    var shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.305, 16, 12), clayMat(cfg.shirt));
    shoulderCap.scale.set(1, 0.55, 0.88);
    shoulderCap.position.y = 0.68;
    torso.add(shoulderCap);
    var hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), clayMat(cfg.shirt));
    hipCap.scale.set(1, 0.45, 0.9);
    hipCap.position.y = 0.05;
    torso.add(hipCap);

    /* Lengan 2-segmen (bahu + siku + telapak) panjang TETAP 0.28 + 0.28 */
    function buildArm(xSign) {
      var shoulder = new THREE.Group();
      shoulder.position.set(xSign * 0.36, 0.64, 0);
      var upper = makeSegment(0.088, 0.078, 0.28, clayMat(cfg.sleeve || cfg.shirt));
      shoulder.add(upper);
      var elbow = new THREE.Group();
      elbow.position.y = -0.28;
      upper.add(elbow);
      var fore = makeSegment(0.076, 0.068, 0.28, clayMat(cfg.sleeve || cfg.shirt));
      elbow.add(fore);
      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), clayMat(cfg.skin));
      hand.position.y = -0.28;
      elbow.add(hand);
      var handMount = new THREE.Group();
      handMount.position.y = -0.28;
      elbow.add(handMount);
      torso.add(shoulder);
      return { shoulder: shoulder, elbow: elbow, hand: hand, mount: handMount, len1: 0.28, len2: 0.28 };
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    /* Leher & Kepala */
    var neck = new THREE.Group();
    neck.position.set(0, 0.78, 0);
    torso.add(neck);
    var neckCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.14, 12), clayMat(cfg.skin));
    neckCyl.position.y = 0.83;
    torso.add(neckCyl);

    var head = new THREE.Group();
    head.position.set(0, 0.35, 0);
    neck.add(head);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), clayMat(cfg.skin));
    skull.scale.set(1.0, 1.04, 0.96);
    head.add(skull);

    /* Telinga */
    var earL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), clayMat(cfg.skin));
    earL.position.set(-0.29, -0.02, 0);
    var earR = earL.clone();
    earR.position.x = 0.29;
    head.add(earL, earR);

    /* Mata, Alis, Pipi, Mulut */
    var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), clayMat(PAL.ink, { rough: 0.35 }));
    eyeL.position.set(-0.105, 0.02, 0.27);
    var eyeR = eyeL.clone();
    eyeR.position.x = 0.105;
    var glintGeo = new THREE.SphereGeometry(0.012, 6, 6);
    var glintMat = new THREE.MeshBasicMaterial({ color: PAL.cream });
    var glintL = new THREE.Mesh(glintGeo, glintMat); glintL.position.set(-0.095, 0.032, 0.30);
    var glintR = new THREE.Mesh(glintGeo, glintMat); glintR.position.set(0.115, 0.032, 0.30);
    head.add(eyeL, eyeR, glintL, glintR);

    var browGeo = new THREE.BoxGeometry(0.11, 0.026, 0.03);
    var browL = new THREE.Mesh(browGeo, clayMat(PAL.ink));
    browL.position.set(-0.105, 0.09, 0.275);
    var browR = new THREE.Mesh(browGeo, clayMat(PAL.ink));
    browR.position.set(0.105, 0.09, 0.275);
    head.add(browL, browR);

    var cheekGeo = new THREE.SphereGeometry(0.045, 8, 8);
    var cheekMat = new THREE.MeshBasicMaterial({ color: PAL.terracotta, transparent: true, opacity: 0.35 });
    var cheekL = new THREE.Mesh(cheekGeo, cheekMat);
    cheekL.scale.set(1, 0.65, 0.4);
    cheekL.position.set(-0.18, -0.05, 0.235);
    var cheekR = cheekL.clone();
    cheekR.position.x = 0.18;
    head.add(cheekL, cheekR);

    var mouth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.04), clayMat(PAL.ink));
    mouth.position.set(0, -0.115, 0.265);
    head.add(mouth);

    return {
      root: root,
      shadow: shadow,
      hips: hips,
      torso: torso,
      neck: neck,
      head: head,
      eyeL: eyeL,
      eyeR: eyeR,
      browL: browL,
      browR: browR,
      mouth: mouth,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      props: {}
    };
  }

  /* 1. Raka: hoodie teal + garis mustard + rambut gaya pelajar */
  function createRaka() {
    var rig = buildBaseRig({ shirt: PAL.teal, pants: PAL.dustyBlue, skin: PAL.skinA });
    var stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.328, 0.338, 0.11, 18), clayMat(PAL.mustard));
    stripe.position.y = 0.22;
    rig.torso.add(stripe);

    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 10, 18), clayMat(PAL.floor));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.72;
    rig.torso.add(collar);

    var hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.315, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), clayMat(PAL.ink, { flat: true }));
    hairCap.position.y = 0.02;
    hairCap.rotation.x = -0.25;
    rig.head.add(hairCap);
    var tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 8), clayMat(PAL.ink, { flat: true }));
    tuft.position.set(0.06, 0.30, 0.12);
    tuft.rotation.set(0.5, 0, -0.35);
    rig.head.add(tuft);

    return addCastShadow(rig.root), rig;
  }

  /* 2. Pak Bambang: rompi mustard, dasi terakota, kacamata bulat, rambut samping putih kertas */
  function createBambang() {
    var rig = buildBaseRig({ shirt: PAL.mustard, sleeve: PAL.cream, pants: PAL.ink, skin: PAL.skinB });
    var shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 6), clayMat(PAL.cream));
    shirtV.rotation.z = Math.PI;
    shirtV.position.set(0, 0.56, 0.24);
    rig.torso.add(shirtV);

    var tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.04), clayMat(PAL.terracotta));
    tie.position.set(0, 0.45, 0.31);
    rig.torso.add(tie);

    /* Rambut samping */
    var hairMat = clayMat(PAL.floor);
    var sideL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), hairMat);
    sideL.scale.set(0.7, 1.1, 1.2);
    sideL.position.set(-0.25, 0.14, -0.02);
    var sideR = sideL.clone();
    sideR.position.x = 0.25;
    var backHair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    backHair.rotation.x = -0.9;
    backHair.position.set(0, 0.05, -0.06);
    rig.head.add(sideL, sideR, backHair);

    /* Kacamata */
    var frameMat = clayMat(PAL.ink, { rough: 0.4, metal: 0.3 });
    var glassMat = new THREE.MeshStandardMaterial({ color: PAL.cream, transparent: true, opacity: 0.35, roughness: 0.2 });
    [-0.105, 0.105].forEach(function (gx) {
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 18), frameMat);
      rim.position.set(gx, 0.02, 0.295);
      var lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), glassMat);
      lens.position.set(gx, 0.02, 0.295);
      rig.head.add(rim, lens);
    });
    var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.015), frameMat);
    bridge.position.set(0, 0.02, 0.295);
    rig.head.add(bridge);

    return addCastShadow(rig.root), rig;
  }

  /* 3. Dina: jaket kurir mustard, topi teal, tas kurir / kotak paket */
  function createDina() {
    var rig = buildBaseRig({ shirt: PAL.mustard, pants: PAL.dustyBlue, skin: PAL.skinA });
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.64, 0.56), clayMat(PAL.cream));
    stripe.position.set(0, 0.35, 0.05);
    rig.torso.add(stripe);

    var hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 12), clayMat(PAL.terracotta));
    hairCap.position.set(0, 0.03, -0.04);
    var bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), clayMat(PAL.terracotta));
    bun.position.set(0, 0.02, -0.32);
    rig.head.add(hairCap, bun);

    /* Topi kurir teal */
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.318, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), clayMat(PAL.teal));
    cap.position.y = 0.04;
    var visor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14, 1, false, -Math.PI * 0.4, Math.PI * 0.8), clayMat(PAL.ink));
    visor.position.set(0, 0.06, 0.20);
    rig.head.add(cap, visor);

    /* Kotak paket di depan dada */
    var parcel = new THREE.Group();
    parcel.position.set(0, 0.40, 0.44);
    var box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.34), clayMat(PAL.terracotta, { flat: true }));
    var tape = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.35, 0.35), clayMat(PAL.paper));
    var tape2 = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.08, 0.12), clayMat(PAL.mustard));
    parcel.add(box, tape, tape2);
    rig.torso.add(parcel);
    rig.props.parcel = parcel;

    return addCastShadow(rig.root), rig;
  }

  /* 4. Chef Agus: seragam krim, syal terakota, kumis, topi koki tinggi */
  function createAgus() {
    var rig = buildBaseRig({ shirt: PAL.cream, pants: PAL.dustyBlue, skin: PAL.skinB });
    var scarf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 6), clayMat(PAL.terracotta));
    scarf.rotation.z = Math.PI;
    scarf.position.set(0, 0.56, 0.24);
    rig.torso.add(scarf);

    /* Kancing baju koki */
    [-0.1, 0.1].forEach(function (bx) {
      [0.24, 0.38].forEach(function (by) {
        var btn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), clayMat(PAL.ink));
        btn.position.set(bx, by, 0.31);
        rig.torso.add(btn);
      });
    });

    /* Kumis khas Chef Agus */
    var stacheMat = clayMat(PAL.ink);
    var stL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), stacheMat);
    stL.scale.set(1.4, 0.65, 0.7);
    stL.position.set(-0.06, -0.055, 0.285);
    stL.rotation.z = 0.22;
    var stR = stL.clone();
    stR.position.x = 0.06;
    stR.rotation.z = -0.22;
    rig.head.add(stL, stR);

    /* Topi Chef (Toque) */
    var toqueBand = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.24, 0.22, 16), clayMat(PAL.cream));
    toqueBand.position.y = 0.34;
    var puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), clayMat(PAL.cream));
    puff1.position.set(0, 0.50, 0);
    var puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), clayMat(PAL.cream));
    puff2.position.set(-0.14, 0.45, 0);
    var puff3 = puff2.clone();
    puff3.position.x = 0.14;
    rig.head.add(toqueBand, puff1, puff2, puff3);

    return addCastShadow(rig.root), rig;
  }

  /* 5. Hacker/Penyadap bertopeng untuk perbandingan HTTPS */
  function createHacker() {
    var rig = buildBaseRig({ shirt: PAL.ink, pants: PAL.ink, skin: PAL.skinA });
    var hood = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), clayMat(PAL.ink, { flat: true }));
    hood.position.set(0, 0.03, -0.03);
    var mask = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.12), clayMat(PAL.terracotta));
    mask.position.set(0, 0.02, 0.26);
    rig.head.add(hood, mask);
    return addCastShadow(rig.root), rig;
  }

  /* ==================== ANIMASI RIG DETERMINISTIK (DARI t) ==================== */
  function animateIdle(rig, t, opts) {
    opts = opts || {};
    var phase = opts.phase || 0;
    var breathe = Math.sin((t + phase) * 2.2);
    rig.torso.scale.set(1 + breathe * 0.012, 1 - breathe * 0.015, 1 + breathe * 0.012);

    /* Kedip mata tiap ~4 detik */
    var blinkPhase = (t + phase * 1.3) % 4.1;
    var eyeScaleY = (blinkPhase > 3.92) ? 0.1 : 1;
    rig.eyeL.scale.y = eyeScaleY;
    rig.eyeR.scale.y = eyeScaleY;

    /* Mulut bergerak halus saat subtitle aktif (meniru bicara) */
    var speaking = opts.speaking !== false;
    var talk = speaking ? (0.8 + Math.abs(Math.sin(t * 11.5 + phase)) * 1.4) : 0.7;
    rig.mouth.scale.set(1, talk, 1);

    /* Ekspresi alis & mulut sesuai mood */
    var mood = opts.mood || 'neutral';
    if (mood === 'confused') {
      rig.browL.rotation.z = 0.28;
      rig.browR.rotation.z = -0.15;
      rig.browR.position.y = 0.11;
      rig.browL.position.y = 0.08;
    } else if (mood === 'panic' || mood === 'shocked') {
      rig.browL.rotation.z = 0.35;
      rig.browR.rotation.z = -0.35;
      rig.browL.position.y = 0.125;
      rig.browR.position.y = 0.125;
      rig.mouth.scale.set(1.2, 2.2, 1);
    } else if (mood === 'happy' || mood === 'proud') {
      rig.browL.rotation.z = -0.12;
      rig.browR.rotation.z = 0.12;
      rig.browL.position.y = 0.105;
      rig.browR.position.y = 0.105;
      rig.mouth.scale.set(1.25, 1.5, 1);
    } else {
      rig.browL.rotation.z = 0;
      rig.browR.rotation.z = 0;
      rig.browL.position.y = 0.09;
      rig.browR.position.y = 0.09;
    }
  }

  /* Pose duduk di kursi (Raka di Adegan 1 & 9) */
  function poseSit(rig, t, typing) {
    rig.hips.position.y = 0.44;
    rig.legL.hip.rotation.x = -Math.PI * 0.46;
    rig.legR.hip.rotation.x = -Math.PI * 0.46;
    rig.legL.knee.rotation.x = Math.PI * 0.45;
    rig.legR.knee.rotation.x = Math.PI * 0.45;

    if (typing) {
      var tapL = Math.sin(t * 24) * 0.16;
      var tapR = -Math.sin(t * 24) * 0.16;
      rig.armL.shoulder.rotation.set(-0.95 + tapL, 0, -0.18);
      rig.armR.shoulder.rotation.set(-0.95 + tapR, 0, 0.18);
      rig.armL.elbow.rotation.x = -0.65 - tapL * 0.5;
      rig.armR.elbow.rotation.x = -0.65 - tapR * 0.5;
    } else {
      rig.armL.shoulder.rotation.set(-0.35, 0, -0.2);
      rig.armR.shoulder.rotation.set(-0.35, 0, 0.2);
      rig.armL.elbow.rotation.x = -0.75;
      rig.armR.elbow.rotation.x = -0.75;
    }
  }

  /* Walk cycle nyata untuk Dina (kaki, ayun tangan, pantulan hips) */
  function poseWalk(rig, t, speed, carrying) {
    var w = t * (speed || 7.5);
    var swing = Math.sin(w);
    rig.hips.position.y = 0.58 + Math.abs(Math.cos(w)) * 0.05;
    rig.torso.rotation.z = Math.sin(w) * 0.04;
    rig.legL.hip.rotation.x = swing * 0.55;
    rig.legR.hip.rotation.x = -swing * 0.55;
    rig.legL.knee.rotation.x = Math.max(0, -swing) * 0.65;
    rig.legR.knee.rotation.x = Math.max(0, swing) * 0.65;

    if (carrying) {
      rig.armL.shoulder.rotation.set(-0.85, 0, -0.22);
      rig.armR.shoulder.rotation.set(-0.85, 0, 0.22);
      rig.armL.elbow.rotation.x = -0.65;
      rig.armR.elbow.rotation.x = -0.65;
    } else {
      rig.armL.shoulder.rotation.x = -swing * 0.45;
      rig.armR.shoulder.rotation.x = swing * 0.45;
      rig.armL.elbow.rotation.x = -0.35;
      rig.armR.elbow.rotation.x = -0.35;
    }
  }

  /* Pose berdiri diam / melambai */
  function poseStand(rig, t, waveRight) {
    rig.hips.position.y = 0.58;
    rig.legL.hip.rotation.set(0, 0, 0);
    rig.legR.hip.rotation.set(0, 0, 0);
    rig.legL.knee.rotation.set(0, 0, 0);
    rig.legR.knee.rotation.set(0, 0, 0);
    rig.armL.shoulder.rotation.set(0.05, 0, -0.14);
    rig.armL.elbow.rotation.set(-0.2, 0, 0);
    if (waveRight) {
      rig.armR.shoulder.rotation.set(-0.2, 0, 2.35 + Math.sin(t * 6) * 0.24);
      rig.armR.elbow.rotation.set(-0.35, 0, 0.35);
    } else {
      rig.armR.shoulder.rotation.set(0.05, 0, 0.14);
      rig.armR.elbow.rotation.set(-0.2, 0, 0);
    }
  }

  /* IK 2-segmen presisi berbasis kuaternion agar tangan tepat menyentuh target 3D */
  var _ikTmp = null, _ikDir = null, _ikSide = null, _ikDown = null, _ikUpArm = null, _ikQ = null;
  function solveArmIK(rig, side, worldTarget) {
    if (!_ikTmp) {
      _ikTmp = new THREE.Vector3();
      _ikDir = new THREE.Vector3();
      _ikSide = new THREE.Vector3();
      _ikDown = new THREE.Vector3(0, -1, 0);
      _ikUpArm = new THREE.Vector3();
      _ikQ = new THREE.Quaternion();
    }
    var arm = side === 'left' ? rig.armL : rig.armR;
    rig.root.updateMatrixWorld(true);
    _ikTmp.copy(worldTarget);
    rig.torso.worldToLocal(_ikTmp);

    var sx = arm.shoulder.position.x, sy = arm.shoulder.position.y, sz = arm.shoulder.position.z;
    _ikDir.set(_ikTmp.x - sx, _ikTmp.y - sy, _ikTmp.z - sz);
    var dist = _ikDir.length();
    if (dist < 0.001) return;
    _ikDir.divideScalar(dist);

    var L1 = arm.len1, L2 = arm.len2;
    var clamped = Math.min(L1 + L2 - 0.005, Math.max(Math.abs(L1 - L2) + 0.005, dist));

    var cosElbow = (L1 * L1 + L2 * L2 - clamped * clamped) / (2 * L1 * L2);
    cosElbow = Math.max(-1, Math.min(1, cosElbow));
    var bendAngle = Math.PI - Math.acos(cosElbow);

    var cosAlpha = (L1 * L1 + clamped * clamped - L2 * L2) / (2 * L1 * clamped);
    cosAlpha = Math.max(-1, Math.min(1, cosAlpha));
    var alpha = Math.acos(cosAlpha);

    /* Sumbu tekuk siku (lokal +X) tegak lurus arah target & vektor atas */
    _ikSide.set(0, 1, 0).cross(_ikDir);
    if (_ikSide.lengthSq() < 0.0001) _ikSide.set(1, 0, 0);
    _ikSide.normalize();

    /* Putar arah target sebesar -alpha terhadap sumbu tekuk supaya siku menekuk ke bawah/depan alami */
    _ikQ.setFromAxisAngle(_ikSide, alpha);
    _ikUpArm.copy(_ikDir).applyQuaternion(_ikQ).normalize();

    /* Bangun basis rotasi bahu: lokal -Y -> _ikUpArm, lokal +X -> _ikSide */
    var mat = new THREE.Matrix4();
    var localY = _ikUpArm.clone().negate();
    var localZ = new THREE.Vector3().crossVectors(_ikSide, localY).normalize();
    var localX = new THREE.Vector3().crossVectors(localY, localZ).normalize();
    mat.makeBasis(localX, localY, localZ);
    arm.shoulder.quaternion.setFromRotationMatrix(mat);
    arm.elbow.rotation.set(-bendAngle, 0, 0);
  }

  A.Chars3D = {
    createRaka: createRaka,
    createBambang: createBambang,
    createDina: createDina,
    createAgus: createAgus,
    createHacker: createHacker,
    animateIdle: animateIdle,
    poseSit: poseSit,
    poseWalk: poseWalk,
    poseStand: poseStand,
    solveArmIK: solveArmIK,
    clayMat: clayMat,
    makeContactShadow: makeContactShadow
  };
})();
