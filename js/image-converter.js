/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Image Converter Engine & UI
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  var SIZE_PRESETS = [
    { label: '15×15', w: 15, h: 15, pixelArt: true },
    { label: '16×16', w: 16, h: 16, pixelArt: true },
    { label: '32×32', w: 32, h: 32, pixelArt: true },
    { label: '64×32 (P10)', w: 64, h: 32, pixelArt: true },
    { label: '64×64', w: 64, h: 64, pixelArt: true },
    { label: '128×64 (LED)', w: 128, h: 64, pixelArt: true },
    { label: '128×128', w: 128, h: 128 },
    { label: '256×256', w: 256, h: 256 },
    { label: '512×512', w: 512, h: 512 },
    { label: '1024×1024', w: 1024, h: 1024 },
    { label: 'Full HD', w: 1920, h: 1080 },
    { label: '2K', w: 2560, h: 1440 },
    { label: '4K', w: 3840, h: 2160 },
    { label: 'Original', w: 0, h: 0 }
  ];

  // ---- Shared Universal Image Decoder (JPG, PNG, WEBP, BMP, GIF, ICO, SVG, AVIF, HEIC/HEIF, TIFF, TGA, APNG) ----
  async function decodeFileToCanvas(file) {
    var ext = FCSP.getExt(file.name);
    var sourceBlob = file;

    // HEIC / HEIF multi-tier decoder (modern HeicTo/libheif -> heic2any -> native)
    var isHeicName = (ext === 'heic' || ext === 'heif' || file.type === 'image/heic' || file.type === 'image/heif');
    var detectedHeic = false;
    if (!isHeicName && typeof global.HeicTo === 'function' && typeof global.HeicTo.isHeic === 'function') {
      try { detectedHeic = await global.HeicTo.isHeic(file); } catch (e) {}
    }

    if (isHeicName || detectedHeic) {
      // Tier 1: Check magic bytes in case file is actually JPEG/PNG/WEBP with .HEIC extension
      var head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      var isActuallyJpg = (head[0] === 0xFF && head[1] === 0xD8 && head[2] === 0xFF);
      var isActuallyPng = (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4E && head[3] === 0x47);
      var isActuallyWebp = (head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46);

      if (!isActuallyJpg && !isActuallyPng && !isActuallyWebp) {
        var decodedBlob = null;
        var lastErr = null;

        // Tier 2: Modern heic-to (libheif v1.23+, supports iOS 17/18/19, 10-bit HEVC, HDR)
        if (typeof global.HeicTo === 'function') {
          try {
            decodedBlob = await global.HeicTo({ blob: file, type: 'image/png', quality: 1 });
          } catch (e1) {
            lastErr = e1;
          }
        }

        // Tier 3: Fallback to heic2any
        if (!decodedBlob && typeof global.heic2any === 'function') {
          try {
            var res2 = await global.heic2any({ blob: file, toType: 'image/png', quality: 1 });
            decodedBlob = Array.isArray(res2) ? res2[0] : res2;
          } catch (e2) {
            lastErr = lastErr || e2;
          }
        }

        if (decodedBlob) {
          sourceBlob = decodedBlob;
        } else if (lastErr) {
          // Tier 4: Allow falling through to native browser decoder before failing
          try {
            var testUrl = FCSP.URLManager.create(file);
            var nativeOk = await new Promise(function (res) {
              var im = new Image();
              im.onload = function () { res(true); };
              im.onerror = function () { res(false); };
              im.src = testUrl;
            });
            FCSP.URLManager.revoke(testUrl);
            if (!nativeOk) {
              throw new Error('Gagal mendekode HEIC: ' + (lastErr.message || lastErr));
            }
          } catch (finalErr) {
            throw finalErr;
          }
        }
      }
    }

    // TIFF via UTIF.js
    if (ext === 'tif' || ext === 'tiff' || file.type === 'image/tiff') {
      if (typeof global.UTIF !== 'object') throw new Error('Decoder TIFF (UTIF.js) tidak tersedia.');
      var ab = await file.arrayBuffer();
      var ifds = global.UTIF.decode(ab);
      if (!ifds || !ifds.length) throw new Error('File TIFF rusak atau tidak valid.');
      global.UTIF.decodeImage(ab, ifds[0]);
      var rgba = global.UTIF.toRGBA8(ifds[0]);
      var cTiff = document.createElement('canvas');
      cTiff.width = ifds[0].width;
      cTiff.height = ifds[0].height;
      var ctxT = cTiff.getContext('2d');
      var imgData = new ImageData(new Uint8ClampedArray(rgba), ifds[0].width, ifds[0].height);
      ctxT.putImageData(imgData, 0, 0);
      return cTiff;
    }

    // TGA via custom binary decoder
    if (ext === 'tga') {
      var abTga = await file.arrayBuffer();
      var idTga = FCSP.ImageBinary.decodeTGA(abTga);
      var cTga = document.createElement('canvas');
      cTga.width = idTga.width;
      cTga.height = idTga.height;
      cTga.getContext('2d').putImageData(idTga, 0, 0);
      return cTga;
    }

    // SVG (sanitized first for security!)
    if (ext === 'svg' || file.type === 'image/svg+xml') {
      var txt = await file.text();
      var cleanSvg = FCSP.sanitizeSVG(txt);
      sourceBlob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    }

    // Standard browser-decoded formats (JPG, PNG, WEBP, GIF, BMP, ICO, AVIF, APNG, sanitized SVG)
    var url = FCSP.URLManager.create(sourceBlob);
    try {
      var img = await new Promise(function (resolve, reject) {
        var el = new Image();
        el.onload = function () { resolve(el); };
        el.onerror = function () { reject(new Error('Gagal membaca gambar: format tidak didukung atau file rusak.')); };
        el.src = url;
      });
      var c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width || 512;
      c.height = img.naturalHeight || img.height || 512;
      var ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return c;
    } finally {
      FCSP.URLManager.revoke(url);
    }
  }

  // ---- Sharpness 3x3 Convolution Kernel ----
  function applySharpness(ctx, w, h, amount) {
    if (!amount || amount <= 0) return;
    var a = Math.min(1, amount / 100);
    var src = ctx.getImageData(0, 0, w, h);
    var dst = ctx.createImageData(w, h);
    var sd = src.data, dd = dst.data;
    var k = [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0];
    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var r = 0, g = 0, b = 0;
        var ki = 0;
        for (var ky = -1; ky <= 1; ky++) {
          for (var kx = -1; kx <= 1; kx++) {
            var idx = ((y + ky) * w + (x + kx)) * 4;
            var wt = k[ki++];
            r += sd[idx] * wt;
            g += sd[idx + 1] * wt;
            b += sd[idx + 2] * wt;
          }
        }
        var o = (y * w + x) * 4;
        dd[o] = Math.max(0, Math.min(255, r));
        dd[o + 1] = Math.max(0, Math.min(255, g));
        dd[o + 2] = Math.max(0, Math.min(255, b));
        dd[o + 3] = sd[o + 3];
      }
    }
    ctx.putImageData(dst, 0, 0);
  }

  // ---- Real Image Conversion Pipeline ----
  async function convertImage(file, opts) {
    opts = opts || {};
    var srcCanvas = await decodeFileToCanvas(file);

    // Optional crop rectangle
    var sx = 0, sy = 0, sw = srcCanvas.width, sh = srcCanvas.height;
    if (opts.crop && opts.crop.width > 0 && opts.crop.height > 0) {
      sx = Math.max(0, Math.round(opts.crop.x));
      sy = Math.max(0, Math.round(opts.crop.y));
      sw = Math.min(srcCanvas.width - sx, Math.round(opts.crop.width));
      sh = Math.min(srcCanvas.height - sy, Math.round(opts.crop.height));
    }

    var rot = ((parseInt(opts.rotate, 10) || 0) % 360 + 360) % 360;
    var rotatedSwap = (rot === 90 || rot === 270);
    var outW = parseInt(opts.width, 10) || (rotatedSwap ? sh : sw);
    var outH = parseInt(opts.height, 10) || (rotatedSwap ? sw : sh);
    if (outW < 1) outW = 1;
    if (outH < 1) outH = 1;

    var outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    var ctx = outCanvas.getContext('2d');

    var fmt = (opts.format || 'png').toLowerCase();
    var supportsAlpha = ['png', 'webp', 'avif', 'gif', 'ico', 'tga', 'tiff', 'svg'].indexOf(fmt) !== -1;

    // Background fill
    if (!opts.transparent || !supportsAlpha) {
      ctx.fillStyle = opts.bgColor || '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
    }

    // Pixel Art mode (Nearest-Neighbor Scaling for LED P5/P10)
    if (opts.pixelArt) {
      ctx.imageSmoothingEnabled = false;
    } else {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }

    // CSS Canvas filters
    var filters = [];
    if (opts.grayscale) filters.push('grayscale(100%)');
    if (opts.brightness != null && opts.brightness !== 100) filters.push('brightness(' + opts.brightness + '%)');
    if (opts.contrast != null && opts.contrast !== 100) filters.push('contrast(' + opts.contrast + '%)');
    if (opts.saturation != null && opts.saturation !== 100) filters.push('saturate(' + opts.saturation + '%)');
    if (opts.blur && opts.blur > 0) filters.push('blur(' + opts.blur + 'px)');
    if (filters.length) ctx.filter = filters.join(' ');
    if (opts.opacity != null && opts.opacity < 100) ctx.globalAlpha = Math.max(0, Math.min(1, opts.opacity / 100));

    // Transform: Rotate & Flip
    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    if (rot) ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1);
    var drawW = rotatedSwap ? outH : outW;
    var drawH = rotatedSwap ? outW : outH;
    ctx.drawImage(srcCanvas, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    ctx.filter = 'none';
    ctx.globalAlpha = 1;

    // Sharpness
    if (opts.sharpness && opts.sharpness > 0) {
      applySharpness(ctx, outW, outH, opts.sharpness);
    }

    // Text Watermark
    if (opts.watermarkText && opts.watermarkText.trim()) {
      ctx.save();
      var fontSize = Math.max(12, Math.round(outW * 0.045));
      ctx.font = '700 ' + fontSize + 'px Inter, sans-serif';
      ctx.fillStyle = opts.watermarkColor || 'rgba(255,255,255,0.65)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4;
      ctx.fillText(opts.watermarkText.trim(), outW - 14, outH - 14);
      ctx.restore();
    }

    // Logo Watermark
    if (opts.watermarkLogoImg) {
      var lw = Math.round(outW * 0.18);
      var lh = Math.round((opts.watermarkLogoImg.height / opts.watermarkLogoImg.width) * lw);
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.drawImage(opts.watermarkLogoImg, 14, outH - lh - 14, lw, lh);
      ctx.restore();
    }

    var quality = Math.max(0.01, Math.min(1, (parseInt(opts.quality, 10) || 90) / 100));
    var blob;

    if (fmt === 'jpg' || fmt === 'jpeg') {
      blob = await canvasToBlob(outCanvas, 'image/jpeg', quality);
      if (opts.dpi) blob = await FCSP.ImageBinary.injectDPI(blob, 'jpg', opts.dpi);
    } else if (fmt === 'png') {
      blob = await canvasToBlob(outCanvas, 'image/png');
      if (opts.dpi) blob = await FCSP.ImageBinary.injectDPI(blob, 'png', opts.dpi);
    } else if (fmt === 'webp') {
      blob = await canvasToBlob(outCanvas, 'image/webp', quality);
    } else if (fmt === 'avif') {
      blob = await canvasToBlob(outCanvas, 'image/avif', quality);
    } else if (fmt === 'bmp') {
      blob = FCSP.ImageBinary.encodeBMP(ctx.getImageData(0, 0, outW, outH));
    } else if (fmt === 'ico') {
      // ICO max standard size 256x256
      var icoC = outCanvas;
      if (outW > 256 || outH > 256) {
        icoC = document.createElement('canvas');
        icoC.width = Math.min(256, outW);
        icoC.height = Math.min(256, outH);
        var ictx = icoC.getContext('2d');
        if (opts.pixelArt) ictx.imageSmoothingEnabled = false;
        ictx.drawImage(outCanvas, 0, 0, icoC.width, icoC.height);
      }
      var pngForIco = await canvasToBlob(icoC, 'image/png');
      blob = await FCSP.ImageBinary.encodeICO(pngForIco, icoC.width, icoC.height);
    } else if (fmt === 'tga') {
      blob = FCSP.ImageBinary.encodeTGA(ctx.getImageData(0, 0, outW, outH));
    } else if (fmt === 'tiff') {
      if (typeof global.UTIF !== 'object') throw new Error('Encoder TIFF tidak tersedia.');
      var idT = ctx.getImageData(0, 0, outW, outH);
      var tiffBuf = global.UTIF.encodeImage(idT.data, outW, outH);
      blob = new Blob([tiffBuf], { type: 'image/tiff' });
    } else if (fmt === 'gif') {
      blob = await encodeStaticGIF(outCanvas);
    } else if (fmt === 'svg') {
      var pngDataUrl = outCanvas.toDataURL('image/png');
      var svgStr = '<svg xmlns="http://www.w3.org/2000/svg" width="' + outW + '" height="' + outH + '" viewBox="0 0 ' + outW + ' ' + outH + '"><image width="' + outW + '" height="' + outH + '" href="' + pngDataUrl + '"/></svg>';
      blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    } else {
      throw new Error('Format output ' + fmt.toUpperCase() + ' belum didukung oleh encoder browser.');
    }

    return {
      blob: blob,
      width: outW,
      height: outH,
      format: fmt,
      size: blob.size
    };
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (b) {
        if (b) resolve(b);
        else reject(new Error('Browser gagal mengenkode format ' + mime));
      }, mime, quality);
    });
  }

  function encodeStaticGIF(canvas) {
    return new Promise(function (resolve, reject) {
      if (typeof global.GIF !== 'function') return reject(new Error('Library gif.js tidak tersedia.'));
      // On file:// Web Workers may be blocked; try worker first in Hosting Mode, otherwise build inline GIF89a
      if (FCSP.isHostingMode) {
        var gif = new global.GIF({
          workers: 2,
          quality: 10,
          width: canvas.width,
          height: canvas.height,
          workerScript: 'libs/image-codecs/gif.worker.js'
        });
        gif.addFrame(canvas, { copy: true, delay: 200 });
        gif.on('finished', function (b) { resolve(b); });
        gif.on('error', function (e) { reject(e); });
        gif.render();
      } else {
        // Pure JS uncompressed GIF89a fallback for Local File Mode (file://)
        try {
          resolve(encodeFallbackGIF89a(canvas));
        } catch (err) {
          reject(err);
        }
      }
    });
  }

  // Minimal real GIF89a encoder (256-color 6x6x6 web-safe palette) that works 100% on file:// without Web Workers
  function encodeFallbackGIF89a(canvas) {
    var w = canvas.width, h = canvas.height;
    var data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    var out = [];
    var writeStr = function (s) { for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
    var write16 = function (v) { out.push(v & 255, (v >> 8) & 255); };
    writeStr('GIF89a');
    write16(w); write16(h);
    out.push(0xF7, 0x00, 0x00); // Global Color Table 256 colors
    // 256-color 3-3-2 RGB palette
    for (var i = 0; i < 256; i++) {
      out.push(((i >> 5) & 7) * 36, ((i >> 2) & 7) * 36, (i & 3) * 85);
    }
    out.push(0x2C); write16(0); write16(0); write16(w); write16(h); out.push(0x00);
    out.push(0x08); // LZW min code size = 8
    // Emit clear codes every 126 pixels (uncompressed LZW stream, valid in every GIF decoder)
    var total = w * h;
    var bitBuf = 0, bitCnt = 0;
    var subBlock = [];
    function emitCode(code) {
      bitBuf |= (code << bitCnt);
      bitCnt += 9;
      while (bitCnt >= 8) {
        subBlock.push(bitBuf & 255);
        bitBuf >>= 8;
        bitCnt -= 8;
        if (subBlock.length === 255) {
          out.push(255);
          for (var k = 0; k < 255; k++) out.push(subBlock[k]);
          subBlock = [];
        }
      }
    }
    emitCode(256); // Clear code
    for (var p = 0; p < total; p++) {
      if (p > 0 && p % 120 === 0) emitCode(256);
      var off = p * 4;
      var r = data[off] >> 5;
      var g = data[off + 1] >> 5;
      var b = data[off + 2] >> 6;
      emitCode((r << 5) | (g << 2) | b);
    }
    emitCode(257); // EOI
    if (bitCnt > 0) subBlock.push(bitBuf & 255);
    if (subBlock.length > 0) {
      out.push(subBlock.length);
      for (var m = 0; m < subBlock.length; m++) out.push(subBlock[m]);
    }
    out.push(0x00, 0x3B);
    return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  }

  // ---- Image Converter UI State & Controller ----
  var state = {
    files: [], // { id, file, origUrl, width, height, resultBlob, resultUrl, resultMeta, crop }
    selectedId: null,
    watermarkLogoImg: null,
    zoom: 1,
    previewMode: 'split', // split | original | converted
    cropper: null
  };

  FCSP.ImageConverter = {
    decodeFileToCanvas: decodeFileToCanvas,
    convertImage: convertImage,

    init: function () {
      this.render();
    },

    addFiles: function (fileList) {
      var self = this;
      Array.prototype.slice.call(fileList).forEach(function (file) {
        var v = FCSP.validateFile(file, 200);
        if (!v.ok) { FCSP.toast(file.name + ': ' + v.error, 'error'); return; }
        var id = 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        var entry = { id: id, file: file, origUrl: '', width: 0, height: 0, resultBlob: null, resultUrl: '', resultMeta: null, crop: null };
        state.files.push(entry);
        decodeFileToCanvas(file).then(function (canvas) {
          entry.width = canvas.width;
          entry.height = canvas.height;
          canvas.toBlob(function (b) {
            entry.origUrl = FCSP.URLManager.create(b);
            if (!state.selectedId) state.selectedId = entry.id;
            self.updateFileList();
            if (state.selectedId === entry.id) self.selectFile(entry.id);
          }, 'image/png');
        }).catch(function (err) {
          FCSP.toast('Gagal memuat ' + file.name + ': ' + err.message, 'error');
        });
      });
      this.updateFileList();
    },

    render: function () {
      var root = document.getElementById('page-image-converter');
      if (!root) return;
      var cap = FCSP.Capabilities.detect();
      var formats = [
        { v: 'jpg', l: 'JPG (JPEG)' },
        { v: 'jpeg', l: 'JPEG' },
        { v: 'png', l: 'PNG (Lossless)' },
        { v: 'webp', l: 'WEBP' + (cap.imageEncoders.webp ? '' : ' (N/A)'), dis: !cap.imageEncoders.webp },
        { v: 'avif', l: 'AVIF' + (cap.imageEncoders.avif ? '' : ' (Tidak didukung browser)'), dis: !cap.imageEncoders.avif },
        { v: 'bmp', l: 'BMP (Bitmap)' },
        { v: 'gif', l: 'GIF' },
        { v: 'tiff', l: 'TIFF' },
        { v: 'ico', l: 'ICO (Windows Icon)' },
        { v: 'tga', l: 'TGA (Targa)' },
        { v: 'svg', l: 'SVG (Wrapper)' }
      ];

      root.innerHTML =
        '<div class="converter-workspace">' +
          // LEFT: FILE LIST
          '<div class="panel">' +
            '<div class="panel-header"><span>Daftar Gambar (<span id="imgCount">0</span>)</span><button class="btn btn-ghost btn-sm" id="imgClearBtn">Hapus Semua</button></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="dropzone compact" id="imgDropzone">' +
                '<input type="file" id="imgFileInput" accept="image/*,.heic,.heif,.tif,.tiff,.tga,.ico,.bmp,.avif" multiple hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.upload + '</div>' +
                '<div class="dropzone-title" style="font-size:13px;">Tambah Gambar</div>' +
                '<div class="dropzone-sub" style="font-size:11px;">JPG, PNG, WEBP, HEIC, TIFF, BMP, GIF, ICO, SVG, AVIF, TGA</div>' +
              '</div>' +
              '<div class="file-list" id="imgFileList"></div>' +
            '</div>' +
          '</div>' +

          // CENTER: PREVIEW
          '<div class="panel">' +
            '<div class="panel-header">' +
              '<span>Preview Gambar</span>' +
              '<div class="flex gap-2">' +
                '<button class="btn btn-secondary btn-sm" id="imgZoomOut">-</button>' +
                '<button class="btn btn-secondary btn-sm" id="imgZoomReset">100%</button>' +
                '<button class="btn btn-secondary btn-sm" id="imgZoomIn">+</button>' +
                '<button class="btn btn-secondary btn-sm" id="imgCropModalBtn">Crop</button>' +
              '</div>' +
            '</div>' +
            '<div class="panel-body">' +
              '<div class="tabs" id="imgPrevTabs">' +
                '<button class="tab-btn active" data-pmode="split">Before / After</button>' +
                '<button class="tab-btn" data-pmode="original">Original</button>' +
                '<button class="tab-btn" data-pmode="converted">Hasil Konversi</button>' +
              '</div>' +
              '<div class="preview-stage checkerboard" id="imgPreviewStage">' +
                '<div class="preview-empty">Pilih atau tarik file gambar untuk melihat preview</div>' +
              '</div>' +
              '<div class="preview-metrics">' +
                '<div class="metric-box"><div class="label">Ukuran Asli</div><div class="val" id="imgMetaOrig">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Output</div><div class="val" id="imgMetaOut">-</div></div>' +
                '<div class="metric-box"><div class="label">Dimensi &amp; Hemat</div><div class="val savings" id="imgMetaSave">-</div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          // RIGHT: SETTINGS
          '<div class="panel">' +
            '<div class="panel-header"><span>Pengaturan Gambar</span></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="tabs" id="imgSetTabs">' +
                '<button class="tab-btn active" data-stab="basic">Format &amp; Ukuran</button>' +
                '<button class="tab-btn" data-stab="adjust">Filter &amp; Putar</button>' +
                '<button class="tab-btn" data-stab="wm">Watermark</button>' +
              '</div>' +

              // Tab 1: Format & Size
              '<div class="tab-panel active" id="imgTab-basic">' +
                '<div class="form-group"><label class="form-label">Format Output</label><select id="imgOutFmt" class="form-select">' +
                  formats.map(function (f) { return '<option value="' + f.v + '"' + (f.dis ? ' disabled' : '') + '>' + f.l + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="form-group"><label class="form-label">Nama File Output</label><input id="imgOutName" class="form-control" placeholder="Otomatis dari nama asli"></div>' +
                '<div class="form-group"><label class="form-label">Kualitas Gambar <span class="value-badge" id="imgQualVal">90%</span></label><input id="imgQuality" type="range" min="1" max="100" value="90"></div>' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Satuan Ukuran</label><select id="imgUnit" class="form-select"><option value="px">Piksel (px)</option><option value="cm">Centimeter (cm)</option><option value="mm">Milimeter (mm)</option><option value="in">Inch (in)</option></select></div>' +
                  '<div class="form-group"><label class="form-label">DPI Metadata</label><select id="imgDpi" class="form-select"><option value="72">72 DPI</option><option value="96" selected>96 DPI</option><option value="150">150 DPI</option><option value="300">300 DPI</option><option value="600">600 DPI</option></select></div>' +
                '</div>' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Width</label><input id="imgW" type="number" step="any" min="1" class="form-control" placeholder="Auto"></div>' +
                  '<div class="form-group"><label class="form-label">Height</label><input id="imgH" type="number" step="any" min="1" class="form-control" placeholder="Auto"></div>' +
                '</div>' +
                '<div class="switch-row"><span>Lock Aspect Ratio</span><label class="toggle-switch"><input id="imgLockRatio" type="checkbox" checked><span class="toggle-slider"></span></label></div>' +
                '<div class="switch-row"><span>Mode Pixel Art (LED P5/P10 Nearest-Neighbor)</span><label class="toggle-switch"><input id="imgPixelArt" type="checkbox"><span class="toggle-slider"></span></label></div>' +
                '<div class="form-group mt-2"><label class="form-label">Preset Ukuran</label><div class="preset-chips" id="imgPresetChips">' +
                  SIZE_PRESETS.map(function (p, i) { return '<button type="button" class="preset-chip" data-pidx="' + i + '">' + p.label + '</button>'; }).join('') +
                '</div></div>' +
                '<div class="form-row mt-2">' +
                  '<div class="form-group"><label class="form-label">Background</label><input id="imgBgColor" type="color" value="#ffffff"></div>' +
                  '<div class="switch-row" style="align-self:end;"><span>Transparan</span><label class="toggle-switch"><input id="imgTransparent" type="checkbox" checked><span class="toggle-slider"></span></label></div>' +
                '</div>' +
                '<div class="switch-row"><span>Hapus Metadata EXIF</span><label class="toggle-switch"><input id="imgStripExif" type="checkbox" checked><span class="toggle-slider"></span></label></div>' +
              '</div>' +

              // Tab 2: Transform & Filter
              '<div class="tab-panel" id="imgTab-adjust">' +
                '<div class="form-group"><label class="form-label">Rotate &amp; Flip</label><div class="flex flex-wrap gap-2">' +
                  '<select id="imgRotate" class="form-select" style="width:auto;flex:1"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select>' +
                  '<button type="button" class="btn btn-secondary btn-sm" id="imgFlipHBtn">Flip H</button>' +
                  '<button type="button" class="btn btn-secondary btn-sm" id="imgFlipVBtn">Flip V</button>' +
                '</div></div>' +
                '<div class="switch-row"><span>Grayscale</span><label class="toggle-switch"><input id="imgGrayscale" type="checkbox"><span class="toggle-slider"></span></label></div>' +
                '<div class="form-group"><label class="form-label">Brightness <span class="value-badge" id="imgBriVal">100%</span></label><input id="imgBrightness" type="range" min="0" max="200" value="100"></div>' +
                '<div class="form-group"><label class="form-label">Contrast <span class="value-badge" id="imgConVal">100%</span></label><input id="imgContrast" type="range" min="0" max="200" value="100"></div>' +
                '<div class="form-group"><label class="form-label">Saturation <span class="value-badge" id="imgSatVal">100%</span></label><input id="imgSaturation" type="range" min="0" max="200" value="100"></div>' +
                '<div class="form-group"><label class="form-label">Sharpness <span class="value-badge" id="imgShpVal">0%</span></label><input id="imgSharpness" type="range" min="0" max="100" value="0"></div>' +
                '<div class="form-group"><label class="form-label">Blur <span class="value-badge" id="imgBlurVal">0px</span></label><input id="imgBlur" type="range" min="0" max="20" value="0"></div>' +
                '<div class="form-group"><label class="form-label">Opacity <span class="value-badge" id="imgOpaVal">100%</span></label><input id="imgOpacity" type="range" min="10" max="100" value="100"></div>' +
              '</div>' +

              // Tab 3: Watermark
              '<div class="tab-panel" id="imgTab-wm">' +
                '<div class="form-group"><label class="form-label">Teks Watermark</label><input id="imgWmText" class="form-control" placeholder="Contoh: © Studio Pro"></div>' +
                '<div class="form-group"><label class="form-label">Warna Teks</label><input id="imgWmColor" type="color" value="#ffffff"></div>' +
                '<div class="form-group"><label class="form-label">Logo Watermark (PNG/SVG)</label><input id="imgWmLogo" type="file" accept="image/*" class="form-control"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // BOTTOM: PROGRESS & ACTIONS
        '<div class="converter-bottom">' +
          '<div class="progress-row">' +
            '<span id="imgStageText">Siap mengonversi gambar secara lokal</span>' +
            '<span id="imgProgressPct" style="font-family:var(--font-mono);font-weight:700;">0%</span>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill" id="imgProgressBar"></div></div>' +
          '<div class="flex flex-wrap items-center justify-between gap-3 mt-3">' +
            '<div class="flex flex-wrap gap-2">' +
              '<button class="btn btn-primary" id="imgConvertBtn">Konversi Gambar Terpilih</button>' +
              '<button class="btn btn-secondary" id="imgConvertAllBtn">Konversi Semua</button>' +
            '</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<button class="btn btn-success" id="imgDownloadBtn" disabled>Download Hasil</button>' +
              '<button class="btn btn-secondary" id="imgDownloadZipBtn" disabled>Download Semua (ZIP)</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      this.bindEvents();
    },

    bindEvents: function () {
      var self = this;
      var dz = document.getElementById('imgDropzone');
      var inp = document.getElementById('imgFileInput');
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); self.addFiles(e.dataTransfer.files); };
      inp.onchange = function (e) { self.addFiles(e.target.files); inp.value = ''; };

      document.getElementById('imgClearBtn').onclick = function () {
        state.files.forEach(function (f) { FCSP.URLManager.revoke(f.origUrl); FCSP.URLManager.revoke(f.resultUrl); });
        state.files = [];
        state.selectedId = null;
        self.updateFileList();
        self.updatePreview();
      };

      // Settings tabs
      document.querySelectorAll('#imgSetTabs .tab-btn').forEach(function (b) {
        b.onclick = function () {
          document.querySelectorAll('#imgSetTabs .tab-btn').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          var t = b.getAttribute('data-stab');
          ['basic', 'adjust', 'wm'].forEach(function (n) {
            document.getElementById('imgTab-' + n).classList.toggle('active', n === t);
          });
        };
      });

      // Preview mode tabs
      document.querySelectorAll('#imgPrevTabs .tab-btn').forEach(function (b) {
        b.onclick = function () {
          document.querySelectorAll('#imgPrevTabs .tab-btn').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          state.previewMode = b.getAttribute('data-pmode');
          self.updatePreview();
        };
      });

      // Range live badges
      var bindRange = function (id, valId, suffix) {
        var el = document.getElementById(id);
        el.oninput = function () { document.getElementById(valId).textContent = el.value + suffix; };
      };
      bindRange('imgQuality', 'imgQualVal', '%');
      bindRange('imgBrightness', 'imgBriVal', '%');
      bindRange('imgContrast', 'imgConVal', '%');
      bindRange('imgSaturation', 'imgSatVal', '%');
      bindRange('imgSharpness', 'imgShpVal', '%');
      bindRange('imgBlur', 'imgBlurVal', 'px');
      bindRange('imgOpacity', 'imgOpaVal', '%');

      // Flip toggle buttons
      var flipH = false, flipV = false;
      document.getElementById('imgFlipHBtn').onclick = function () {
        flipH = !flipH; this.classList.toggle('btn-primary', flipH); this.classList.toggle('btn-secondary', !flipH);
        self._flipH = flipH;
      };
      document.getElementById('imgFlipVBtn').onclick = function () {
        flipV = !flipV; this.classList.toggle('btn-primary', flipV); this.classList.toggle('btn-secondary', !flipV);
        self._flipV = flipV;
      };

      // Aspect ratio lock
      var wInp = document.getElementById('imgW');
      var hInp = document.getElementById('imgH');
      wInp.oninput = function () {
        var cur = self.getSelected();
        if (cur && cur.width && document.getElementById('imgLockRatio').checked) {
          var v = parseFloat(wInp.value);
          if (v > 0) hInp.value = Math.round(v * (cur.height / cur.width));
        }
      };
      hInp.oninput = function () {
        var cur = self.getSelected();
        if (cur && cur.height && document.getElementById('imgLockRatio').checked) {
          var v = parseFloat(hInp.value);
          if (v > 0) wInp.value = Math.round(v * (cur.width / cur.height));
        }
      };

      // Size presets
      document.querySelectorAll('#imgPresetChips .preset-chip').forEach(function (chip) {
        chip.onclick = function () {
          document.querySelectorAll('#imgPresetChips .preset-chip').forEach(function (c) { c.classList.remove('active'); });
          chip.classList.add('active');
          var p = SIZE_PRESETS[parseInt(chip.getAttribute('data-pidx'), 10)];
          document.getElementById('imgUnit').value = 'px';
          if (p.w === 0) {
            var cur = self.getSelected();
            wInp.value = cur ? cur.width : '';
            hInp.value = cur ? cur.height : '';
          } else {
            wInp.value = p.w;
            hInp.value = p.h;
            if (p.pixelArt) document.getElementById('imgPixelArt').checked = true;
          }
        };
      });

      // Zoom buttons
      document.getElementById('imgZoomIn').onclick = function () { state.zoom = Math.min(4, state.zoom + 0.25); self.updatePreview(); };
      document.getElementById('imgZoomOut').onclick = function () { state.zoom = Math.max(0.25, state.zoom - 0.25); self.updatePreview(); };
      document.getElementById('imgZoomReset').onclick = function () { state.zoom = 1; self.updatePreview(); };

      // Cropper modal
      document.getElementById('imgCropModalBtn').onclick = function () {
        var cur = self.getSelected();
        if (!cur || !cur.origUrl) return FCSP.toast('Pilih gambar terlebih dahulu.', 'warning');
        FCSP.showModal(
          'Crop Gambar — ' + cur.file.name,
          '<div style="max-height:420px;overflow:hidden;"><img id="cropperTargetImg" src="' + cur.origUrl + '" style="max-width:100%;display:block;"></div>',
          '<button class="btn btn-secondary" onclick="FCSP.closeModal()">Batal</button>' +
          '<button class="btn btn-primary" id="btnApplyCrop">Terapkan Crop</button>'
        );
        var cropper = new global.Cropper(document.getElementById('cropperTargetImg'), { viewMode: 1 });
        document.getElementById('btnApplyCrop').onclick = function () {
          cur.crop = cropper.getData(true);
          wInp.value = Math.round(cur.crop.width);
          hInp.value = Math.round(cur.crop.height);
          cropper.destroy();
          FCSP.closeModal();
          FCSP.toast('Area crop diterapkan (' + cur.crop.width + '×' + cur.crop.height + ' px).', 'success');
        };
      };

      // Watermark logo
      document.getElementById('imgWmLogo').onchange = function (e) {
        var f = e.target.files[0];
        if (!f) { state.watermarkLogoImg = null; return; }
        var u = FCSP.URLManager.create(f);
        var im = new Image();
        im.onload = function () { state.watermarkLogoImg = im; FCSP.toast('Logo watermark siap.', 'success'); };
        im.src = u;
      };

      // Convert Selected
      document.getElementById('imgConvertBtn').onclick = function () {
        var cur = self.getSelected();
        if (!cur) return FCSP.toast('Tambahkan gambar terlebih dahulu.', 'warning');
        self.runConversion([cur]);
      };

      // Convert All
      document.getElementById('imgConvertAllBtn').onclick = function () {
        if (!state.files.length) return FCSP.toast('Daftar gambar kosong.', 'warning');
        self.runConversion(state.files);
      };

      // Download Selected
      document.getElementById('imgDownloadBtn').onclick = function () {
        var cur = self.getSelected();
        if (!cur || !cur.resultBlob) return;
        FCSP.downloadBlob(cur.resultBlob, cur.resultMeta.filename);
      };

      // Download All ZIP
      document.getElementById('imgDownloadZipBtn').onclick = async function () {
        var ready = state.files.filter(function (f) { return f.resultBlob; });
        if (!ready.length) return;
        var zip = new global.JSZip();
        ready.forEach(function (item) { zip.file(item.resultMeta.filename, item.resultBlob); });
        var blob = await zip.generateAsync({ type: 'blob' });
        FCSP.downloadBlob(blob, 'converted-images.zip');
      };
    },

    getSelected: function () {
      for (var i = 0; i < state.files.length; i++) {
        if (state.files[i].id === state.selectedId) return state.files[i];
      }
      return null;
    },

    selectFile: function (id) {
      state.selectedId = id;
      var cur = this.getSelected();
      if (cur) {
        document.getElementById('imgW').value = cur.width || '';
        document.getElementById('imgH').value = cur.height || '';
        document.getElementById('imgOutName').value = FCSP.getBaseName(cur.file.name);
      }
      this.updateFileList();
      this.updatePreview();
    },

    updateFileList: function () {
      var self = this;
      document.getElementById('imgCount').textContent = state.files.length;
      var listEl = document.getElementById('imgFileList');
      listEl.innerHTML = state.files.map(function (f) {
        var sel = f.id === state.selectedId ? ' selected' : '';
        return '<div class="file-item' + sel + '" data-id="' + f.id + '">' +
          '<div class="file-thumb">' + (f.origUrl ? '<img src="' + f.origUrl + '" alt="">' : FCSP.Icons.image) + '</div>' +
          '<div class="file-meta"><div class="file-name">' + FCSP.escapeHtml(f.file.name) + '</div>' +
          '<div class="file-info">' + (f.width ? f.width + '×' + f.height + ' • ' : '') + FCSP.formatBytes(f.file.size) + (f.resultBlob ? ' • ✓' : '') + '</div></div>' +
        '</div>';
      }).join('');
      listEl.querySelectorAll('.file-item').forEach(function (el) {
        el.onclick = function () { self.selectFile(el.getAttribute('data-id')); };
      });
      var anyDone = state.files.some(function (f) { return !!f.resultBlob; });
      document.getElementById('imgDownloadZipBtn').disabled = !anyDone;
    },

    updatePreview: function () {
      var cur = this.getSelected();
      var stage = document.getElementById('imgPreviewStage');
      document.getElementById('imgZoomReset').textContent = Math.round(state.zoom * 100) + '%';
      if (!cur || !cur.origUrl) {
        stage.innerHTML = '<div class="preview-empty">Pilih atau tarik file gambar untuk melihat preview</div>';
        document.getElementById('imgMetaOrig').textContent = '-';
        document.getElementById('imgMetaOut').textContent = '-';
        document.getElementById('imgMetaSave').textContent = '-';
        document.getElementById('imgDownloadBtn').disabled = true;
        return;
      }

      document.getElementById('imgMetaOrig').textContent = FCSP.formatBytes(cur.file.size) + ' (' + cur.width + '×' + cur.height + ')';
      document.getElementById('imgDownloadBtn').disabled = !cur.resultBlob;

      if (cur.resultBlob && cur.resultUrl) {
        var pct = cur.file.size > 0 ? Math.round((1 - cur.resultBlob.size / cur.file.size) * 100) : 0;
        document.getElementById('imgMetaOut').textContent = FCSP.formatBytes(cur.resultBlob.size) + ' (' + cur.resultMeta.format.toUpperCase() + ')';
        document.getElementById('imgMetaSave').textContent = cur.resultMeta.width + '×' + cur.resultMeta.height + ' (' + (pct >= 0 ? '-' + pct + '%' : '+' + Math.abs(pct) + '%') + ')';
      } else {
        document.getElementById('imgMetaOut').textContent = 'Belum dikonversi';
        document.getElementById('imgMetaSave').textContent = cur.width + '×' + cur.height + ' px';
      }

      if (state.previewMode === 'split' && cur.resultUrl) {
        FCSP.initBeforeAfter(stage, cur.origUrl, cur.resultUrl, 'Original', 'Converted (' + cur.resultMeta.format.toUpperCase() + ')');
      } else {
        var src = (state.previewMode === 'converted' && cur.resultUrl) ? cur.resultUrl : cur.origUrl;
        var pixelated = document.getElementById('imgPixelArt').checked ? 'image-rendering:pixelated;' : '';
        stage.innerHTML = '<img src="' + src + '" style="transform:scale(' + state.zoom + ');transition:transform 0.15s;' + pixelated + '" alt="Preview">';
      }
    },

    collectOptions: function (entry) {
      var unit = document.getElementById('imgUnit').value;
      var dpi = parseInt(document.getElementById('imgDpi').value, 10) || 96;
      var rawW = parseFloat(document.getElementById('imgW').value) || 0;
      var rawH = parseFloat(document.getElementById('imgH').value) || 0;
      var toPx = function (v) {
        if (!v) return 0;
        if (unit === 'in') return Math.round(v * dpi);
        if (unit === 'cm') return Math.round((v / 2.54) * dpi);
        if (unit === 'mm') return Math.round((v / 25.4) * dpi);
        return Math.round(v);
      };
      return {
        format: document.getElementById('imgOutFmt').value,
        quality: parseInt(document.getElementById('imgQuality').value, 10) || 90,
        width: toPx(rawW),
        height: toPx(rawH),
        dpi: dpi,
        pixelArt: document.getElementById('imgPixelArt').checked,
        bgColor: document.getElementById('imgBgColor').value,
        transparent: document.getElementById('imgTransparent').checked,
        rotate: parseInt(document.getElementById('imgRotate').value, 10) || 0,
        flipH: !!this._flipH,
        flipV: !!this._flipV,
        grayscale: document.getElementById('imgGrayscale').checked,
        brightness: parseInt(document.getElementById('imgBrightness').value, 10),
        contrast: parseInt(document.getElementById('imgContrast').value, 10),
        saturation: parseInt(document.getElementById('imgSaturation').value, 10),
        sharpness: parseInt(document.getElementById('imgSharpness').value, 10),
        blur: parseInt(document.getElementById('imgBlur').value, 10),
        opacity: parseInt(document.getElementById('imgOpacity').value, 10),
        watermarkText: document.getElementById('imgWmText').value,
        watermarkColor: document.getElementById('imgWmColor').value,
        watermarkLogoImg: state.watermarkLogoImg,
        crop: entry.crop
      };
    },

    runConversion: async function (items) {
      var stageEl = document.getElementById('imgStageText');
      var pctEl = document.getElementById('imgProgressPct');
      var barEl = document.getElementById('imgProgressBar');
      var customName = document.getElementById('imgOutName').value.trim();

      for (var i = 0; i < items.length; i++) {
        var entry = items[i];
        var opts = this.collectOptions(entry);
        var t0 = performance.now();
        try {
          stageEl.textContent = 'Processing (' + (i + 1) + '/' + items.length + '): ' + entry.file.name;
          var p = Math.round(((i + 0.3) / items.length) * 100);
          pctEl.textContent = p + '%';
          barEl.style.width = p + '%';

          var result = await convertImage(entry.file, opts);
          if (entry.resultUrl) FCSP.URLManager.revoke(entry.resultUrl);
          entry.resultBlob = result.blob;
          entry.resultUrl = FCSP.URLManager.create(result.blob);
          var baseName = (items.length === 1 && customName) ? customName : FCSP.getBaseName(entry.file.name);
          entry.resultMeta = {
            width: result.width,
            height: result.height,
            format: result.format,
            filename: FCSP.sanitizeFileName(baseName) + '.' + result.format
          };

          FCSP.Storage.addHistory({
            fileName: entry.resultMeta.filename,
            category: 'image',
            inputFormat: FCSP.getExt(entry.file.name),
            outputFormat: result.format,
            inputSize: entry.file.size,
            outputSize: result.blob.size,
            status: 'completed',
            durationMs: Math.round(performance.now() - t0),
            tool: 'Image Converter'
          });
        } catch (err) {
          FCSP.Storage.addHistory({
            fileName: entry.file.name,
            category: 'image',
            inputFormat: FCSP.getExt(entry.file.name),
            outputFormat: opts.format,
            inputSize: entry.file.size,
            outputSize: 0,
            status: 'failed',
            tool: 'Image Converter'
          });
          FCSP.toast('Gagal mengonversi ' + entry.file.name + ': ' + err.message, 'error');
        }
        var donePct = Math.round(((i + 1) / items.length) * 100);
        pctEl.textContent = donePct + '%';
        barEl.style.width = donePct + '%';
      }

      stageEl.textContent = 'Completed — ' + items.length + ' gambar selesai dikonversi.';
      this.updateFileList();
      this.updatePreview();
      FCSP.toast('Konversi gambar selesai!', 'success');
    }
  };
})(window);
