/* Minimal, zero-dependency fast-start ISO BMFF (MP4) muxer for WebCodecs H.264 + AAC.
   Produces standard MP4 files (moov before mdat) compatible with browsers, Windows, macOS, and mobile. */
(function (global) {
  'use strict';

  function MP4Muxer(opts) {
    opts = opts || {};
    this.width = opts.width || 1920;
    this.height = opts.height || 1080;
    this.videoTimescale = 90000;
    this.audioSampleRate = opts.sampleRate || 48000;
    this.audioChannels = opts.numberOfChannels || 2;
    this.audioBitrate = opts.audioBitrate || 128000;

    this.videoConfig = null; /* Uint8Array: AVCDecoderConfigurationRecord (avcC) */
    this.audioConfig = null; /* Uint8Array: AudioSpecificConfig */

    this.videoSamples = [];
    this.audioSamples = [];
    this.mdatChunks = [];
    this.mdatOffset = 0; /* offset relative to start of mdat payload */
  }

  MP4Muxer.prototype.addVideoChunk = function (data, timestampUs, durationUs, isKey, description) {
    var bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (description && !this.videoConfig) {
      this.videoConfig = description instanceof Uint8Array ? new Uint8Array(description) : new Uint8Array(description);
    }
    var durTicks = Math.max(1, Math.round((durationUs * this.videoTimescale) / 1e6));
    this.videoSamples.push({
      offsetInMdat: this.mdatOffset,
      size: bytes.byteLength,
      duration: durTicks,
      isKey: !!isKey
    });
    this.mdatChunks.push(bytes);
    this.mdatOffset += bytes.byteLength;
  };

  MP4Muxer.prototype.addAudioChunk = function (data, timestampUs, durationUs, description) {
    var bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (description && !this.audioConfig) {
      this.audioConfig = description instanceof Uint8Array ? new Uint8Array(description) : new Uint8Array(description);
    }
    var durTicks = Math.max(1, Math.round((durationUs * this.audioSampleRate) / 1e6));
    this.audioSamples.push({
      offsetInMdat: this.mdatOffset,
      size: bytes.byteLength,
      duration: durTicks
    });
    this.mdatChunks.push(bytes);
    this.mdatOffset += bytes.byteLength;
  };

  /* Binary helpers */
  function u32(v) {
    return [(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff];
  }
  function u16(v) {
    return [(v >>> 8) & 0xff, v & 0xff];
  }
  function strBytes(s) {
    var out = new Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
    return out;
  }
  function concat(parts) {
    var total = 0, i, p;
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      total += p.length || p.byteLength || 0;
    }
    var out = new Uint8Array(total);
    var pos = 0;
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      if (p instanceof Uint8Array) {
        out.set(p, pos);
        pos += p.byteLength;
      } else if (Array.isArray(p)) {
        out.set(p, pos);
        pos += p.length;
      }
    }
    return out;
  }
  function box(type, payloadParts) {
    var body = concat(payloadParts);
    var out = new Uint8Array(8 + body.byteLength);
    var dv = new DataView(out.buffer);
    dv.setUint32(0, out.byteLength, false);
    out.set(strBytes(type), 4);
    out.set(body, 8);
    return out;
  }
  function fullBox(type, version, flags, payloadParts) {
    var hdr = [version & 0xff, (flags >>> 16) & 0xff, (flags >>> 8) & 0xff, flags & 0xff];
    return box(type, [hdr].concat(payloadParts));
  }

  function buildStts(samples) {
    var entries = [];
    for (var i = 0; i < samples.length; i++) {
      var d = samples[i].duration;
      if (entries.length && entries[entries.length - 1].delta === d) {
        entries[entries.length - 1].count++;
      } else {
        entries.push({ count: 1, delta: d });
      }
    }
    var buf = new Uint8Array(4 + entries.length * 8);
    var dv = new DataView(buf.buffer);
    dv.setUint32(0, entries.length, false);
    for (var k = 0; k < entries.length; k++) {
      dv.setUint32(4 + k * 8, entries[k].count, false);
      dv.setUint32(8 + k * 8, entries[k].delta, false);
    }
    return fullBox('stts', 0, 0, [buf]);
  }

  function buildStss(samples) {
    var keys = [];
    for (var i = 0; i < samples.length; i++) {
      if (samples[i].isKey) keys.push(i + 1);
    }
    var buf = new Uint8Array(4 + keys.length * 4);
    var dv = new DataView(buf.buffer);
    dv.setUint32(0, keys.length, false);
    for (var k = 0; k < keys.length; k++) {
      dv.setUint32(4 + k * 4, keys[k], false);
    }
    return fullBox('stss', 0, 0, [buf]);
  }

  function buildStscSingleSampleChunks() {
    var buf = new Uint8Array(4 + 12);
    var dv = new DataView(buf.buffer);
    dv.setUint32(0, 1, false);  /* entry_count = 1 */
    dv.setUint32(4, 1, false);  /* first_chunk */
    dv.setUint32(8, 1, false);  /* samples_per_chunk */
    dv.setUint32(12, 1, false); /* sample_description_index */
    return fullBox('stsc', 0, 0, [buf]);
  }

  function buildStsz(samples) {
    var buf = new Uint8Array(8 + samples.length * 4);
    var dv = new DataView(buf.buffer);
    dv.setUint32(0, 0, false); /* variable sample_size */
    dv.setUint32(4, samples.length, false);
    for (var i = 0; i < samples.length; i++) {
      dv.setUint32(8 + i * 4, samples[i].size, false);
    }
    return fullBox('stsz', 0, 0, [buf]);
  }

  function buildStco(samples, baseOffset) {
    var buf = new Uint8Array(4 + samples.length * 4);
    var dv = new DataView(buf.buffer);
    dv.setUint32(0, samples.length, false);
    for (var i = 0; i < samples.length; i++) {
      dv.setUint32(4 + i * 4, baseOffset + samples[i].offsetInMdat, false);
    }
    return fullBox('stco', 0, 0, [buf]);
  }

  function buildDinf() {
    var url = fullBox('url ', 0, 1, []);
    var dref = fullBox('dref', 0, 0, [u32(1), url]);
    return box('dinf', [dref]);
  }

  function unityMatrix() {
    return concat([
      u32(0x00010000), u32(0), u32(0),
      u32(0), u32(0x00010000), u32(0),
      u32(0), u32(0), u32(0x40000000)
    ]);
  }

  function buildMvhd(durationMs, nextTrackId) {
    return fullBox('mvhd', 0, 0, [
      u32(0), u32(0),             /* creation, modification */
      u32(1000),                  /* timescale = 1000 Hz */
      u32(durationMs),            /* duration */
      u32(0x00010000),            /* rate 1.0 */
      u16(0x0100),                /* volume 1.0 */
      new Uint8Array(10),         /* reserved */
      unityMatrix(),
      new Uint8Array(24),         /* pre_defined */
      u32(nextTrackId)
    ]);
  }

  function buildTkhd(trackId, durationMs, width, height, isAudio) {
    return fullBox('tkhd', 0, 3, [
      u32(0), u32(0),             /* creation, modification */
      u32(trackId),
      u32(0),                     /* reserved */
      u32(durationMs),
      new Uint8Array(8),          /* reserved */
      u16(0), u16(0),             /* layer, alternate_group */
      u16(isAudio ? 0x0100 : 0),  /* volume */
      u16(0),                     /* reserved */
      unityMatrix(),
      u32((width || 0) << 16),
      u32((height || 0) << 16)
    ]);
  }

  function buildMdhd(timescale, durationTicks) {
    return fullBox('mdhd', 0, 0, [
      u32(0), u32(0),
      u32(timescale),
      u32(durationTicks),
      u16(0x55c4),                /* 'und' */
      u16(0)
    ]);
  }

  function buildHdlr(handlerType, name) {
    return fullBox('hdlr', 0, 0, [
      u32(0),
      strBytes(handlerType),
      new Uint8Array(12),
      strBytes(name + '\0')
    ]);
  }

  function defaultAudioSpecificConfig(sampleRate, channels) {
    var freqTable = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
    var idx = freqTable.indexOf(sampleRate);
    if (idx < 0) idx = 3; /* 48000 */
    var objType = 2; /* AAC-LC */
    var b0 = ((objType & 0x1f) << 3) | ((idx >> 1) & 0x07);
    var b1 = ((idx & 0x01) << 7) | ((channels & 0x0f) << 3);
    return new Uint8Array([b0, b1]);
  }

  function buildEsds(asc, bitrate) {
    var dsiLen = asc.byteLength;
    var decConfigLen = 13 + 2 + dsiLen; /* 13 fixed + tag(1)+len(1)+dsi */
    var esDescLen = 3 + (2 + decConfigLen) + 3; /* 3 hdr + decConfig + slConfig(3) */
    return fullBox('esds', 0, 0, [
      [0x03, esDescLen],
      u16(2), [0x00],
      [0x04, decConfigLen, 0x40, 0x15, 0x00, 0x00, 0x00],
      u32(bitrate),
      u32(bitrate),
      [0x05, dsiLen],
      asc,
      [0x06, 0x01, 0x02]
    ]);
  }

  MP4Muxer.prototype._buildVideoTrack = function (durationMs, mdatBaseOffset) {
    var totalTicks = 0;
    for (var i = 0; i < this.videoSamples.length; i++) totalTicks += this.videoSamples[i].duration;
    var avcC = box('avcC', [this.videoConfig || new Uint8Array(0)]);
    var avc1 = box('avc1', [
      new Uint8Array(6),          /* reserved */
      u16(1),                     /* data_reference_index */
      new Uint8Array(16),         /* pre_defined + reserved */
      u16(this.width),
      u16(this.height),
      u32(0x00480000),            /* 72 dpi */
      u32(0x00480000),
      u32(0),
      u16(1),                     /* frame_count */
      new Uint8Array(32),         /* compressorname */
      u16(0x0018),                /* depth 24 */
      u16(0xffff),                /* pre_defined -1 */
      avcC
    ]);
    var stsd = fullBox('stsd', 0, 0, [u32(1), avc1]);
    var stbl = box('stbl', [
      stsd,
      buildStts(this.videoSamples),
      buildStss(this.videoSamples),
      buildStscSingleSampleChunks(),
      buildStsz(this.videoSamples),
      buildStco(this.videoSamples, mdatBaseOffset)
    ]);
    var vmhd = fullBox('vmhd', 0, 1, [new Uint8Array(8)]);
    var minf = box('minf', [vmhd, buildDinf(), stbl]);
    var mdia = box('mdia', [
      buildMdhd(this.videoTimescale, totalTicks),
      buildHdlr('vide', 'VideoHandler'),
      minf
    ]);
    return box('trak', [buildTkhd(1, durationMs, this.width, this.height, false), mdia]);
  };

  MP4Muxer.prototype._buildAudioTrack = function (durationMs, mdatBaseOffset) {
    var totalTicks = 0;
    for (var i = 0; i < this.audioSamples.length; i++) totalTicks += this.audioSamples[i].duration;
    var asc = (this.audioConfig && this.audioConfig.byteLength >= 2)
      ? this.audioConfig
      : defaultAudioSpecificConfig(this.audioSampleRate, this.audioChannels);
    var esds = buildEsds(asc, this.audioBitrate);
    var mp4a = box('mp4a', [
      new Uint8Array(6),          /* reserved */
      u16(1),                     /* data_reference_index */
      new Uint8Array(8),          /* reserved */
      u16(this.audioChannels),
      u16(16),                    /* sample size */
      u16(0), u16(0),             /* pre_defined, reserved */
      u32(this.audioSampleRate << 16),
      esds
    ]);
    var stsd = fullBox('stsd', 0, 0, [u32(1), mp4a]);
    var stbl = box('stbl', [
      stsd,
      buildStts(this.audioSamples),
      buildStscSingleSampleChunks(),
      buildStsz(this.audioSamples),
      buildStco(this.audioSamples, mdatBaseOffset)
    ]);
    var smhd = fullBox('smhd', 0, 0, [new Uint8Array(4)]);
    var minf = box('minf', [smhd, buildDinf(), stbl]);
    var mdia = box('mdia', [
      buildMdhd(this.audioSampleRate, totalTicks),
      buildHdlr('soun', 'SoundHandler'),
      minf
    ]);
    return box('trak', [buildTkhd(2, durationMs, 0, 0, true), mdia]);
  };

  MP4Muxer.prototype._buildMoov = function (durationMs, mdatBaseOffset) {
    var hasAudio = this.audioSamples.length > 0;
    var tracks = [this._buildVideoTrack(durationMs, mdatBaseOffset)];
    if (hasAudio) tracks.push(this._buildAudioTrack(durationMs, mdatBaseOffset));
    return box('moov', [buildMvhd(durationMs, hasAudio ? 3 : 2)].concat(tracks));
  };

  MP4Muxer.prototype.finalize = function () {
    var ftyp = box('ftyp', [
      strBytes('isom'),
      u32(512),
      strBytes('isomiso2avc1mp41')
    ]);

    var vidTicks = 0;
    for (var i = 0; i < this.videoSamples.length; i++) vidTicks += this.videoSamples[i].duration;
    var durationMs = Math.max(1, Math.round((vidTicks / this.videoTimescale) * 1000));

    /* Compute moov byte size first with mdatBaseOffset=0, then rebuild with true mdat payload offset */
    var moovMeasure = this._buildMoov(durationMs, 0);
    var mdatDataStart = ftyp.byteLength + moovMeasure.byteLength + 8;
    var moov = this._buildMoov(durationMs, mdatDataStart);

    var mdatHeader = new Uint8Array(8);
    var dv = new DataView(mdatHeader.buffer);
    dv.setUint32(0, 8 + this.mdatOffset, false);
    mdatHeader.set(strBytes('mdat'), 4);

    return new Blob([ftyp, moov, mdatHeader].concat(this.mdatChunks), { type: 'video/mp4' });
  };

  global.MP4Muxer = MP4Muxer;
})(window);

