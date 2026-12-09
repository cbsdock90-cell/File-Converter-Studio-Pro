/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Core Utilities, Encoders, Capabilities & FFmpeg
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  // ---- Mode Detection ----
  FCSP.isLocalMode = (window.location.protocol === 'file:');
  FCSP.isHostingMode = (window.location.protocol === 'http:' || window.location.protocol === 'https:');

  // ---- Object URL Manager (Memory Cleanup) ----
  var activeUrls = new Set();
  FCSP.URLManager = {
    create: function (blob) {
      var u = URL.createObjectURL(blob);
      activeUrls.add(u);
      return u;
    },
    revoke: function (url) {
      if (url && activeUrls.has(url)) {
        try { URL.revokeObjectURL(url); } catch (e) {}
        activeUrls.delete(url);
      }
    },
    revokeAll: function () {
      activeUrls.forEach(function (u) {
        try { URL.revokeObjectURL(u); } catch (e) {}
      });
      activeUrls.clear();
    }
  };
  window.addEventListener('beforeunload', function () { FCSP.URLManager.revokeAll(); });

  // ---- Formatting Helpers ----
  FCSP.formatBytes = function (bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    var k = 1024;
    var sizes = ['B', 'KB', 'MB', 'GB'];
    var i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
    return (bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 2) + ' ' + sizes[i];
  };

  FCSP.formatDuration = function (sec) {
    if (!isFinite(sec) || sec < 0) return '00:00';
    sec = Math.floor(sec);
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return h > 0 ? pad(h) + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  };

  FCSP.formatDate = function (ts) {
    try {
      return new Date(ts).toLocaleString();
    } catch (e) {
      return '' + ts;
    }
  };

  FCSP.getExt = function (name) {
    if (!name || name.indexOf('.') === -1) return '';
    return name.split('.').pop().toLowerCase();
  };

  FCSP.getBaseName = function (name) {
    if (!name) return 'file';
    var idx = name.lastIndexOf('.');
    return idx > 0 ? name.slice(0, idx) : name;
  };

  // ---- Security & Sanitization ----
  FCSP.sanitizeFileName = function (name) {
    if (!name) return 'output';
    return String(name)
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
      .replace(/\.\.+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .trim()
      .slice(0, 180) || 'output';
  };

  FCSP.escapeHtml = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  FCSP.sanitizeSVG = function (svgText) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(svgText, 'image/svg+xml');
    var badTags = ['script', 'foreignobject', 'iframe', 'object', 'embed', 'link'];
    badTags.forEach(function (tag) {
      var els = doc.getElementsByTagName(tag);
      while (els.length > 0) {
        els[0].parentNode.removeChild(els[0]);
      }
    });
    var all = doc.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++) {
      var attrs = Array.prototype.slice.call(all[i].attributes);
      for (var j = 0; j < attrs.length; j++) {
        var an = attrs[j].name.toLowerCase();
        var av = (attrs[j].value || '').trim().toLowerCase();
        if (an.indexOf('on') === 0 || av.indexOf('javascript:') === 0 || av.indexOf('data:text/html') === 0) {
          all[i].removeAttribute(attrs[j].name);
        }
      }
    }
    return new XMLSerializer().serializeToString(doc.documentElement);
  };

  FCSP.validateFile = function (file, maxMB) {
    maxMB = maxMB || 500;
    if (!file || !file.name) return { ok: false, error: 'File tidak valid.' };
    if (file.size === 0) return { ok: false, error: 'File kosong (0 bytes).' };
    if (file.size > maxMB * 1024 * 1024) {
      return { ok: false, error: 'Ukuran file melebihi batas aman browser (' + maxMB + ' MB).' };
    }
    return { ok: true };
  };

  // ---- Download Helper ----
  FCSP.downloadBlob = function (blob, filename) {
    var safe = FCSP.sanitizeFileName(filename);
    if (typeof global.saveAs === 'function') {
      global.saveAs(blob, safe);
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = safe;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  };

  // ---- Toast Notifications ----
  FCSP.toast = function (message, type, duration) {
    type = type || 'info';
    duration = duration || 3800;
    var container = document.getElementById('toastContainer');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = '<div style="flex:1">' + FCSP.escapeHtml(message) + '</div>' +
      '<button class="btn btn-ghost btn-sm" style="padding:0 4px;font-size:16px;line-height:1" aria-label="Tutup">&times;</button>';
    el.querySelector('button').onclick = function () { el.remove(); };
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.remove();
    }, duration);
  };

  // ---- Modal Dialog ----
  FCSP.showModal = function (title, bodyHtml, footerHtml) {
    var modal = document.getElementById('globalModal');
    document.getElementById('modalTitle').textContent = title || 'Info';
    document.getElementById('modalBody').innerHTML = bodyHtml || '';
    var footer = document.getElementById('modalFooter');
    if (footerHtml) {
      footer.innerHTML = footerHtml;
    } else {
      footer.innerHTML = '<button class="btn btn-secondary" onclick="FCSP.closeModal()">Tutup</button>';
    }
    modal.classList.add('open');
  };

  FCSP.closeModal = function () {
    var modal = document.getElementById('globalModal');
    if (modal) modal.classList.remove('open');
  };

  // ---- Capability Detection ----
  function testCanvasMime(mime) {
    try {
      var c = document.createElement('canvas');
      c.width = 2; c.height = 2;
      return c.toDataURL(mime).indexOf('data:' + mime) === 0;
    } catch (e) {
      return false;
    }
  }

  FCSP.Capabilities = {
    detect: function () {
      var webpEnc = testCanvasMime('image/webp');
      var avifEnc = testCanvasMime('image/avif');
      var hasWasm = typeof WebAssembly === 'object';
      var hasWorkers = typeof Worker === 'function';
      var hasWebAudio = !!(window.AudioContext || window.webkitAudioContext);
      var hasWebCodecs = typeof VideoEncoder === 'function';
      var hasMediaRecorder = typeof MediaRecorder === 'function';
      var hasJSZip = typeof global.JSZip === 'function';
      var hasJsPDF = !!(global.jspdf && global.jspdf.jsPDF);
      var hasHeic = (typeof global.HeicTo === 'function') || (typeof global.heic2any === 'function');
      var hasUtif = typeof global.UTIF === 'object';
      var hasGif = typeof global.GIF === 'function';
      var hasPiexif = typeof global.piexif === 'object';
      var hasLame = typeof global.lamejs === 'object';
      var hasFFmpegLib = !!(global.FFmpegWASM && global.FFmpegWASM.FFmpeg);
      var ffmpegUsable = FCSP.isHostingMode && hasWasm && hasWorkers && hasFFmpegLib;

      var mrWebmVp9 = hasMediaRecorder && MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus');
      var mrWebmVp8 = hasMediaRecorder && MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus');
      var mrMp4 = hasMediaRecorder && MediaRecorder.isTypeSupported('video/mp4');

      return {
        mode: FCSP.isHostingMode ? 'Hosting Mode (HTTP/HTTPS)' : 'Local File Mode (file://)',
        isHosting: FCSP.isHostingMode,
        canvas: true,
        imageEncoders: {
          jpg: true, jpeg: true, png: true, webp: webpEnc, avif: avifEnc,
          bmp: true, ico: true, tga: true, tiff: hasUtif, gif: hasGif, svg: true
        },
        imageDecoders: {
          jpg: true, jpeg: true, png: true, webp: true, bmp: true, gif: true,
          ico: true, svg: true, avif: avifEnc, heic: hasHeic, heif: hasHeic,
          tiff: hasUtif, tga: true
        },
        ffmpegUsable: ffmpegUsable,
        ffmpegLoaded: !!(FCSP.FFmpeg && FCSP.FFmpeg.loaded),
        webAudio: hasWebAudio,
        webCodecs: hasWebCodecs,
        mediaRecorder: hasMediaRecorder,
        mrWebmVp9: mrWebmVp9,
        mrWebmVp8: mrWebmVp8,
        mrMp4: mrMp4,
        jszip: hasJSZip,
        jspdf: hasJsPDF,
        heic: hasHeic,
        utif: hasUtif,
        gif: hasGif,
        piexif: hasPiexif,
        lame: hasLame,
        serviceWorker: ('serviceWorker' in navigator) && FCSP.isHostingMode
      };
    }
  };

  // ---- Real Binary Image Encoders (BMP, ICO, TGA) + DPI Metadata Injector ----
  FCSP.ImageBinary = {
    encodeBMP: function (imageData) {
      var w = imageData.width, h = imageData.height, d = imageData.data;
      var rowSize = Math.floor((24 * w + 31) / 32) * 4;
      var pixelArraySize = rowSize * h;
      var fileSize = 54 + pixelArraySize;
      var buf = new ArrayBuffer(fileSize);
      var view = new DataView(buf);
      // BITMAPFILEHEADER
      view.setUint8(0, 0x42); view.setUint8(1, 0x4D); // BM
      view.setUint32(2, fileSize, true);
      view.setUint32(10, 54, true);
      // BITMAPINFOHEADER
      view.setUint32(14, 40, true);
      view.setInt32(18, w, true);
      view.setInt32(22, h, true);
      view.setUint16(26, 1, true);
      view.setUint16(28, 24, true);
      view.setUint32(34, pixelArraySize, true);
      view.setInt32(38, 2835, true); // 72 DPI
      view.setInt32(42, 2835, true);
      var bytes = new Uint8Array(buf);
      for (var y = 0; y < h; y++) {
        var srcY = h - 1 - y;
        var rowOff = 54 + y * rowSize;
        for (var x = 0; x < w; x++) {
          var si = (srcY * w + x) * 4;
          var di = rowOff + x * 3;
          bytes[di] = d[si + 2];     // B
          bytes[di + 1] = d[si + 1]; // G
          bytes[di + 2] = d[si];     // R
        }
      }
      return new Blob([buf], { type: 'image/bmp' });
    },

    encodeICO: function (pngBlob, width, height) {
      return pngBlob.arrayBuffer().then(function (pngBuf) {
        var pngBytes = new Uint8Array(pngBuf);
        var buf = new ArrayBuffer(22 + pngBytes.length);
        var view = new DataView(buf);
        // ICONDIR
        view.setUint16(0, 0, true);
        view.setUint16(2, 1, true); // 1 = ICO
        view.setUint16(4, 1, true); // 1 image
        // ICONDIRENTRY
        view.setUint8(6, width >= 256 ? 0 : width);
        view.setUint8(7, height >= 256 ? 0 : height);
        view.setUint8(8, 0);
        view.setUint8(9, 0);
        view.setUint16(10, 1, true);
        view.setUint16(12, 32, true);
        view.setUint32(14, pngBytes.length, true);
        view.setUint32(18, 22, true);
        new Uint8Array(buf, 22).set(pngBytes);
        return new Blob([buf], { type: 'image/x-icon' });
      });
    },

    encodeTGA: function (imageData) {
      var w = imageData.width, h = imageData.height, d = imageData.data;
      var buf = new ArrayBuffer(18 + w * h * 4);
      var view = new DataView(buf);
      view.setUint8(2, 2); // uncompressed true-color
      view.setUint16(12, w, true);
      view.setUint16(14, h, true);
      view.setUint8(16, 32); // 32 bpp BGRA
      view.setUint8(17, 0x28); // top-left origin + 8-bit alpha
      var out = new Uint8Array(buf, 18);
      for (var i = 0; i < w * h; i++) {
        var p = i * 4;
        out[p] = d[p + 2];
        out[p + 1] = d[p + 1];
        out[p + 2] = d[p];
        out[p + 3] = d[p + 3];
      }
      return new Blob([buf], { type: 'image/x-tga' });
    },

    decodeTGA: function (arrayBuffer) {
      var view = new DataView(arrayBuffer);
      var bytes = new Uint8Array(arrayBuffer);
      var idLen = view.getUint8(0);
      var imageType = view.getUint8(2);
      var w = view.getUint16(12, true);
      var h = view.getUint16(14, true);
      var bpp = view.getUint8(16);
      var desc = view.getUint8(17);
      if (imageType !== 2 || (bpp !== 24 && bpp !== 32)) {
        throw new Error('Hanya TGA uncompressed 24/32-bit yang didukung secara lokal.');
      }
      var offset = 18 + idLen;
      var topOrigin = (desc & 0x20) !== 0;
      var rgba = new Uint8ClampedArray(w * h * 4);
      var step = bpp / 8;
      for (var y = 0; y < h; y++) {
        var dy = topOrigin ? y : (h - 1 - y);
        for (var x = 0; x < w; x++) {
          var si = offset + (y * w + x) * step;
          var di = (dy * w + x) * 4;
          rgba[di] = bytes[si + 2];
          rgba[di + 1] = bytes[si + 1];
          rgba[di + 2] = bytes[si];
          rgba[di + 3] = step === 4 ? bytes[si + 3] : 255;
        }
      }
      return new ImageData(rgba, w, h);
    },

    // Inject real DPI into PNG (pHYs chunk) or JPEG (JFIF APP0)
    injectDPI: function (blob, format, dpi) {
      dpi = parseInt(dpi, 10);
      if (!dpi || dpi <= 0) return Promise.resolve(blob);
      if (format === 'jpg' || format === 'jpeg') {
        return blob.arrayBuffer().then(function (ab) {
          var u8 = new Uint8Array(ab);
          // Check JFIF APP0 header at byte 2..17
          if (u8[0] === 0xFF && u8[1] === 0xD8 && u8[2] === 0xFF && u8[3] === 0xE0 &&
              u8[6] === 0x4A && u8[7] === 0x46 && u8[8] === 0x49 && u8[9] === 0x46) {
            u8[13] = 1; // units: dots per inch
            u8[14] = (dpi >> 8) & 0xFF;
            u8[15] = dpi & 0xFF;
            u8[16] = (dpi >> 8) & 0xFF;
            u8[17] = dpi & 0xFF;
            return new Blob([u8], { type: 'image/jpeg' });
          }
          return blob;
        });
      }
      if (format === 'png') {
        return blob.arrayBuffer().then(function (ab) {
          var u8 = new Uint8Array(ab);
          var ppm = Math.round(dpi / 0.0254);
          var chunk = new Uint8Array(21);
          var dv = new DataView(chunk.buffer);
          dv.setUint32(0, 9); // length
          chunk[4] = 112; chunk[5] = 72; chunk[6] = 89; chunk[7] = 115; // pHYs
          dv.setUint32(8, ppm);
          dv.setUint32(12, ppm);
          chunk[16] = 1; // meter
          dv.setUint32(17, crc32(chunk.subarray(4, 17)));
          // Insert right after IHDR (8 + 25 = 33)
          var out = new Uint8Array(u8.length + chunk.length);
          out.set(u8.subarray(0, 33), 0);
          out.set(chunk, 33);
          out.set(u8.subarray(33), 33 + chunk.length);
          return new Blob([out], { type: 'image/png' });
        });
      }
      return Promise.resolve(blob);
    }
  };

  // CRC32 for PNG pHYs chunk
  var crcTable = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  // ---- Real WAV & MP3 (LAME) Audio Encoders (Works in Local File Mode & Hosting Mode!) ----
  FCSP.AudioBinary = {
    encodeWAV: function (audioBuffer) {
      var numCh = audioBuffer.numberOfChannels;
      var sampleRate = audioBuffer.sampleRate;
      var length = audioBuffer.length * numCh * 2;
      var buf = new ArrayBuffer(44 + length);
      var view = new DataView(buf);
      var writeStr = function (off, s) { for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
      writeStr(0, 'RIFF');
      view.setUint32(4, 36 + length, true);
      writeStr(8, 'WAVE');
      writeStr(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true); // PCM
      view.setUint16(22, numCh, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * numCh * 2, true);
      view.setUint16(32, numCh * 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, 'data');
      view.setUint32(40, length, true);
      var offset = 44;
      var channels = [];
      for (var c = 0; c < numCh; c++) channels.push(audioBuffer.getChannelData(c));
      for (var i = 0; i < audioBuffer.length; i++) {
        for (var ch = 0; ch < numCh; ch++) {
          var s = Math.max(-1, Math.min(1, channels[ch][i]));
          view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
          offset += 2;
        }
      }
      return new Blob([buf], { type: 'audio/wav' });
    },

    encodeMP3: function (audioBuffer, bitrateKbps, onProgress) {
      if (typeof global.lamejs !== 'object') {
        throw new Error('Library lamejs tidak ditemukan.');
      }
      var numCh = Math.min(2, audioBuffer.numberOfChannels);
      var sampleRate = audioBuffer.sampleRate;
      var mp3enc = new global.lamejs.Mp3Encoder(numCh, sampleRate, bitrateKbps || 192);
      var left = floatTo16BitPCM(audioBuffer.getChannelData(0));
      var right = numCh > 1 ? floatTo16BitPCM(audioBuffer.getChannelData(1)) : left;
      var blockSize = 1152;
      var mp3Data = [];
      for (var i = 0; i < left.length; i += blockSize) {
        var lChunk = left.subarray(i, i + blockSize);
        var rChunk = right.subarray(i, i + blockSize);
        var mp3buf = numCh === 2 ? mp3enc.encodeBuffer(lChunk, rChunk) : mp3enc.encodeBuffer(lChunk);
        if (mp3buf.length > 0) mp3Data.push(mp3buf);
        if (onProgress && (i % (blockSize * 40) === 0)) {
          onProgress(Math.min(99, Math.round((i / left.length) * 100)));
        }
      }
      var endBuf = mp3enc.flush();
      if (endBuf.length > 0) mp3Data.push(endBuf);
      if (onProgress) onProgress(100);
      return new Blob(mp3Data, { type: 'audio/mpeg' });
    }
  };

  function floatTo16BitPCM(input) {
    var out = new Int16Array(input.length);
    for (var i = 0; i < input.length; i++) {
      var s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return out;
  }

  // ---- FFmpeg.wasm Local Single-Thread Engine (Hosting Mode) ----
  FCSP.FFmpeg = {
    instance: null,
    loaded: false,
    loadingPromise: null,
    activeJob: false,

    ensureLoaded: function (onLog, onProgress) {
      var self = this;
      if (!FCSP.isHostingMode) {
        return Promise.reject(new Error(
          'FFmpeg.wasm memerlukan Hosting Mode (HTTP/HTTPS atau localhost). ' +
          'Saat dibuka melalui file:// (Local File Mode), browser memblokir Web Worker & WebAssembly lokal demi keamanan. ' +
          'Upload folder aplikasi ke cPanel/public_html atau jalankan lewat server lokal HTTP untuk mengaktifkan seluruh fitur Video & Audio FFmpeg.'
        ));
      }
      if (self.loaded && self.instance) return Promise.resolve(self.instance);
      if (self.loadingPromise) return self.loadingPromise;

      if (!global.FFmpegWASM || !global.FFmpegWASM.FFmpeg) {
        return Promise.reject(new Error('Library lokal libs/ffmpeg/ffmpeg.js belum termuat.'));
      }

      self.loadingPromise = (async function () {
        var ffmpeg = new global.FFmpegWASM.FFmpeg();
        if (onLog) ffmpeg.on('log', function (ev) { onLog(ev.message); });
        if (onProgress) ffmpeg.on('progress', function (ev) { onProgress(ev.progress, ev.time); });
        var coreURL = new URL('libs/ffmpeg/ffmpeg-core.js', window.location.href).href;
        var wasmURL = new URL('libs/ffmpeg/ffmpeg-core.wasm', window.location.href).href;
        try {
          var chk = await fetch(wasmURL, { method: 'HEAD' });
          if (!chk.ok) wasmURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm';
        } catch (e) {}
        await ffmpeg.load({ coreURL: coreURL, wasmURL: wasmURL });
        self.instance = ffmpeg;
        self.loaded = true;
        return ffmpeg;
      })().catch(function (err) {
        self.loadingPromise = null;
        throw err;
      });
      return self.loadingPromise;
    },

    terminate: function () {
      if (this.instance) {
        try { this.instance.terminate(); } catch (e) {}
      }
      this.instance = null;
      this.loaded = false;
      this.loadingPromise = null;
    }
  };

  // ---- Interactive Before / After Comparison Slider ----
  FCSP.initBeforeAfter = function (containerEl, beforeUrl, afterUrl, beforeLabel, afterLabel) {
    containerEl.innerHTML =
      '<div class="ba-container">' +
        '<span class="ba-tag before">' + FCSP.escapeHtml(beforeLabel || 'Before') + '</span>' +
        '<span class="ba-tag after">' + FCSP.escapeHtml(afterLabel || 'After') + '</span>' +
        '<div class="ba-layer ba-before"><img src="' + beforeUrl + '" alt="Before"></div>' +
        '<div class="ba-layer ba-after"><img src="' + afterUrl + '" alt="After"></div>' +
        '<div class="ba-divider"><div class="ba-handle">&#8596;</div></div>' +
      '</div>';
    var box = containerEl.querySelector('.ba-container');
    var afterLayer = box.querySelector('.ba-after');
    var divider = box.querySelector('.ba-divider');
    var dragging = false;

    function updatePos(clientX) {
      var rect = box.getBoundingClientRect();
      var pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      divider.style.left = pct + '%';
      afterLayer.style.clipPath = 'inset(0 0 0 ' + pct + '%)';
    }

    box.addEventListener('pointerdown', function (e) {
      dragging = true;
      updatePos(e.clientX);
    });
    window.addEventListener('pointermove', function (e) {
      if (dragging) updatePos(e.clientX);
    });
    window.addEventListener('pointerup', function () { dragging = false; });
  };

  // ---- Bilingual Dictionary (ID & EN) ----
  FCSP.I18N = {
    id: {
      quick_convert: 'Konversi Cepat',
      nav_dashboard: 'Dashboard',
      nav_image_converter: 'Image Converter',
      nav_video_converter: 'Video Converter',
      nav_audio_converter: 'Audio Converter',
      nav_image_editor: 'Image Editor',
      nav_video_editor: 'Video Editor',
      nav_image_compressor: 'Image Compressor',
      nav_video_compressor: 'Video Compressor',
      nav_audio_compressor: 'Audio Compressor',
      nav_video_to_gif: 'Video to GIF',
      nav_video_to_audio: 'Video to Audio',
      nav_video_to_image: 'Video to Image',
      nav_image_to_video: 'Image to Video',
      nav_image_to_pdf: 'Image to PDF',
      nav_batch_converter: 'Batch Converter',
      nav_metadata_editor: 'Metadata Editor',
      nav_history: 'Riwayat Konversi',
      nav_settings: 'Pengaturan',
      nav_help: 'Bantuan'
    },
    en: {
      quick_convert: 'Quick Convert',
      nav_dashboard: 'Dashboard',
      nav_image_converter: 'Image Converter',
      nav_video_converter: 'Video Converter',
      nav_audio_converter: 'Audio Converter',
      nav_image_editor: 'Image Editor',
      nav_video_editor: 'Video Editor',
      nav_image_compressor: 'Image Compressor',
      nav_video_compressor: 'Video Compressor',
      nav_audio_compressor: 'Audio Compressor',
      nav_video_to_gif: 'Video to GIF',
      nav_video_to_audio: 'Video to Audio',
      nav_video_to_image: 'Video to Image',
      nav_image_to_video: 'Image to Video',
      nav_image_to_pdf: 'Image to PDF',
      nav_batch_converter: 'Batch Converter',
      nav_metadata_editor: 'Metadata Editor',
      nav_history: 'Conversion History',
      nav_settings: 'Settings',
      nav_help: 'Help'
    }
  };

  FCSP.t = function (key) {
    var lang = (FCSP.Settings && FCSP.Settings.get().language) || 'id';
    return (FCSP.I18N[lang] && FCSP.I18N[lang][key]) || key;
  };

  // ---- Local SVG Icon Library (Lucide-style, zero external dependencies) ----
  FCSP.Icons = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
    audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    scissors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>',
    compress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    gif: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 10h2v4H7z"/><path d="M12 10v4"/><path d="M15 10h3m-3 2h2m-2-2v4"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>'
  };
})(window);
