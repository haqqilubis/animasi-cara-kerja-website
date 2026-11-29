/* Sistem Audio Deterministik:
   - SFX disintesis murni lewat Web Audio API (tanpa file eksternal), dipicu tepat saat t melewati cue
   - BGM marimba hangat (volume 12%) dengan ducking otomatis saat VO aktif
   - Slot Voice Over audio/vo_01.mp3 .. vo_10.mp3 sinkron dengan t
   - Tombol Mute + Slider Volume di #audioSlot, unlock hanya setelah interaksi user */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp;

  /* Daftar cue SFX deterministik (detik 0..300) */
  var CUES = [];
  function addCue(t, kind) { CUES.push({ t: t, kind: kind }); }

  /* Adegan 1: ketikan laptop (9.2..13.4), enter, gulungan peta, 4 bangunan pop, whoosh transisi */
  for (var k = 0; k < 15; k++) addCue(9.2 + k * 0.26, 'type');
  addCue(13.6, 'enter');
  addCue(12.6, 'pop'); addCue(14.0, 'pop'); addCue(15.4, 'pop'); addCue(16.8, 'pop');
  addCue(29.7, 'whoosh');

  /* Adegan 2: 3 mini browser pop, 3 slot URL, biner -> IP, whoosh */
  addCue(30.7, 'pop'); addCue(31.4, 'pop'); addCue(32.1, 'pop');
  addCue(39.6, 'blip'); addCue(41.1, 'blip'); addCue(42.6, 'blip');
  addCue(48.6, 'blip'); addCue(52.1, 'ding');
  addCue(59.7, 'whoosh');

  /* Adegan 3: pesawat kertas + 5 laci lemari DNS + IP ketemu + TTL */
  addCue(60.5, 'whoosh');
  addCue(64.6, 'click'); addCue(67.7, 'click'); addCue(70.8, 'click'); addCue(73.9, 'click'); addCue(77.0, 'click');
  addCue(79.8, 'ding'); addCue(83.2, 'blip');
  addCue(89.7, 'whoosh');

  /* Adegan 4: TCP 3-way + TLS kunci menyatu + enkripsi gerbang */
  addCue(93.9, 'blip'); addCue(95.8, 'blip'); addCue(97.7, 'blip');
  addCue(99.6, 'ding'); addCue(109.5, 'pop');
  addCue(119.7, 'whoosh');

  /* Adegan 5: file statis melompat, query DB, response paket */
  addCue(129.3, 'pop'); addCue(130.4, 'pop'); addCue(131.5, 'pop');
  addCue(134.3, 'blip'); addCue(139.9, 'ding');
  addCue(149.7, 'whoosh');

  /* Adegan 6: Stempel Kode Status HTTP (200, 301, 404, 500) */
  addCue(155.6, 'ding'); addCue(160.6, 'pop'); addCue(165.6, 'buzz'); addCue(170.6, 'buzz');
  addCue(179.7, 'whoosh');

  /* Adegan 7: HTML & CSS typing + rumah + rol cat + flip */
  for (var h = 0; h < 14; h++) addCue(185.2 + h * 0.45, 'type');
  addCue(195.4, 'pop'); addCue(203.6, 'ding');
  addCue(209.7, 'whoosh');

  /* Adegan 8: JS dropdown + klik domino + fetch pesawat */
  addCue(220.0, 'pop'); addCue(225.9, 'click'); addCue(226.2, 'ding'); addCue(232.8, 'blip');
  addCue(239.7, 'whoosh');

  /* Adegan 9: DOM, CSSOM, Render Tree, Layout, Paint, Raster, Composite */
  addCue(243.6, 'pop'); addCue(245.1, 'pop'); addCue(248.6, 'ding');
  addCue(251.3, 'click'); addCue(254.9, 'pop'); addCue(258.9, 'blip'); addCue(263.6, 'ding');
  addCue(269.7, 'whoosh');

  /* Adegan 10: 9 tonggak rute + 3 kartu inti + CDN teaser */
  for (var n = 0; n < 9; n++) addCue(271.0 + n * 1.2, 'blip');
  addCue(284.6, 'pop'); addCue(285.3, 'pop'); addCue(286.0, 'pop');
  addCue(290.1, 'ding');

  CUES.sort(function (a, b) { return a.t - b.t; });

  var ctx = null, masterGain = null, sfxGain = null, bgmGain = null;
  var unlocked = false, muted = false, volume = 0.75;
  var lastT = 0, lastBgmStep = -1;
  var voEls = {}, voDead = {}, activeVoIdx = -1;

  function ensureCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      sfxGain.gain.value = 0.65;
      bgmGain.gain.value = 0.12;
      sfxGain.connect(masterGain);
      bgmGain.connect(masterGain);
      masterGain.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    var c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended' && c.resume) {
      c.resume().catch(function () {});
    }
    unlocked = true;
  }

  function playTone(freq, dur, type, gainVal, slideTo, dest, delaySec) {
    if (!ctx || !unlocked || muted) return;
    var now = ctx.currentTime + (delaySec || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal || 0.18, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(dest || sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function triggerSFX(kind) {
    if (!ctx || !unlocked || muted) return;
    if (kind === 'type') {
      playTone(620 + Math.random() * 140, 0.035, 'triangle', 0.08, 420);
    } else if (kind === 'enter') {
      playTone(220, 0.09, 'triangle', 0.18, 120);
      playTone(520, 0.08, 'sine', 0.12, 660, null, 0.02);
    } else if (kind === 'click') {
      playTone(840, 0.045, 'sine', 0.16, 480);
    } else if (kind === 'pop') {
      playTone(340, 0.09, 'sine', 0.16, 680);
    } else if (kind === 'blip') {
      playTone(587.33, 0.08, 'triangle', 0.12, 783.99);
    } else if (kind === 'ding') {
      playTone(659.25, 0.16, 'sine', 0.14);
      playTone(987.77, 0.24, 'sine', 0.14, null, null, 0.07);
    } else if (kind === 'buzz') {
      playTone(155, 0.22, 'sawtooth', 0.08, 110);
    } else if (kind === 'whoosh') {
      playTone(180, 0.24, 'sine', 0.10, 420);
    }
  }

  /* BGM hangat gaya marimba pentatonik C mayor (sinkron langkah waktu t, volume ~12%) */
  var BGM_NOTES = [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 293.66];
  function updateBGM(t, playing, voActive) {
    if (!ctx || !unlocked || !playing || muted) return;
    var targetBgm = voActive ? 0.045 : 0.12;
    bgmGain.gain.setTargetAtTime(targetBgm, ctx.currentTime, 0.08);
    var step = Math.floor(t * 2.0); /* 120 BPM kedelapan */
    if (step !== lastBgmStep) {
      lastBgmStep = step;
      var note = BGM_NOTES[step % BGM_NOTES.length];
      playTone(note, 0.28, 'sine', 0.35, null, bgmGain);
      if (step % 4 === 0) playTone(note * 0.5, 0.45, 'triangle', 0.22, null, bgmGain);
    }
  }

  /* Slot Voice Over (audio/vo_01.mp3 .. vo_10.mp3) */
  function getVoElement(sceneIdx) {
    var cfg = A.VO_CONFIG;
    if (!cfg || !cfg.enabled || voDead[sceneIdx]) return null;
    if (voEls[sceneIdx]) return voEls[sceneIdx];
    var nn = ('0' + (sceneIdx + 1)).slice(-2);
    var src = (cfg.pattern || 'audio/vo_{nn}.mp3').replace('{nn}', nn);
    var el = new Audio();
    el.preload = 'auto';
    el.addEventListener('error', function () { voDead[sceneIdx] = true; });
    el.src = src;
    voEls[sceneIdx] = el;
    return el;
  }

  function stopAllVO(exceptIdx) {
    Object.keys(voEls).forEach(function (k) {
      if (parseInt(k, 10) !== exceptIdx && voEls[k] && !voEls[k].paused) {
        voEls[k].pause();
      }
    });
  }

  function syncVO(t, playing) {
    var cfg = A.VO_CONFIG;
    if (!cfg || !cfg.enabled || !unlocked) return false;
    var idx = A.sceneAt(t);
    var info = A.sceneInfo[idx];
    var lt = t - info.start;
    var el = getVoElement(idx);
    if (!el || voDead[idx]) {
      stopAllVO(-1);
      return false;
    }
    if (activeVoIdx !== idx) {
      stopAllVO(idx);
      activeVoIdx = idx;
    }
    el.volume = muted ? 0 : volume;
    if (playing) {
      if (Math.abs((el.currentTime || 0) - lt) > 0.35 && el.readyState >= 1) {
        try { el.currentTime = lt; } catch (e) {}
      }
      if (el.paused) el.play().catch(function () { voDead[idx] = true; });
      return !el.paused && !el.ended;
    } else if (!el.paused) {
      el.pause();
    }
    return false;
  }

  function update(t, playing) {
    if (playing && t > lastT && (t - lastT) < 0.35) {
      for (var i = 0; i < CUES.length; i++) {
        if (CUES[i].t > lastT && CUES[i].t <= t) {
          triggerSFX(CUES[i].kind);
        }
      }
    }
    lastT = t;
    var voPlaying = syncVO(t, playing);
    updateBGM(t, playing, voPlaying);
  }

  function onSeek(t, playing) {
    lastT = t;
    lastBgmStep = Math.floor(t * 2.0);
    syncVO(t, playing);
  }

  function onPlayState(playing, t) {
    lastT = t;
    if (playing) unlock();
    syncVO(t, playing);
  }

  /* Pasang kontrol Mute & Slider Volume pada #audioSlot */
  function mountUI() {
    var slot = document.getElementById('audioSlot');
    if (!slot) return;
    var btnMute = document.createElement('button');
    btnMute.id = 'btnMute';
    btnMute.textContent = '🔊 Suara';
    btnMute.title = 'Bisukan / Nyalakan Suara';

    var vol = document.createElement('input');
    vol.id = 'volSlider';
    vol.type = 'range';
    vol.min = '0';
    vol.max = '100';
    vol.value = String(Math.round(volume * 100));
    vol.title = 'Volume Audio';
    vol.setAttribute('aria-label', 'Volume audio');

    btnMute.addEventListener('click', function () {
      unlock();
      muted = !muted;
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.02);
      btnMute.textContent = muted ? '🔇 Bisu' : '🔊 Suara';
      btnMute.classList.toggle('active', muted);
      btnMute.blur();
    });

    vol.addEventListener('input', function () {
      unlock();
      volume = parseInt(vol.value, 10) / 100;
      if (volume > 0 && muted) {
        muted = false;
        btnMute.textContent = '🔊 Suara';
        btnMute.classList.remove('active');
      }
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.02);
    });

    slot.appendChild(btnMute);
    slot.appendChild(vol);
  }

  mountUI();

  A.audio = {
    unlock: unlock,
    update: update,
    onSeek: onSeek,
    onPlayState: onPlayState,
    getCues: function () { return CUES; }
  };
})();
