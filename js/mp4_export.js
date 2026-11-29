/* Ekspor Video MP4 1920x1080 + Audio (H.264 + AAC) deterministik langsung di browser.
   Menggabungkan kanvas WebGL Three.js + label 2D + HUD + kartu kata kunci + subtitle + transisi
   ke kanvas komposit 1920x1080, lalu mengenkode via WebCodecs + MP4Muxer (fast-start). */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp;

  var W = 1920, H = 1080;
  var TONE_MAP = {
    'default':    { bg: 'rgba(250, 245, 234, 0.94)', fg: '#1F2A2E', analogy: '#D2603A' },
    'teal':       { bg: '#1F6F6B', fg: '#FAF5EA', analogy: '#E3A92B' },
    'mustard':    { bg: '#E3A92B', fg: '#1F2A2E', analogy: '#D2603A' },
    'sage':       { bg: '#8FB39A', fg: '#1F2A2E', analogy: '#D2603A' },
    'terracotta': { bg: '#D2603A', fg: '#FAF5EA', analogy: '#D2603A' },
    'ink':        { bg: '#1F2A2E', fg: '#FAF5EA', analogy: '#E3A92B' },
    'blue':       { bg: '#4C6A8A', fg: '#FAF5EA', analogy: '#D2603A' }
  };

  function yieldTurn() {
    return new Promise(function (resolve) { setTimeout(resolve, 0); });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var paragraphs = String(text || '').split('\n');
    var out = [];
    for (var p = 0; p < paragraphs.length; p++) {
      var words = paragraphs[p].split(/\s+/);
      var line = '';
      for (var i = 0; i < words.length; i++) {
        var word = words[i];
        var test = line ? (line + ' ' + word) : word;
        if (ctx.measureText(test).width <= maxWidth || !line) {
          line = test;
        } else {
          out.push(line);
          line = word;
        }
      }
      if (line || paragraphs[p] === '') out.push(line);
    }
    return out;
  }

  function drawLabels(ctx, engine) {
    if (!engine || !engine.getActiveLabels) return;
    var labels = engine.getActiveLabels();
    for (var i = 0; i < labels.length; i++) {
      var L = labels[i];
      if (!L.text || L.op <= 0.01) continue;
      var cls = L.className || '';
      var isMono = cls.indexOf('is-mono') >= 0;
      var isAnalogy = cls.indexOf('is-analogy') >= 0;
      var toneKey = 'default';
      var m = cls.match(/\btone-([a-z]+)\b/);
      if (m && TONE_MAP[m[1]]) toneKey = m[1];
      var pal = TONE_MAP[toneKey];

      var fontFamily = isMono ? '"JetBrains Mono", monospace' : '"Plus Jakarta Sans", system-ui, sans-serif';
      var fontSize = 28;
      var lineH = 35;
      var padX = 22, padY = 10;

      ctx.save();
      ctx.globalAlpha = L.op;
      ctx.translate(L.x, L.y);
      ctx.scale(L.scale, L.scale);

      ctx.font = '700 ' + fontSize + 'px ' + fontFamily;
      var lines = L.text.split('\n');
      var maxLineW = 0;
      for (var li = 0; li < lines.length; li++) {
        var lw = ctx.measureText(lines[li]).width;
        if (li === 0 && isAnalogy) {
          ctx.font = '800 ' + fontSize + 'px ' + fontFamily;
          lw += ctx.measureText('ANALOGI · ').width;
          ctx.font = '700 ' + fontSize + 'px ' + fontFamily;
        }
        if (lw > maxLineW) maxLineW = lw;
      }

      var boxW = Math.max(L.width || 0, Math.ceil(maxLineW + padX * 2));
      var boxH = Math.max(L.height || 0, Math.ceil(lines.length * lineH + padY * 2));
      var bx = -boxW * 0.5;
      var by = -boxH * 0.5;

      /* Bayangan keras diorama (5px 5px 0) */
      ctx.fillStyle = 'rgba(59, 47, 42, 0.22)';
      roundRectPath(ctx, bx + 5, by + 5, boxW, boxH, 12);
      ctx.fill();

      /* Latar + border */
      ctx.fillStyle = pal.bg;
      roundRectPath(ctx, bx, by, boxW, boxH, 12);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1F2A2E';
      ctx.stroke();

      /* Teks */
      ctx.textBaseline = 'middle';
      var totalTextH = lines.length * lineH;
      var startY = -totalTextH * 0.5 + lineH * 0.5;
      for (var k = 0; k < lines.length; k++) {
        var ty = startY + k * lineH;
        if (k === 0 && isAnalogy) {
          ctx.font = '800 ' + fontSize + 'px ' + fontFamily;
          var pre = 'ANALOGI · ';
          var preW = ctx.measureText(pre).width;
          ctx.font = '700 ' + fontSize + 'px ' + fontFamily;
          var restW = ctx.measureText(lines[k]).width;
          var xStart = -(preW + restW) * 0.5;

          ctx.textAlign = 'left';
          ctx.font = '800 ' + fontSize + 'px ' + fontFamily;
          ctx.fillStyle = pal.analogy;
          ctx.fillText(pre, xStart, ty);

          ctx.font = '700 ' + fontSize + 'px ' + fontFamily;
          ctx.fillStyle = pal.fg;
          ctx.fillText(lines[k], xStart + preW, ty);
        } else {
          ctx.textAlign = 'center';
          ctx.font = '700 ' + fontSize + 'px ' + fontFamily;
          ctx.fillStyle = pal.fg;
          ctx.fillText(lines[k], 0, ty);
        }
      }
      ctx.restore();
    }
  }

  function drawJourneyHud(ctx, st) {
    if (!st.hudVisible || st.hudAlpha <= 0.01) return;
    var totalDots = (A.sceneInfo && A.sceneInfo.length) || 10;
    var padX = 18, padY = 10;
    var dotR = 7, dotGap = 8;
    var dotsW = totalDots * (dotR * 2) + (totalDots - 1) * dotGap;
    var labelGap = 16; /* 8px gap + 8px margin-left */

    ctx.save();
    ctx.globalAlpha = st.hudAlpha;
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    var lblW = ctx.measureText(st.hudLabel || '').width;
    var boxW = padX * 2 + dotsW + labelGap + lblW;
    var boxH = 56;
    var bx = 28, by = 24;

    ctx.save();
    ctx.shadowColor = 'rgba(59, 47, 42, 0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(250, 245, 234, 0.94)';
    roundRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(31, 42, 46, 0.18)';
    roundRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.stroke();

    var cy = by + boxH * 0.5;
    for (var k = 0; k < totalDots; k++) {
      var cx = bx + padX + dotR + k * (dotR * 2 + dotGap);
      var isDone = k < st.sceneIdx;
      var isActive = k === st.sceneIdx;
      var r = isActive ? dotR * 1.25 : dotR;
      ctx.save();
      ctx.globalAlpha = st.hudAlpha * (isActive ? 1 : (isDone ? 0.95 : 0.45));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#E3A92B' : (isDone ? '#8FB39A' : '#E4D6BA');
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1F2A2E';
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#1F2A2E';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.hudLabel || '', bx + padX + dotsW + labelGap, cy + 1);
    ctx.restore();
  }

  function drawKeywordCard(ctx, st) {
    if (st.kwAlpha <= 0.01 || !st.kwText) return;
    ctx.save();
    ctx.globalAlpha = st.kwAlpha;
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    var padX = 26, padY = 14, maxContentW = 720 - padX * 2;
    var lines = wrapLines(ctx, st.kwText, maxContentW);
    var lineH = 35.84;
    var maxLineW = 0;
    for (var i = 0; i < lines.length; i++) {
      var w = ctx.measureText(lines[i]).width;
      if (w > maxLineW) maxLineW = w;
    }
    var boxW = Math.min(720, Math.ceil(maxLineW + padX * 2));
    var boxH = Math.ceil(lines.length * lineH + padY * 2);
    var bx = (W - boxW) * 0.5;
    var by = 24;

    ctx.fillStyle = 'rgba(59, 47, 42, 0.22)';
    roundRectPath(ctx, bx + 6, by + 6, boxW, boxH, 14);
    ctx.fill();

    ctx.fillStyle = '#1F6F6B';
    roundRectPath(ctx, bx, by, boxW, boxH, 14);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1F2A2E';
    ctx.stroke();

    ctx.fillStyle = '#FAF5EA';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var k = 0; k < lines.length; k++) {
      ctx.fillText(lines[k], W * 0.5, by + padY + lineH * (k + 0.5));
    }
    ctx.restore();
  }

  function drawSubtitle(ctx, st) {
    if (!st.subText) return;
    ctx.save();
    ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif';
    var padX = 34, padY = 14, maxContentW = 1480 - padX * 2;
    var lines = wrapLines(ctx, st.subText, maxContentW);
    var lineH = 47.52;
    var maxLineW = 0;
    for (var i = 0; i < lines.length; i++) {
      var w = ctx.measureText(lines[i]).width;
      if (w > maxLineW) maxLineW = w;
    }
    var boxW = Math.min(1480, Math.ceil(maxLineW + padX * 2));
    var boxH = Math.ceil(lines.length * lineH + padY * 2);
    var bx = (W - boxW) * 0.5;
    var by = H - 28 - boxH;

    ctx.save();
    ctx.shadowColor = 'rgba(59, 47, 42, 0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = 'rgba(31, 42, 46, 0.9)';
    roundRectPath(ctx, bx, by, boxW, boxH, 16);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(228, 214, 186, 0.35)';
    roundRectPath(ctx, bx, by, boxW, boxH, 16);
    ctx.stroke();

    ctx.fillStyle = '#FAF5EA';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var k = 0; k < lines.length; k++) {
      ctx.fillText(lines[k], W * 0.5, by + padY + lineH * (k + 0.5));
    }
    ctx.restore();
  }

  function drawTransition(ctx, engine, t) {
    if (!engine || !engine.getTransitionState) return;
    var tr = engine.getTransitionState(t);
    if (!tr) return;

    if (tr.type === 'iris') {
      ctx.save();
      ctx.fillStyle = '#1F2A2E';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      if (tr.irisRadius > 0.5) {
        ctx.arc(W * 0.5, H * 0.5, tr.irisRadius, 0, Math.PI * 2, true);
      }
      ctx.fill('evenodd');
      ctx.restore();
    } else if (tr.type === 'whip-pan') {
      ctx.save();
      ctx.translate(W * 0.5 + tr.whipTx, H * 0.5);
      ctx.transform(1, 0, Math.tan(-8 * Math.PI / 180), 1, 0, 0);
      ctx.fillStyle = '#E4D6BA';
      ctx.fillRect(-1260, -580, 2520, 1160);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = tr.zoomAlpha;
      ctx.fillStyle = '#F3EAD8';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawCompositeFrame(ctx, glCanvas, engine, t) {
    if (engine && engine.hasWebGL && glCanvas) {
      ctx.drawImage(glCanvas, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#F3EAD8';
      ctx.fillRect(0, 0, W, H);
    }
    var st = A.getStageState ? A.getStageState() : {
      t: t, sceneIdx: A.sceneAt(t), subText: '', kwText: '', kwAlpha: 0, hudVisible: false, hudAlpha: 0, hudLabel: ''
    };
    drawLabels(ctx, engine);
    drawJourneyHud(ctx, st);
    drawKeywordCard(ctx, st);
    drawSubtitle(ctx, st);
    drawTransition(ctx, engine, t);
  }

  async function pickVideoConfig(fps, bitrate) {
    var codecs = ['avc1.42002a', 'avc1.4d002a', 'avc1.420028', 'avc1.640028'];
    for (var i = 0; i < codecs.length; i++) {
      var cfg = {
        codec: codecs[i],
        width: W,
        height: H,
        bitrate: bitrate,
        framerate: fps,
        avc: { format: 'avc' }
      };
      try {
        var res = await VideoEncoder.isConfigSupported(cfg);
        if (res && res.supported) return cfg;
      } catch (e) {}
    }
    return null;
  }

  async function encodeAudioBuffer(audioBuffer, muxer, bitrate) {
    var sampleRate = audioBuffer.sampleRate;
    var channels = Math.min(2, audioBuffer.numberOfChannels);
    var cfg = {
      codec: 'mp4a.40.2',
      sampleRate: sampleRate,
      numberOfChannels: channels,
      bitrate: bitrate
    };
    var sup = await AudioEncoder.isConfigSupported(cfg);
    if (!sup || !sup.supported) {
      throw new Error('Codec audio AAC (mp4a.40.2) tidak didukung browser ini.');
    }

    var encoderError = null;
    var encoder = new AudioEncoder({
      output: function (chunk, meta) {
        var buf = new Uint8Array(chunk.byteLength);
        chunk.copyTo(buf);
        var desc = meta && meta.decoderConfig && meta.decoderConfig.description ? meta.decoderConfig.description : null;
        muxer.addAudioChunk(buf, chunk.timestamp, chunk.duration || Math.round((1024 / sampleRate) * 1e6), desc);
      },
      error: function (err) { encoderError = err; }
    });
    encoder.configure(cfg);

    var ch0 = audioBuffer.getChannelData(0);
    var ch1 = channels > 1 ? audioBuffer.getChannelData(1) : ch0;
    var totalSamples = audioBuffer.length;
    var blockFrames = 4096;

    for (var offset = 0; offset < totalSamples; offset += blockFrames) {
      if (encoderError) throw encoderError;
      var count = Math.min(blockFrames, totalSamples - offset);
      var planar = new Float32Array(count * channels);
      planar.set(ch0.subarray(offset, offset + count), 0);
      if (channels > 1) planar.set(ch1.subarray(offset, offset + count), count);

      var data = new AudioData({
        format: 'f32-planar',
        sampleRate: sampleRate,
        numberOfFrames: count,
        numberOfChannels: channels,
        timestamp: Math.round((offset / sampleRate) * 1e6),
        data: planar
      });
      encoder.encode(data);
      data.close();

      if (encoder.encodeQueueSize > 16) {
        while (encoder.encodeQueueSize > 8 && !encoderError) await yieldTurn();
      }
    }

    await encoder.flush();
    encoder.close();
    if (encoderError) throw encoderError;
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'cara-kerja-website.mp4';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  var exporting = false;
  var cancelRequested = false;

  async function exportMP4(opts) {
    opts = opts || {};
    if (exporting) return null;
    if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined' || typeof window.MP4Muxer !== 'function') {
      throw new Error('Browser ini belum mendukung WebCodecs MP4 (gunakan Google Chrome atau Microsoft Edge versi terbaru).');
    }

    exporting = true;
    cancelRequested = false;

    var fps = opts.fps || 30;
    var startSec = opts.startSec || 0;
    var endSec = opts.endSec != null ? opts.endSec : A.TOTAL;
    var dur = Math.max(0.2, endSec - startSec);
    var videoBitrate = opts.videoBitrate || 6000000;
    var audioBitrate = opts.audioBitrate || 128000;
    var onProgress = opts.onProgress || function () {};

    var prevTime = A.getTime ? A.getTime() : 0;
    if (A.setPlay) A.setPlay(false);

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      onProgress(0.01, 'Merender audio (SFX & BGM)...');
      await yieldTurn();
      var audioBuffer = await A.audio.renderOffline(dur, { sampleRate: 48000, startSec: startSec });
      if (cancelRequested) throw new Error('Dibatalkan');

      var videoCfg = await pickVideoConfig(fps, videoBitrate);
      if (!videoCfg) {
        throw new Error('Codec video H.264 (avc1) 1080p tidak didukung perangkat ini.');
      }

      var muxer = new window.MP4Muxer({
        width: W,
        height: H,
        sampleRate: audioBuffer.sampleRate,
        numberOfChannels: Math.min(2, audioBuffer.numberOfChannels),
        audioBitrate: audioBitrate
      });

      onProgress(0.04, 'Mengenkode audio AAC...');
      await encodeAudioBuffer(audioBuffer, muxer, audioBitrate);
      if (cancelRequested) throw new Error('Dibatalkan');

      var compCanvas = document.createElement('canvas');
      compCanvas.width = W;
      compCanvas.height = H;
      var compCtx = compCanvas.getContext('2d', { alpha: false });
      var glCanvas = document.getElementById('glCanvas');

      var encoderError = null;
      var frameDurUs = Math.round(1e6 / fps);
      var videoEncoder = new VideoEncoder({
        output: function (chunk, meta) {
          var buf = new Uint8Array(chunk.byteLength);
          chunk.copyTo(buf);
          var desc = meta && meta.decoderConfig && meta.decoderConfig.description ? meta.decoderConfig.description : null;
          muxer.addVideoChunk(buf, chunk.timestamp, chunk.duration || frameDurUs, chunk.type === 'key', desc);
        },
        error: function (err) { encoderError = err; }
      });
      videoEncoder.configure(videoCfg);

      var totalFrames = Math.round(dur * fps);
      var t0 = performance.now();

      for (var f = 0; f < totalFrames; f++) {
        if (cancelRequested) {
          try { videoEncoder.close(); } catch (e) {}
          throw new Error('Dibatalkan');
        }
        if (encoderError) throw encoderError;

        var sec = startSec + f / fps;
        if (sec > A.TOTAL) sec = A.TOTAL;
        if (window.__renderAt) {
          window.__renderAt(sec);
        } else if (A.setTime) {
          A.setTime(sec);
        }

        drawCompositeFrame(compCtx, glCanvas, A.engine, sec);

        var vf = new VideoFrame(compCanvas, {
          timestamp: Math.round((f / fps) * 1e6),
          duration: frameDurUs
        });
        videoEncoder.encode(vf, { keyFrame: (f % (fps * 2)) === 0 });
        vf.close();

        while (videoEncoder.encodeQueueSize > 8 && !encoderError && !cancelRequested) {
          await yieldTurn();
        }
        if ((f % 4) === 0 || f === totalFrames - 1) {
          var frac = 0.05 + 0.92 * ((f + 1) / totalFrames);
          var elapsed = (performance.now() - t0) / 1000;
          var eta = f > 10 ? Math.max(0, Math.round((elapsed / (f + 1)) * (totalFrames - f - 1))) : null;
          var etaTxt = eta != null ? (' · ~' + eta + ' dtk lagi') : '';
          onProgress(frac, 'Merender frame ' + (f + 1) + '/' + totalFrames + ' (' + Math.round(((f + 1) / totalFrames) * 100) + '%)' + etaTxt);
          await yieldTurn();
        }
      }

      onProgress(0.98, 'Menyusun file MP4...');
      await videoEncoder.flush();
      videoEncoder.close();
      if (encoderError) throw encoderError;

      var blob = muxer.finalize();
      onProgress(1, 'Selesai! Mengunduh MP4...');
      if (opts.autoDownload !== false) {
        triggerDownload(blob, opts.filename || 'cara-kerja-website.mp4');
      }
      return blob;
    } finally {
      exporting = false;
      if (A.setTime) A.setTime(prevTime);
    }
  }

  function mountExportUI() {
    var btn = document.getElementById('btnDownloadMp4');
    var statusEl = document.getElementById('exportStatus');
    var barEl = document.getElementById('exportBar');
    var lblEl = document.getElementById('exportLabel');
    var cancelBtn = document.getElementById('btnCancelExport');
    if (!btn) return;

    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        cancelRequested = true;
        if (lblEl) lblEl.textContent = 'Membatalkan...';
      });
    }

    btn.addEventListener('click', async function () {
      if (exporting) return;
      btn.disabled = true;
      if (statusEl) {
        statusEl.style.display = 'flex';
        window.dispatchEvent(new Event('resize'));
      }
      if (barEl) barEl.style.width = '0%';
      if (lblEl) lblEl.textContent = 'Menyiapkan render MP4...';

      try {
        await exportMP4({
          fps: 30,
          onProgress: function (frac, msg) {
            if (barEl) barEl.style.width = Math.round(frac * 100) + '%';
            if (lblEl) lblEl.textContent = msg;
          }
        });
        setTimeout(function () {
          if (!exporting && statusEl) {
            statusEl.style.display = 'none';
            window.dispatchEvent(new Event('resize'));
          }
        }, 3000);
      } catch (err) {
        if (err && err.message === 'Dibatalkan') {
          if (lblEl) lblEl.textContent = 'Render dibatalkan.';
          setTimeout(function () {
            if (!exporting && statusEl) {
              statusEl.style.display = 'none';
              window.dispatchEvent(new Event('resize'));
            }
          }, 1500);
        } else {
          if (lblEl) lblEl.textContent = 'Gagal: ' + (err && err.message ? err.message : String(err));
        }
      } finally {
        btn.disabled = false;
        btn.blur();
      }
    });
  }

  mountExportUI();
  A.exportMP4 = exportMP4;
})();

