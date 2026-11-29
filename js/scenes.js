/* Adegan 2D Fase 1 (1920x1080): seluruh bug visual dari audit diperbaiki & memakai palet hangat.
   Pada Fase 2–4 adegan ini akan ditingkatkan ke 3D Three.js WebGL penuh. */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp, C = A.Characters;
  var K = {
    bg: '#F3EAD8',
    floor: '#E4D6BA',
    cream: '#FAF5EA',
    ink: '#1F2A2E',
    teal: '#1F6F6B',
    terracotta: '#D2603A',
    mustard: '#E3A92B',
    sage: '#8FB39A',
    blue: '#4C6A8A',
    shadow: 'rgba(59, 47, 42, 0.22)'
  };

  var U = {
    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    p: function (t, a, b) { return U.clamp((t - a) / (b - a), 0, 1); },
    ease: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    track: function (t, pts) {
      if (t <= pts[0][0]) return [pts[0][1], pts[0][2]];
      for (var i = 1; i < pts.length; i++) {
        if (t <= pts[i][0]) {
          var a = pts[i - 1], b = pts[i], k = U.ease((t - a[0]) / (b[0] - a[0]));
          return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
        }
      }
      var l = pts[pts.length - 1];
      return [l[1], l[2]];
    }
  };

  A.makeCtx = function (root) {
    var cache = {};
    function el(id) { return cache[id] || (cache[id] = root.querySelector('#' + id)); }
    return {
      el: el,
      tr: function (id, x, y, s, r) {
        var e = el(id);
        if (e) e.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') scale(' + (s == null ? 1 : s) + ') rotate(' + (r || 0).toFixed(2) + ')');
      },
      op: function (id, v) { var e = el(id); if (e) e.setAttribute('opacity', U.clamp(v, 0, 1).toFixed(3)); },
      at: function (id, k, v) { var e = el(id); if (e) e.setAttribute(k, v); },
      txt: function (id, s) { var e = el(id); if (e && e.textContent !== s) e.textContent = s; }
    };
  };

  function R(x, y, w, h, f, rx, ex) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + f + '" ' + (ex || '') + '/>';
  }
  function T(x, y, s, t, f, o) {
    o = o || {};
    var cls = o.mono ? ' class="mono"' : '';
    return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" font-weight="' + (o.w || 700) + '" fill="' + (f || K.ink) + '" text-anchor="' + (o.a || 'middle') + '"' +
      cls + (o.id ? ' id="' + o.id + '"' : '') + (o.x ? ' ' + o.x : '') + '>' + t + '</text>';
  }
  function bg(c) { return R(0, 0, 1920, 1080, c || K.bg); }
  var STROKE = 'stroke="#1F2A2E" stroke-opacity="0.22" stroke-width="3"';

  function lock(x, y, sc, col, kh) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')"><path d="M-14 -4 V-14 A14 14 0 0 1 14 -14 V-4" fill="none" stroke="' + col + '" stroke-width="7"/>' +
      '<rect x="-24" y="-6" width="48" height="36" rx="9" fill="' + col + '"/><circle cx="0" cy="10" r="5" fill="' + (kh || K.cream) + '"/>' +
      '<rect x="-2.5" y="12" width="5" height="10" rx="2" fill="' + (kh || K.cream) + '"/></g>';
  }
  function miniWindow(x, y, w, h) {
    return R(x, y, w, h, K.cream, 16, STROKE) + R(x, y, w, 38, K.teal, 16) + R(x, y + 20, w, 18, K.teal) +
      '<circle cx="' + (x + 22) + '" cy="' + (y + 19) + '" r="6" fill="' + K.terracotta + '"/>' +
      '<circle cx="' + (x + 44) + '" cy="' + (y + 19) + '" r="6" fill="' + K.mustard + '"/>' +
      '<circle cx="' + (x + 66) + '" cy="' + (y + 19) + '" r="6" fill="' + K.sage + '"/>';
  }
  function envelope() {
    return '<rect x="-42" y="-26" width="84" height="52" rx="8" fill="' + K.cream + '" stroke="' + K.ink + '" stroke-width="3"/>' +
      '<path d="M-42 -22 L0 6 L42 -22" fill="none" stroke="' + K.ink + '" stroke-width="3"/>';
  }
  function gear(r, n) {
    var pts = [], N = n * 4;
    for (var i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2, rr = (i % 4 < 2) ? r : r * 0.8;
      pts.push((Math.cos(a) * rr).toFixed(1) + ',' + (Math.sin(a) * rr).toFixed(1));
    }
    return pts.join(' ');
  }

  var S = [];

  /* =============== ADEGAN 1 — Pembuka (0–30) =============== */
  S[0] = {
    build: function () {
      return bg() + R(0, 780, 1920, 300, K.floor) +
        '<ellipse cx="960" cy="790" rx="460" ry="26" fill="' + K.shadow + '"/>' +
        T(960, 150, 64, 'Bagaimana Cara Kerja Website?', K.teal, { id: 's1title', w: 800 }) +
        C.raka({ x: 640, y: 690, s: 1.7, mood: 'confused', leftArmId: 's1al', rightArmId: 's1ar' }) +
        R(380, 690, 1160, 32, K.blue, 10) + R(440, 722, 32, 90, K.blue) + R(1448, 722, 32, 90, K.blue) +
        /* Laptop menghadap Raka di atas meja (diposisikan di depan tangan Raka) */
        R(730, 350, 560, 315, K.ink, 18) + R(752, 372, 516, 270, K.cream, 10) +
        R(700, 665, 620, 26, K.floor, 10, STROKE) +
        R(780, 400, 460, 54, K.paper, 27, STROKE) +
        T(804, 436, 28, '', K.ink, { a: 'start', w: 700, mono: true, id: 's1url' }) +
        '<rect id="s1caret" x="804" y="409" width="3" height="34" fill="' + K.teal + '"/>' +
        '<g id="s1load" opacity="0">' + R(780, 474, 460, 148, K.paper, 12) +
        '<g id="s1spin"><path d="M0 -30 A30 30 0 0 1 30 0" stroke="' + K.teal + '" stroke-width="8" fill="none" stroke-linecap="round"/></g>' +
        T(1010, 600, 28, 'Memuat...', K.blue, { w: 700 }) + '</g>';
    },
    update: function (lt, E, t) {
      E.op('s1title', 1 - U.p(t, 7, 9));
      var typing = (t >= 9.5 && t <= 13.8);
      var tyL = typing ? Math.sin(t * 28) * 9 : 0;
      var tyR = typing ? -Math.sin(t * 28) * 9 : 0;
      E.tr('s1al', 0, tyL, 1, 0);
      E.tr('s1ar', 0, tyR, 1, 0);
      var url = 'www.contohweb.com';
      var n = Math.floor(U.p(t, 9.5, 13.5) * url.length + 0.0001);
      E.txt('s1url', url.substr(0, n));
      E.at('s1caret', 'x', (804 + n * 16.8).toFixed(1));
      E.op('s1caret', t < 14.5 ? (Math.floor(t * 2) % 2 ? 0 : 1) : 0);
      E.op('s1load', U.p(t, 14.5, 15.5));
      E.tr('s1spin', 1010, 535, 1, t * 320);
    }
  };

  /* =============== ADEGAN 2 — Browser & Domain (30–60) =============== */
  S[1] = {
    build: function () {
      return bg() +
        miniWindow(140, 170, 880, 560) +
        R(240, 179, 750, 32, K.cream, 16) +
        '<text x="260" y="203" font-size="28" font-weight="700" class="mono" fill="' + K.ink + '">' +
        '<tspan fill="' + K.sage + '">https://</tspan><tspan fill="' + K.teal + '">www.contohweb.com</tspan><tspan fill="' + K.terracotta + '">/halaman</tspan></text>' +
        T(580, 360, 42, '3 Browser Populer', K.teal) +
        R(250, 410, 190, 190, K.paper, 24, STROKE) + T(345, 515, 32, 'Chrome', K.ink) +
        R(485, 410, 190, 190, K.paper, 24, STROKE) + T(580, 515, 32, 'Firefox', K.ink) +
        R(720, 410, 190, 190, K.paper, 24, STROKE) + T(815, 515, 32, 'Edge', K.ink) +
        '<g id="s2globe" transform="translate(1430 430)">' +
        '<circle r="190" fill="' + K.blue + '" stroke="' + K.ink + '" stroke-width="5"/>' +
        '<ellipse cx="0" cy="0" rx="190" ry="60" fill="none" stroke="' + K.cream + '" stroke-width="3" opacity=".5"/>' +
        '<ellipse id="s2mer" cx="0" cy="0" rx="90" ry="190" fill="none" stroke="' + K.cream + '" stroke-width="3" opacity=".7"/>' +
        '<g id="s2bin" opacity="0">' + R(-210, 220, 420, 74, K.ink, 16) + T(0, 267, 30, '10101100 -> 172.217.14.206', K.mustard, { mono: true }) + '</g></g>';
    },
    update: function (lt, E, t) {
      var phase = ((t * 0.4) % 1);
      E.at('s2mer', 'rx', Math.max(8, Math.abs(Math.sin(phase * Math.PI)) * 190).toFixed(1));
      E.op('s2bin', U.p(t, 50, 52));
    }
  };

  /* =============== ADEGAN 3 — DNS Server (60–90) =============== */
  var DNS_ROWS = [
    ['belajarkode.id', '93.184.216.34'],
    ['tokoku.co.id', '104.18.32.7'],
    ['kampus.ac.id', '203.0.113.25'],
    ['contohweb.com', '172.217.14.206'],
    ['berita.net', '151.101.1.67']
  ];
  S[2] = {
    build: function () {
      var rows = '';
      DNS_ROWS.forEach(function (r, i) {
        var y = 260 + i * 74;
        rows += R(590, y, 640, 62, K.paper, 10) +
          (i === 3 ? R(590, y, 640, 62, K.mustard, 10, 'id="s3hit" opacity="0"') : '') +
          T(615, y + 40, 28, r[0], K.ink, { a: 'start', mono: true }) +
          T(1205, y + 40, 28, r[1], K.teal, { a: 'end', mono: true });
      });
      return bg() + R(0, 820, 1920, 260, K.floor) +
        miniWindow(110, 300, 360, 270) +
        T(290, 410, 30, 'contohweb.com', K.teal, { mono: true }) +
        T(290, 470, 28, '', K.sage, { id: 's3ip', mono: true }) +
        R(550, 170, 720, 500, K.teal, 20) + R(570, 190, 680, 460, K.cream, 14) +
        T(910, 232, 30, 'ARSIP DNS (TTL & CACHE)', K.teal) + rows +
        /* Hanya SATU lengan kiri yang dianimasikan menuju kaca pembesar */
        C.bambang({ x: 1520, y: 740, s: 1.75, mood: 'happy', legs: true, customLeftArm: true }) +
        '<path id="s3arm" d="M1440 600 L1320 500" stroke="' + K.mustard + '" stroke-width="34" stroke-linecap="round" fill="none"/>' +
        '<g id="s3mag">' +
        '<line x1="36" y1="36" x2="96" y2="96" stroke="' + K.ink + '" stroke-width="18" stroke-linecap="round"/>' +
        '<circle r="54" fill="' + K.cream + '" fill-opacity=".4" stroke="' + K.mustard + '" stroke-width="12"/></g>';
    },
    update: function (lt, E, t) {
      var m = U.track(t, [[63, 1280, 460], [70, 960, 340], [76, 920, 513], [82, 920, 513]]);
      E.tr('s3mag', m[0], m[1], 1, 0);
      E.at('s3arm', 'd', 'M1440 600 L' + (m[0] + 92).toFixed(1) + ' ' + (m[1] + 92).toFixed(1));
      E.op('s3hit', U.p(t, 78, 80));
      E.txt('s3ip', t >= 81 ? '172.217.14.206' : '');
    }
  };

  /* =============== ADEGAN 4 — HTTP & HTTPS (90–120) =============== */
  S[3] = {
    build: function () {
      return bg() + R(0, 720, 1920, 100, K.blue) +
        T(960, 150, 48, 'TCP + TLS Handshake & Enkripsi HTTPS', K.teal) +
        miniWindow(70, 440, 260, 210) + T(200, 565, 30, 'Klien', K.ink) +
        R(1580, 410, 240, 310, K.teal, 16) + T(1700, 575, 30, 'Server', K.cream) +
        /* Gerbang HTTPS diperbesar agar proporsional dilewati Dina */
        '<g id="s4gate"><path d="M1080 720 V390 A110 110 0 0 1 1300 390 V720" fill="rgba(143,179,154,0.22)" stroke="' + K.sage + '" stroke-width="18"/>' +
        lock(1190, 250, 1.8, K.sage) + T(1190, 865, 34, 'Gerbang HTTPS', K.teal) + '</g>' +
        '<g id="s4dina">' + C.dina({ box: true, legs: true, s: 1.25 }) +
        R(-120, -290, 240, 54, K.mustard, 18) + T(0, -254, 28, 'GET /halaman', K.ink, { id: 's4lbl', mono: true }) + '</g>';
    },
    update: function (lt, E, t) {
      var x = U.track(t, [[92, 420, 0], [106, 1190, 0], [116, 1460, 0]])[0];
      E.tr('s4dina', x, 645, 1, 0);
      E.txt('s4lbl', x > 1190 ? '#x9!k@7 (Aman)' : 'GET /halaman');
    }
  };

  /* =============== ADEGAN 5 — Web Server & Database (120–150) =============== */
  S[4] = {
    build: function () {
      return bg() + R(0, 780, 1920, 300, K.floor) +
        R(160, 240, 320, 540, K.blue, 20) + T(320, 200, 32, 'Database', K.teal) +
        R(640, 320, 280, 460, K.teal, 18) + T(780, 280, 32, 'Web Server', K.teal) +
        C.agus({ x: 1180, y: 690, s: 1.65, mood: 'happy' }) +
        R(960, 640, 440, 26, K.floor, 8, STROKE) +
        '<g id="s5dina">' + C.dina({ box: true, legs: true, s: 1.45 }) + '</g>';
    },
    update: function (lt, E, t) {
      var dx = U.track(t, [[120, 1780, 0], [126, 1540, 0], [142, 1540, 0], [149, 1780, 0]])[0];
      E.tr('s5dina', dx, 700, 1, 0);
    }
  };

  /* =============== ADEGAN 6 — Kode Status HTTP (150–180) =============== */
  S[5] = {
    build: function () {
      var cards = [
        ['200 OK', K.sage, K.ink, 260],
        ['301 Redirect', K.mustard, K.ink, 720],
        ['404 Not Found', K.terracotta, K.cream, 1180],
        ['500 Error', K.ink, K.terracotta, 1640]
      ];
      var out = bg() + R(0, 780, 1920, 300, K.floor) + T(960, 145, 48, 'Kode Status HTTP', K.teal);
      cards.forEach(function (c, i) {
        out += '<g id="s6c' + i + '" opacity="0" transform="translate(' + c[3] + ' 410)">' +
          R(-180, -110, 360, 220, c[1], 22, STROKE) +
          T(0, 16, 42, c[0], c[2]) + '</g>';
      });
      /* Kabel 404 tersambung ke soket server */
      out += R(1020, 610, 120, 170, K.blue, 14) +
        '<path d="M1140 695 H1220" stroke="' + K.ink + '" stroke-width="14" stroke-linecap="round"/>' +
        '<path d="M1260 695 H1350" stroke="' + K.ink + '" stroke-width="14" stroke-linecap="round"/>' +
        C.agus({ x: 640, y: 760, s: 1.4, mood: 'happy' });
      return out;
    },
    update: function (lt, E, t) {
      for (var i = 0; i < 4; i++) {
        E.op('s6c' + i, U.p(t, 154 + i * 5, 156 + i * 5));
      }
    }
  };

  /* =============== ADEGAN 7 — HTML & CSS (180–210) =============== */
  S[6] = {
    build: function () {
      return bg() + '<defs><clipPath id="s7cp"><rect id="s7clip" x="1060" y="236" width="700" height="0"/></clipPath></defs>' +
        miniWindow(160, 180, 700, 620) + T(510, 208, 28, 'kerangka.html', K.cream, { mono: true }) +
        R(200, 260, 620, 80, K.paper, 12, STROKE) + T(510, 310, 28, '&lt;h1&gt;Selamat Datang!&lt;/h1&gt;', K.ink, { mono: true }) +
        R(200, 370, 620, 80, K.paper, 12, STROKE) + T(510, 420, 28, 'background: #1F6F6B;', K.teal, { mono: true }) +
        miniWindow(1060, 180, 700, 620) + T(1410, 208, 28, 'contohweb.com', K.cream, { mono: true }) +
        '<g clip-path="url(#s7cp)">' + R(1090, 250, 640, 140, K.teal, 14) + T(1410, 332, 40, 'Selamat Datang!', K.cream) +
        R(1090, 420, 300, 280, K.mustard, 16) + R(1430, 420, 300, 280, K.sage, 16) + '</g>' +
        /* Rol cat dibatasi di dalam panel preview kanan (x = 1150..1650) */
        '<g id="s7roll" opacity="0">' + R(-70, -18, 140, 36, K.mustard, 10) + R(-10, 18, 20, 56, K.ink, 6) + '</g>';
    },
    update: function (lt, E, t) {
      var k = U.ease(U.p(t, 195, 206));
      var ry = 250 + k * 440;
      var rx = 1410 + Math.sin(t * 3.5) * 180;
      E.tr('s7roll', rx, ry, 1, 0);
      E.op('s7roll', U.p(t, 195, 196) * (1 - U.p(t, 206, 207)));
      E.at('s7clip', 'height', (k * 470).toFixed(1));
    }
  };

  /* =============== ADEGAN 8 — JavaScript (210–240) =============== */
  S[7] = {
    build: function () {
      return bg() + miniWindow(260, 110, 1400, 740) +
        R(260, 148, 1400, 84, K.floor) +
        T(320, 202, 32, 'contohweb', K.teal, { a: 'start' }) +
        T(1240, 200, 28, 'Produk v', K.ink, { a: 'middle' }) +
        R(320, 270, 740, 460, K.paper, 20) +
        T(690, 370, 46, 'DOM Interaktif', K.teal) +
        '<g id="s8btn" transform="translate(690 480)">' + R(-140, -40, 280, 80, K.mustard, 40) + T(0, 12, 30, 'Klik Aku!', K.ink) + '</g>' +
        /* Kolom kanan terpisah bebas overlap untuk Dropdown, Ikon Petir JS, dan Toast */
        '<g id="s8dd" opacity="0" transform="translate(1140 240)">' + R(0, 0, 260, 160, K.cream, 14, STROKE) + T(130, 62, 28, 'Kelas Web', K.ink) + T(130, 118, 28, 'Materi Grafika', K.ink) + '</g>' +
        '<g id="s8bolt" transform="translate(1480 510)">' + '<path id="s8bp" d="M18 -80 L-44 10 H-8 L-24 84 L48 -14 H10 Z" fill="' + K.floor + '"/>' + '</g>' +
        '<g id="s8toast" opacity="0" transform="translate(690 640)">' + R(-210, -34, 420, 68, K.sage, 34) + T(0, 11, 28, 'DOM berubah tanpa reload!', K.ink) + '</g>' +
        '<g id="s8cur"><path d="M0 0 L0 38 L10 29 L18 46 L25 43 L17 26 L30 26 Z" fill="' + K.ink + '" stroke="' + K.cream + '" stroke-width="3"/></g>';
    },
    update: function (lt, E, t) {
      var cur = U.track(t, [[215, 1400, 650], [220, 1240, 202], [224, 1240, 202], [226, 690, 485], [235, 690, 485]]);
      E.tr('s8cur', cur[0], cur[1], 1, 0);
      /* Dropdown hanya terbuka setelah kursor menyentuh Produk v di t=220 */
      E.op('s8dd', U.p(t, 220.2, 221.2) * (1 - U.p(t, 225, 225.8)));
      /* Klik tombol di t=226 memicu petir & toast */
      var on = t >= 226.5;
      E.at('s8bp', 'fill', on ? K.mustard : K.floor);
      E.op('s8toast', U.p(t, 227, 228));
    }
  };

  /* =============== ADEGAN 9 — Proses Rendering (240–270) =============== */
  S[8] = {
    build: function () {
      return bg() + R(0, 780, 1920, 300, K.floor) +
        C.raka({ x: 340, y: 740, s: 1.65, mood: 'happy', still: true }) +
        R(620, 170, 960, 560, K.ink, 24) + R(650, 200, 900, 490, K.cream, 14) +
        T(1100, 260, 32, 'DOM -> CSSOM -> Layout -> Paint -> Raster', K.teal, { mono: true }) +
        '<g id="s9puz">' + R(760, 350, 180, 120, K.blue, 14) + T(850, 422, 30, 'DOM', K.cream) +
        R(1010, 350, 180, 120, K.mustard, 14) + T(1100, 422, 30, 'CSSOM', K.ink) +
        R(1260, 350, 180, 120, K.sage, 14) + T(1350, 422, 30, 'GPU', K.ink) + '</g>' +
        '<g id="s9gears" opacity="0"><polygon points="' + gear(64, 8) + '" fill="' + K.mustard + '"/></g>' +
        '<g id="s9web" opacity="0">' + R(720, 300, 760, 340, K.teal, 16) + T(1100, 480, 46, 'Website Utuh!', K.cream) + '</g>';
    },
    update: function (lt, E, t) {
      /* Urutan bersih: puzzle hilang dulu sebelum roda gigi berputar, lalu website utuh tampil */
      E.op('s9puz', 1 - U.p(t, 250, 252));
      E.op('s9gears', U.p(t, 252.5, 254) * (1 - U.p(t, 259, 260.5)));
      E.tr('s9gears', 1100, 450, 1, t * 70);
      E.op('s9web', U.p(t, 261, 263));
    }
  };

  /* =============== ADEGAN 10 — Outro (270–300) =============== */
  S[9] = {
    build: function () {
      var names = ['URL', 'DNS', 'HTTPS', 'Server', 'Render'];
      var out = bg(K.teal) + T(960, 210, 58, 'Terima Kasih Sudah Menonton!', K.cream, { w: 800 }) +
        T(960, 290, 34, 'Disusun oleh Tafazzul, Bayu, dan Satria — TRPL 5A', K.mustard);
      names.forEach(function (nm, i) {
        var x = 360 + i * 300;
        out += '<g id="s10n' + i + '" opacity="0" transform="translate(' + x + ' 470)">' +
          R(-105, -60, 210, 120, K.paper, 20) + T(0, 12, 32, nm, K.ink) + '</g>';
      });
      out += '<g id="s10raka" opacity="0">' + C.raka({ x: 960, y: 800, s: 1.25, mood: 'happy', thumb: true }) + '</g>';
      return out;
    },
    update: function (lt, E, t) {
      for (var i = 0; i < 5; i++) {
        E.op('s10n' + i, U.p(t, 271 + i * 2.5, 272.5 + i * 2.5));
      }
      E.op('s10raka', U.p(t, 282, 284));
    }
  };

  A.scenes = S;
})();
