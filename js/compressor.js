/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Image, Video & Audio Compressors
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  var VIDEO_PRESETS = {
    max_quality: { label: 'Maximum Quality', crf: 18, res: 'original', vBitrate: '6000k', aBitrate: '192k', fps: 'original' },
    high: { label: 'High Quality', crf: 22, res: 'original', vBitrate: '3500k', aBitrate: '160k', fps: 'original' },
    balanced: { label: 'Balanced', crf: 26, res: '1080', vBitrate: '2000k', aBitrate: '128k', fps: '30' },
    small: { label: 'Small File Size', crf: 30, res: '720', vBitrate: '1000k', aBitrate: '96k', fps: '30' },
    max_comp: { label: 'Maximum Compression', crf: 35, res: '480', vBitrate: '500k', aBitrate: '64k', fps: '24' },
    whatsapp: { label: 'WhatsApp (Hemat <16MB)', crf: 29, res: '720', vBitrate: '900k', aBitrate: '96k', fps: '30' },
    instagram: { label: 'Instagram (1080p)', crf: 24, res: '1080', vBitrate: '3500k', aBitrate: '128k', fps: '30' },
    facebook: { label: 'Facebook (720p/1080p)', crf: 25, res: '1080', vBitrate: '2500k', aBitrate: '128k', fps: '30' },
    tiktok: { label: 'TikTok (1080p 30fps)', crf: 24, res: '1080', vBitrate: '3000k', aBitrate: '128k', fps: '30' },
    youtube: { label: 'YouTube (1080p HD)', crf: 21, res: '1080', vBitrate: '5000k', aBitrate: '192k', fps: 'original' },
    custom: { label: 'Custom Settings', crf: 26, res: 'original', vBitrate: '1800k', aBitrate: '128k', fps: 'original' }
  };

  var imgCompFiles = [];
  var imgCompSelected = null;
  var vidCompFile = null;
  var vidCompDuration = 0;
  var vidCompOutBlob = null;
  var audCompFile = null;
  var audCompOutBlob = null;

  FCSP.Compressor = {
    init: function () {
      this.renderImageCompressor();
      this.renderVideoCompressor();
      this.renderAudioCompressor();
    },

    // ================= IMAGE COMPRESSOR =================
    renderImageCompressor: function () {
      var root = document.getElementById('page-image-compressor');
      if (!root) return;
      root.innerHTML =
        '<div class="converter-workspace">' +
          '<div class="panel">' +
            '<div class="panel-header"><span>Antrean Gambar (<span id="icCount">0</span>)</span><button class="btn btn-ghost btn-sm" id="icClearBtn">Hapus</button></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="dropzone compact" id="icDropzone"><input type="file" id="icInput" accept="image/*,.heic,.tif,.tiff" multiple hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.compress + '</div>' +
                '<div class="dropzone-title" style="font-size:13px;">Upload Gambar</div><div class="dropzone-sub" style="font-size:11px;">Kompres 1 atau banyak gambar sekaligus</div>' +
              '</div>' +
              '<div class="file-list" id="icList"></div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header"><span>Perbandingan Before &amp; After</span></div>' +
            '<div class="panel-body">' +
              '<div class="preview-stage checkerboard" id="icStage"><div class="preview-empty">Upload gambar dan klik Kompres untuk melihat perbandingan Before/After</div></div>' +
              '<div class="preview-metrics">' +
                '<div class="metric-box"><div class="label">Ukuran Asli</div><div class="val" id="icOrigSize">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Kompresi</div><div class="val" id="icCompSize">-</div></div>' +
                '<div class="metric-box"><div class="label">Pengurangan</div><div class="val savings" id="icReduction">-</div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header"><span>Pengaturan Kompresi</span></div>' +
            '<div class="panel-body">' +
              '<div class="form-group"><label class="form-label">Preset Kualitas</label><div class="preset-chips" id="icPresets">' +
                '<button class="preset-chip" data-q="45">Rendah (45%)</button>' +
                '<button class="preset-chip active" data-q="72">Sedang (72%)</button>' +
                '<button class="preset-chip" data-q="88">Tinggi (88%)</button>' +
              '</div></div>' +
              '<div class="form-group"><label class="form-label">Custom Quality <span class="value-badge" id="icQualVal">72%</span></label><input id="icQuality" type="range" min="5" max="98" value="72"></div>' +
              '<div class="form-group"><label class="form-label">Format Output</label><select id="icFormat" class="form-select"><option value="webp">WEBP (Paling Hemat)</option><option value="jpg" selected>JPG (Universal)</option><option value="png">PNG</option></select></div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Target Ukuran (Opsional)</label><input id="icTargetVal" type="number" min="5" class="form-control" placeholder="Contoh: 200"></div>' +
                '<div class="form-group"><label class="form-label">Satuan</label><select id="icTargetUnit" class="form-select"><option value="kb">KB</option><option value="mb">MB</option></select></div>' +
              '</div>' +
              '<div class="switch-row"><span>Pertahankan dimensi asli</span><label class="toggle-switch"><input id="icKeepDim" type="checkbox" checked><span class="toggle-slider"></span></label></div>' +
              '<div class="form-row hidden" id="icDimRow">' +
                '<div class="form-group"><label class="form-label">Max Width</label><input id="icMaxW" type="number" class="form-control" value="1920"></div>' +
                '<div class="form-group"><label class="form-label">Max Height</label><input id="icMaxH" type="number" class="form-control" value="1080"></div>' +
              '</div>' +
              '<div class="flex flex-wrap gap-2 mt-4">' +
                '<button class="btn btn-primary w-full" id="icRunBtn">Kompres Semua Gambar</button>' +
                '<button class="btn btn-success" style="flex:1" id="icDlBtn" disabled>Download</button>' +
                '<button class="btn btn-secondary" style="flex:1" id="icZipBtn" disabled>Download All ZIP</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      var dz = document.getElementById('icDropzone');
      var inp = document.getElementById('icInput');
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); addImgCompFiles(e.dataTransfer.files); };
      inp.onchange = function (e) { addImgCompFiles(e.target.files); inp.value = ''; };

      document.getElementById('icClearBtn').onclick = function () {
        imgCompFiles.forEach(function (x) { FCSP.URLManager.revoke(x.origUrl); FCSP.URLManager.revoke(x.outUrl); });
        imgCompFiles = []; imgCompSelected = null;
        refreshImgCompList();
      };

      document.querySelectorAll('#icPresets .preset-chip').forEach(function (c) {
        c.onclick = function () {
          document.querySelectorAll('#icPresets .preset-chip').forEach(function (x) { x.classList.remove('active'); });
          c.classList.add('active');
          var q = c.getAttribute('data-q');
          document.getElementById('icQuality').value = q;
          document.getElementById('icQualVal').textContent = q + '%';
        };
      });
      document.getElementById('icQuality').oninput = function (e) { document.getElementById('icQualVal').textContent = e.target.value + '%'; };
      document.getElementById('icKeepDim').onchange = function (e) { document.getElementById('icDimRow').classList.toggle('hidden', e.target.checked); };

      document.getElementById('icRunBtn').onclick = async function () {
        if (!imgCompFiles.length) return FCSP.toast('Upload gambar terlebih dahulu.', 'warning');
        var fmt = document.getElementById('icFormat').value;
        var baseQ = parseInt(document.getElementById('icQuality').value, 10) || 72;
        var targetVal = parseFloat(document.getElementById('icTargetVal').value) || 0;
        var targetBytes = targetVal > 0 ? targetVal * (document.getElementById('icTargetUnit').value === 'mb' ? 1048576 : 1024) : 0;
        var keepDim = document.getElementById('icKeepDim').checked;
        var maxW = parseInt(document.getElementById('icMaxW').value, 10) || 1920;
        var maxH = parseInt(document.getElementById('icMaxH').value, 10) || 1080;

        for (var i = 0; i < imgCompFiles.length; i++) {
          var item = imgCompFiles[i];
          var opts = { format: fmt, quality: baseQ, transparent: fmt !== 'jpg' };
          if (!keepDim && item.width && item.height) {
            var ratio = Math.min(1, maxW / item.width, maxH / item.height);
            opts.width = Math.max(1, Math.round(item.width * ratio));
            opts.height = Math.max(1, Math.round(item.height * ratio));
          }

          var best = await FCSP.ImageConverter.convertImage(item.file, opts);
          // Iterative binary-search quality adjustment if target size is set
          if (targetBytes > 0 && best.size > targetBytes && (fmt === 'jpg' || fmt === 'webp')) {
            var lo = 8, hi = baseQ;
            for (var step = 0; step < 6; step++) {
              var mid = Math.round((lo + hi) / 2);
              opts.quality = mid;
              var attempt = await FCSP.ImageConverter.convertImage(item.file, opts);
              if (attempt.size <= targetBytes) {
                best = attempt;
                lo = mid + 1;
              } else {
                best = attempt;
                hi = mid - 1;
              }
            }
          }

          if (item.outUrl) FCSP.URLManager.revoke(item.outUrl);
          item.outBlob = best.blob;
          item.outUrl = FCSP.URLManager.create(best.blob);
          item.outName = FCSP.sanitizeFileName(FCSP.getBaseName(item.file.name)) + '_compressed.' + fmt;

          FCSP.Storage.addHistory({
            fileName: item.outName, category: 'image',
            inputFormat: FCSP.getExt(item.file.name), outputFormat: fmt,
            inputSize: item.file.size, outputSize: best.size,
            status: 'completed', tool: 'Image Compressor'
          });
        }

        refreshImgCompList();
        renderImgCompPreview();
        FCSP.toast('Kompresi ' + imgCompFiles.length + ' gambar selesai!', 'success');
      };

      document.getElementById('icDlBtn').onclick = function () {
        if (imgCompSelected && imgCompSelected.outBlob) FCSP.downloadBlob(imgCompSelected.outBlob, imgCompSelected.outName);
      };
      document.getElementById('icZipBtn').onclick = async function () {
        var ready = imgCompFiles.filter(function (x) { return x.outBlob; });
        if (!ready.length) return;
        var zip = new global.JSZip();
        ready.forEach(function (x) { zip.file(x.outName, x.outBlob); });
        FCSP.downloadBlob(await zip.generateAsync({ type: 'blob' }), 'compressed-images.zip');
      };
    },

    // ================= VIDEO COMPRESSOR =================
    renderVideoCompressor: function () {
      var root = document.getElementById('page-video-compressor');
      if (!root) return;
      root.innerHTML =
        (!FCSP.isHostingMode ? '<div class="alert alert-warning"><div><strong>Local File Mode:</strong> Kompresi video menggunakan FFmpeg.wasm memerlukan Hosting Mode (HTTP/HTTPS atau localhost).</div></div>' : '') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">' +
          '<div class="card">' +
            '<div class="card-header"><div class="card-title">' + FCSP.Icons.video + ' File Video</div></div>' +
            '<div class="card-body">' +
              '<div class="dropzone compact" id="vcDropzone"><input type="file" id="vcInput" accept="video/*" hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.upload + '</div>' +
                '<div class="dropzone-title" style="font-size:13px;">Upload Video untuk Dikompres</div>' +
                '<div class="dropzone-sub">MP4, MKV, MOV, WEBM, AVI</div>' +
              '</div>' +
              '<div id="vcPreviewBox" class="mt-3"></div>' +
              '<div class="preview-metrics">' +
                '<div class="metric-box"><div class="label">Ukuran Asli</div><div class="val" id="vcOrigSize">-</div></div>' +
                '<div class="metric-box"><div class="label">Estimasi Output</div><div class="val" id="vcEstSize">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Aktual</div><div class="val savings" id="vcOutSize">-</div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header"><div class="card-title">Preset &amp; Pengaturan Kompresi Video</div></div>' +
            '<div class="card-body">' +
              '<div class="form-group"><label class="form-label">Preset Kompresi</label><select id="vcPreset" class="form-select">' +
                Object.keys(VIDEO_PRESETS).map(function (k) { return '<option value="' + k + '"' + (k === 'balanced' ? ' selected' : '') + '>' + VIDEO_PRESETS[k].label + '</option>'; }).join('') +
              '</select></div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Target Ukuran (MB, Opsional)</label><input id="vcTargetMB" type="number" step="0.5" min="1" class="form-control" placeholder="Otomatis dari preset"></div>' +
                '<div class="form-group"><label class="form-label">Resolusi</label><select id="vcRes" class="form-select"><option value="original">Original</option><option value="1080" selected>1080p</option><option value="720">720p</option><option value="480">480p</option><option value="360">360p</option></select></div>' +
              '</div>' +
              '<div class="form-row-3">' +
                '<div class="form-group"><label class="form-label">Video Bitrate</label><input id="vcVBit" class="form-control" value="2000k"></div>' +
                '<div class="form-group"><label class="form-label">Codec</label><select id="vcCodec" class="form-select"><option value="libx264">H.264 (MP4)</option><option value="libvpx-vp9">VP9 (WEBM)</option><option value="libvpx">VP8 (WEBM)</option></select></div>' +
                '<div class="form-group"><label class="form-label">FPS</label><select id="vcFps" class="form-select"><option value="original">Original</option><option value="30" selected>30 FPS</option><option value="24">24 FPS</option><option value="15">15 FPS</option></select></div>' +
              '</div>' +
              '<div class="progress-row mt-3"><span id="vcStage">Siap</span><span id="vcPct">0%</span></div>' +
              '<div class="progress-track"><div class="progress-fill" id="vcBar"></div></div>' +
              '<div class="flex gap-2 mt-4">' +
                '<button class="btn btn-primary" style="flex:1" id="vcRunBtn">Kompres Video</button>' +
                '<button class="btn btn-success" id="vcDlBtn" disabled>Download</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      var dz = document.getElementById('vcDropzone');
      var inp = document.getElementById('vcInput');
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidComp(e.dataTransfer.files[0]); };
      inp.onchange = function (e) { if (e.target.files[0]) loadVidComp(e.target.files[0]); inp.value = ''; };

      document.getElementById('vcPreset').onchange = function (e) {
        var p = VIDEO_PRESETS[e.target.value];
        if (!p) return;
        document.getElementById('vcRes').value = p.res;
        document.getElementById('vcVBit').value = p.vBitrate;
        document.getElementById('vcFps').value = p.fps;
        updateVidCompEstimate();
      };
      document.getElementById('vcTargetMB').oninput = updateVidCompEstimate;
      document.getElementById('vcVBit').oninput = updateVidCompEstimate;

      document.getElementById('vcRunBtn').onclick = async function () {
        if (!vidCompFile) return FCSP.toast('Upload file video terlebih dahulu.', 'warning');
        var stage = document.getElementById('vcStage');
        var pct = document.getElementById('vcPct');
        var bar = document.getElementById('vcBar');
        try {
          stage.textContent = 'Loading FFmpeg.wasm...';
          var ffmpeg = await FCSP.FFmpeg.ensureLoaded(null, function (p) {
            var v = Math.min(99, Math.max(0, Math.round(p * 100)));
            pct.textContent = v + '%'; bar.style.width = v + '%';
          });
          var inExt = FCSP.getExt(vidCompFile.name) || 'mp4';
          var codec = document.getElementById('vcCodec').value;
          var outExt = codec === 'libx264' ? 'mp4' : 'webm';
          var inName = 'vc_in_' + Date.now() + '.' + inExt;
          var outName = 'vc_out_' + Date.now() + '.' + outExt;

          stage.textContent = 'Reading file...';
          await ffmpeg.writeFile(inName, new Uint8Array(await vidCompFile.arrayBuffer()));

          var args = ['-i', inName, '-c:v', codec];
          var targetMB = parseFloat(document.getElementById('vcTargetMB').value) || 0;
          if (targetMB > 0 && vidCompDuration > 0) {
            var targetKbps = Math.max(150, Math.floor((targetMB * 8192) / vidCompDuration) - 128);
            args.push('-b:v', targetKbps + 'k');
          } else {
            args.push('-b:v', document.getElementById('vcVBit').value || '1500k');
          }
          var res = document.getElementById('vcRes').value;
          if (res !== 'original') args.push('-vf', 'scale=-2:' + res);
          var fps = document.getElementById('vcFps').value;
          if (fps !== 'original') args.push('-r', fps);
          args.push('-c:a', outExt === 'mp4' ? 'aac' : 'libopus', '-b:a', '128k', outName);

          stage.textContent = 'Encoding video...';
          await ffmpeg.exec(args);
          stage.textContent = 'Finalizing...';
          var data = await ffmpeg.readFile(outName);
          await ffmpeg.deleteFile(inName);
          await ffmpeg.deleteFile(outName);

          vidCompOutBlob = new Blob([data.buffer], { type: outExt === 'mp4' ? 'video/mp4' : 'video/webm' });
          document.getElementById('vcOutSize').textContent = FCSP.formatBytes(vidCompOutBlob.size);
          document.getElementById('vcDlBtn').disabled = false;
          pct.textContent = '100%'; bar.style.width = '100%'; stage.textContent = 'Completed!';

          FCSP.Storage.addHistory({
            fileName: FCSP.getBaseName(vidCompFile.name) + '_compressed.' + outExt,
            category: 'video', inputFormat: inExt, outputFormat: outExt,
            inputSize: vidCompFile.size, outputSize: vidCompOutBlob.size,
            status: 'completed', tool: 'Video Compressor'
          });
          FCSP.toast('Kompresi video selesai!', 'success');
        } catch (err) {
          stage.textContent = 'Error: ' + err.message;
          FCSP.toast(err.message, 'error', 6500);
        }
      };

      document.getElementById('vcDlBtn').onclick = function () {
        if (!vidCompOutBlob || !vidCompFile) return;
        var outExt = document.getElementById('vcCodec').value === 'libx264' ? 'mp4' : 'webm';
        FCSP.downloadBlob(vidCompOutBlob, FCSP.getBaseName(vidCompFile.name) + '_compressed.' + outExt);
      };
    },

    // ================= AUDIO COMPRESSOR =================
    renderAudioCompressor: function () {
      var root = document.getElementById('page-audio-compressor');
      if (!root) return;
      root.innerHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">' +
          '<div class="card">' +
            '<div class="card-header"><div class="card-title">' + FCSP.Icons.audio + ' Upload Audio</div></div>' +
            '<div class="card-body">' +
              '<div class="dropzone compact" id="acDropzone"><input type="file" id="acInput" accept="audio/*" hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.upload + '</div>' +
                '<div class="dropzone-title" style="font-size:13px;">Pilih File Audio</div><div class="dropzone-sub">MP3, WAV, OGG, M4A, FLAC — Kompresi MP3 berjalan di Local &amp; Hosting Mode!</div>' +
              '</div>' +
              '<div id="acInfo" class="mt-3 text-sm text-muted">Belum ada file audio dipilih.</div>' +
              '<div class="preview-metrics">' +
                '<div class="metric-box"><div class="label">Ukuran Asli</div><div class="val" id="acOrigSize">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Output</div><div class="val" id="acOutSize">-</div></div>' +
                '<div class="metric-box"><div class="label">Pengurangan</div><div class="val savings" id="acReduction">-</div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-header"><div class="card-title">Pengaturan Kompresi Audio</div></div>' +
            '<div class="card-body">' +
              '<div class="form-group"><label class="form-label">Target Bitrate MP3</label><select id="acBitrate" class="form-select"><option value="64">64 kbps (Suara / Podcast — Paling Kecil)</option><option value="96">96 kbps (Hemat)</option><option value="128" selected>128 kbps (Standar)</option><option value="192">192 kbps (Tinggi)</option></select></div>' +
              '<div class="form-group"><label class="form-label">Channel</label><select id="acChannel" class="form-select"><option value="2">Stereo (2 ch)</option><option value="1">Mono (1 ch — Lebih Kecil)</option></select></div>' +
              '<div class="progress-row mt-3"><span id="acStage">Siap</span><span id="acPct">0%</span></div>' +
              '<div class="progress-track"><div class="progress-fill" id="acBar"></div></div>' +
              '<div class="flex gap-2 mt-4">' +
                '<button class="btn btn-primary" style="flex:1" id="acRunBtn">Kompres Audio ke MP3</button>' +
                '<button class="btn btn-success" id="acDlBtn" disabled>Download MP3</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      var dz = document.getElementById('acDropzone');
      var inp = document.getElementById('acInput');
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) setAudComp(e.dataTransfer.files[0]); };
      inp.onchange = function (e) { if (e.target.files[0]) setAudComp(e.target.files[0]); inp.value = ''; };

      function setAudComp(f) {
        audCompFile = f; audCompOutBlob = null;
        document.getElementById('acOrigSize').textContent = FCSP.formatBytes(f.size);
        document.getElementById('acOutSize').textContent = '-';
        document.getElementById('acReduction').textContent = '-';
        document.getElementById('acInfo').textContent = f.name + ' (' + FCSP.formatBytes(f.size) + ')';
        document.getElementById('acDlBtn').disabled = true;
      }

      document.getElementById('acRunBtn').onclick = async function () {
        if (!audCompFile) return FCSP.toast('Upload file audio terlebih dahulu.', 'warning');
        var stage = document.getElementById('acStage');
        var pct = document.getElementById('acPct');
        var bar = document.getElementById('acBar');
        try {
          stage.textContent = 'Decoding audio...';
          var AudioCtx = window.AudioContext || window.webkitAudioContext;
          var actx = new AudioCtx();
          var ab = await audCompFile.arrayBuffer();
          var decoded = await actx.decodeAudioData(ab);
          var ch = parseInt(document.getElementById('acChannel').value, 10) || 2;
          var kbps = parseInt(document.getElementById('acBitrate').value, 10) || 128;

          // Downmix to mono if selected
          var targetBuf = decoded;
          if (ch === 1 && decoded.numberOfChannels > 1) {
            var offCtx = new OfflineAudioContext(1, decoded.length, decoded.sampleRate);
            var src = offCtx.createBufferSource();
            src.buffer = decoded;
            src.connect(offCtx.destination);
            src.start(0);
            targetBuf = await offCtx.startRendering();
          }

          stage.textContent = 'Encoding MP3 (' + kbps + ' kbps)...';
          audCompOutBlob = FCSP.AudioBinary.encodeMP3(targetBuf, kbps, function (p) {
            pct.textContent = p + '%'; bar.style.width = p + '%';
          });
          actx.close();

          var red = audCompFile.size > 0 ? Math.round((1 - audCompOutBlob.size / audCompFile.size) * 100) : 0;
          document.getElementById('acOutSize').textContent = FCSP.formatBytes(audCompOutBlob.size);
          document.getElementById('acReduction').textContent = (red >= 0 ? '-' + red + '%' : '+' + Math.abs(red) + '%');
          document.getElementById('acDlBtn').disabled = false;
          stage.textContent = 'Completed!';

          FCSP.Storage.addHistory({
            fileName: FCSP.getBaseName(audCompFile.name) + '_compressed.mp3',
            category: 'audio', inputFormat: FCSP.getExt(audCompFile.name), outputFormat: 'mp3',
            inputSize: audCompFile.size, outputSize: audCompOutBlob.size,
            status: 'completed', tool: 'Audio Compressor'
          });
          FCSP.toast('Kompresi audio selesai!', 'success');
        } catch (err) {
          stage.textContent = 'Error: ' + err.message;
          FCSP.toast(err.message, 'error');
        }
      };

      document.getElementById('acDlBtn').onclick = function () {
        if (audCompOutBlob && audCompFile) FCSP.downloadBlob(audCompOutBlob, FCSP.getBaseName(audCompFile.name) + '_compressed.mp3');
      };
    }
  };

  function addImgCompFiles(list) {
    Array.prototype.slice.call(list).forEach(function (f) {
      var item = { id: 'ic_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), file: f, origUrl: '', outBlob: null, outUrl: '', outName: '', width: 0, height: 0 };
      imgCompFiles.push(item);
      FCSP.ImageConverter.decodeFileToCanvas(f).then(function (c) {
        item.width = c.width; item.height = c.height;
        c.toBlob(function (b) {
          item.origUrl = FCSP.URLManager.create(b);
          if (!imgCompSelected) imgCompSelected = item;
          refreshImgCompList();
          renderImgCompPreview();
        }, 'image/png');
      });
    });
    refreshImgCompList();
  }

  function refreshImgCompList() {
    document.getElementById('icCount').textContent = imgCompFiles.length;
    var el = document.getElementById('icList');
    el.innerHTML = imgCompFiles.map(function (x) {
      var sel = (imgCompSelected && imgCompSelected.id === x.id) ? ' selected' : '';
      return '<div class="file-item' + sel + '" data-id="' + x.id + '">' +
        '<div class="file-thumb">' + (x.origUrl ? '<img src="' + x.origUrl + '" alt="">' : FCSP.Icons.image) + '</div>' +
        '<div class="file-meta"><div class="file-name">' + FCSP.escapeHtml(x.file.name) + '</div>' +
        '<div class="file-info">' + FCSP.formatBytes(x.file.size) + (x.outBlob ? ' &rarr; ' + FCSP.formatBytes(x.outBlob.size) : '') + '</div></div>' +
      '</div>';
    }).join('');
    el.querySelectorAll('.file-item').forEach(function (row) {
      row.onclick = function () {
        var id = row.getAttribute('data-id');
        imgCompSelected = imgCompFiles.find(function (x) { return x.id === id; });
        refreshImgCompList();
        renderImgCompPreview();
      };
    });
    document.getElementById('icZipBtn').disabled = !imgCompFiles.some(function (x) { return !!x.outBlob; });
  }

  function renderImgCompPreview() {
    var stage = document.getElementById('icStage');
    if (!imgCompSelected || !imgCompSelected.origUrl) {
      stage.innerHTML = '<div class="preview-empty">Upload gambar dan klik Kompres untuk melihat perbandingan Before/After</div>';
      return;
    }
    document.getElementById('icOrigSize').textContent = FCSP.formatBytes(imgCompSelected.file.size);
    document.getElementById('icDlBtn').disabled = !imgCompSelected.outBlob;
    if (imgCompSelected.outBlob && imgCompSelected.outUrl) {
      var pct = Math.round((1 - imgCompSelected.outBlob.size / imgCompSelected.file.size) * 100);
      document.getElementById('icCompSize').textContent = FCSP.formatBytes(imgCompSelected.outBlob.size);
      document.getElementById('icReduction').textContent = (pct >= 0 ? '-' + pct + '%' : '+' + Math.abs(pct) + '%');
      FCSP.initBeforeAfter(stage, imgCompSelected.origUrl, imgCompSelected.outUrl, 'Original', 'Compressed');
    } else {
      document.getElementById('icCompSize').textContent = 'Belum dikompres';
      document.getElementById('icReduction').textContent = '-';
      stage.innerHTML = '<img src="' + imgCompSelected.origUrl + '" alt="Preview">';
    }
  }

  function loadVidComp(f) {
    vidCompFile = f; vidCompOutBlob = null;
    document.getElementById('vcOrigSize').textContent = FCSP.formatBytes(f.size);
    document.getElementById('vcOutSize').textContent = '-';
    document.getElementById('vcDlBtn').disabled = true;
    var u = FCSP.URLManager.create(f);
    document.getElementById('vcPreviewBox').innerHTML = '<video id="vcVidEl" src="' + u + '" controls style="width:100%;max-height:220px;border-radius:8px;background:#000;"></video>';
    var v = document.getElementById('vcVidEl');
    v.onloadedmetadata = function () { vidCompDuration = v.duration || 0; updateVidCompEstimate(); };
  }

  function updateVidCompEstimate() {
    if (!vidCompDuration) { document.getElementById('vcEstSize').textContent = '-'; return; }
    var tMB = parseFloat(document.getElementById('vcTargetMB').value) || 0;
    if (tMB > 0) {
      document.getElementById('vcEstSize').textContent = '~' + tMB.toFixed(1) + ' MB';
    } else {
      var kbps = parseInt((document.getElementById('vcVBit').value || '1500').replace(/\D/g, ''), 10) || 1500;
      var estBytes = ((kbps + 128) * 1000 / 8) * vidCompDuration;
      document.getElementById('vcEstSize').textContent = '~' + FCSP.formatBytes(estBytes);
    }
  }
})(window);
