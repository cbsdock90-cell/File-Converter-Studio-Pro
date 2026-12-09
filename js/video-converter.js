/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Video Converter & 5 Multimedia Extra Tools
   (Video Converter, Video to GIF, Video to Audio, Video to Image, Image to Video, Image to PDF)
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  var vidState = { files: [], selectedId: null, replaceAudioFile: null, wmLogoFile: null };

  // Format -> genuinely supported codecs in FFmpeg.wasm core
  var VIDEO_FORMAT_CODECS = {
    mp4: [{ v: 'libx264', l: 'H.264 (AVC)' }, { v: 'mpeg4', l: 'MPEG-4' }],
    webm: [{ v: 'libvpx-vp9', l: 'VP9' }, { v: 'libvpx', l: 'VP8' }],
    mkv: [{ v: 'libx264', l: 'H.264 (AVC)' }, { v: 'libvpx-vp9', l: 'VP9' }, { v: 'mpeg4', l: 'MPEG-4' }],
    mov: [{ v: 'libx264', l: 'H.264 (AVC)' }, { v: 'mpeg4', l: 'MPEG-4' }],
    avi: [{ v: 'mpeg4', l: 'MPEG-4' }, { v: 'libx264', l: 'H.264' }],
    flv: [{ v: 'libx264', l: 'H.264' }],
    mpeg: [{ v: 'mpeg2video', l: 'MPEG-2' }],
    mpg: [{ v: 'mpeg2video', l: 'MPEG-2' }],
    m4v: [{ v: 'libx264', l: 'H.264' }],
    ts: [{ v: 'libx264', l: 'H.264' }, { v: 'mpeg2video', l: 'MPEG-2' }],
    '3gp': [{ v: 'mpeg4', l: 'MPEG-4' }],
    gif: [{ v: 'gif', l: 'GIF Animation' }]
  };

  FCSP.VideoConverter = {
    init: function () {
      this.renderVideoConverter();
      this.renderVideoToGif();
      this.renderVideoToAudio();
      this.renderVideoToImage();
      this.renderImageToVideo();
      this.renderImageToPdf();
    },

    addFiles: function (fileList) {
      var self = this;
      Array.prototype.slice.call(fileList).forEach(function (f) {
        var v = FCSP.validateFile(f, 800);
        if (!v.ok) { FCSP.toast(f.name + ': ' + v.error, 'error'); return; }
        var item = {
          id: 'vid_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          file: f,
          origUrl: FCSP.URLManager.create(f),
          outBlob: null,
          outUrl: '',
          outName: '',
          duration: 0,
          width: 0,
          height: 0
        };
        vidState.files.push(item);
        if (!vidState.selectedId) self.selectFile(item.id);
      });
      this.updateFileList();
    },

    // ================= 1. VIDEO CONVERTER =================
    renderVideoConverter: function () {
      var root = document.getElementById('page-video-converter');
      if (!root) return;
      root.innerHTML =
        (!FCSP.isHostingMode ? '<div class="alert alert-warning"><div><strong>Local File Mode:</strong> Browser memblokir WebAssembly Worker FFmpeg pada protokol <code>file://</code>. Upload aplikasi ke hosting cPanel (HTTP/HTTPS) atau jalankan server lokal HTTP agar Video Converter FFmpeg.wasm aktif penuh.</div></div>' : '') +
        '<div class="converter-workspace">' +
          '<div class="panel">' +
            '<div class="panel-header"><span>Daftar Video (<span id="vidCount">0</span>)</span><button class="btn btn-ghost btn-sm" id="vidClearBtn">Hapus</button></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="dropzone compact" id="vidDropzone"><input type="file" id="vidFileInput" accept="video/*,.mkv,.mov,.avi,.flv,.wmv,.ts,.3gp" multiple hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.video + '</div>' +
                '<div class="dropzone-title" style="font-size:13px;">Tambah Video</div>' +
                '<div class="dropzone-sub" style="font-size:11px;">MP4, MKV, MOV, AVI, WEBM, FLV, MPEG, TS, 3GP</div>' +
              '</div>' +
              '<div class="file-list" id="vidFileList"></div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header"><span>Preview Video (Original &amp; Hasil)</span></div>' +
            '<div class="panel-body">' +
              '<div class="tabs" id="vidPrevTabs">' +
                '<button class="tab-btn active" data-vtab="orig">Original Video</button>' +
                '<button class="tab-btn" data-vtab="out">Converted Video</button>' +
              '</div>' +
              '<div class="preview-stage" style="background:#000;min-height:290px;">' +
                '<video id="vidOrigPlayer" controls style="width:100%;max-height:340px;"></video>' +
                '<video id="vidOutPlayer" controls class="hidden" style="width:100%;max-height:340px;"></video>' +
              '</div>' +
              '<div class="preview-metrics">' +
                '<div class="metric-box"><div class="label">Durasi &amp; Resolusi</div><div class="val" id="vidMetaInfo">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Asli</div><div class="val" id="vidMetaIn">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Output</div><div class="val savings" id="vidMetaOut">-</div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header"><span>Pengaturan Video</span></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="tabs" id="vidSetTabs">' +
                '<button class="tab-btn active" data-vst="format">Format &amp; Codec</button>' +
                '<button class="tab-btn" data-vst="audio">Audio &amp; Quality</button>' +
                '<button class="tab-btn" data-vst="extra">Edit &amp; Trim</button>' +
              '</div>' +

              '<div class="tab-panel active" id="vidTab-format">' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Output Format</label><select id="vidOutFmt" class="form-select">' +
                    Object.keys(VIDEO_FORMAT_CODECS).map(function (k) { return '<option value="' + k + '">' + k.toUpperCase() + '</option>'; }).join('') +
                  '</select></div>' +
                  '<div class="form-group"><label class="form-label">Video Codec</label><select id="vidCodec" class="form-select"></select></div>' +
                '</div>' +
                '<div class="form-group"><label class="form-label">Nama File Output</label><input id="vidOutName" class="form-control" placeholder="Otomatis"></div>' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Resolusi</label><select id="vidRes" class="form-select">' +
                    '<option value="original">Original</option><option value="2160">2160p 4K</option><option value="1440">1440p 2K</option><option value="1080">1080p Full HD</option><option value="720">720p HD</option><option value="480">480p</option><option value="360">360p</option><option value="240">240p</option><option value="144">144p</option>' +
                  '</select></div>' +
                  '<div class="form-group"><label class="form-label">Frame Rate</label><select id="vidFps" class="form-select">' +
                    '<option value="original">Original FPS</option><option value="60">60 FPS</option><option value="50">50 FPS</option><option value="30">30 FPS</option><option value="25">25 FPS</option><option value="24">24 FPS</option><option value="15">15 FPS</option>' +
                  '</select></div>' +
                '</div>' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Video Bitrate</label><select id="vidBitrate" class="form-select"><option value="auto">Auto (CRF)</option><option value="8000k">8000k</option><option value="4000k">4000k</option><option value="2000k">2000k</option><option value="1000k">1000k</option><option value="500k">500k</option></select></div>' +
                  '<div class="form-group"><label class="form-label">Encoding Speed</label><select id="vidPreset" class="form-select"><option value="ultrafast">Ultrafast</option><option value="veryfast" selected>Veryfast</option><option value="fast">Fast</option><option value="medium">Medium</option></select></div>' +
                '</div>' +
              '</div>' +

              '<div class="tab-panel" id="vidTab-audio">' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Audio Codec</label><select id="vidACodec" class="form-select"><option value="aac">AAC</option><option value="libmp3lame">MP3</option><option value="libopus">Opus</option><option value="copy">Copy</option></select></div>' +
                  '<div class="form-group"><label class="form-label">Audio Bitrate</label><select id="vidABitrate" class="form-select"><option value="64k">64k</option><option value="128k" selected>128k</option><option value="192k">192k</option><option value="320k">320k</option></select></div>' +
                '</div>' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Channel</label><select id="vidACh" class="form-select"><option value="2">Stereo</option><option value="1">Mono</option></select></div>' +
                  '<div class="form-group"><label class="form-label">Sample Rate</label><select id="vidASR" class="form-select"><option value="48000">48000 Hz</option><option value="44100">44100 Hz</option></select></div>' +
                '</div>' +
                '<div class="switch-row"><span>Hilangkan Audio (Mute)</span><label class="toggle-switch"><input id="vidMute" type="checkbox"><span class="toggle-slider"></span></label></div>' +
                '<div class="form-group"><label class="form-label">Ganti Audio Video (Opsional)</label><input id="vidReplaceAudio" type="file" accept="audio/*" class="form-control"></div>' +
              '</div>' +

              '<div class="tab-panel" id="vidTab-extra">' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Trim Mulai (dtk)</label><input id="vidTrimS" type="number" min="0" step="0.1" value="0" class="form-control"></div>' +
                  '<div class="form-group"><label class="form-label">Trim Selesai (0=akhir)</label><input id="vidTrimE" type="number" min="0" step="0.1" value="0" class="form-control"></div>' +
                '</div>' +
                '<div class="form-row">' +
                  '<div class="form-group"><label class="form-label">Rotate</label><select id="vidRot" class="form-select"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></div>' +
                  '<div class="form-group"><label class="form-label">Speed</label><select id="vidSpeed" class="form-select"><option value="0.5">0.5x</option><option value="1" selected>1.0x</option><option value="1.5">1.5x</option><option value="2">2.0x</option></select></div>' +
                '</div>' +
                '<div class="form-row">' +
                  '<div class="switch-row"><span>Flip H</span><label class="toggle-switch"><input id="vidFlipH" type="checkbox"><span class="toggle-slider"></span></label></div>' +
                  '<div class="switch-row"><span>Flip V</span><label class="toggle-switch"><input id="vidFlipV" type="checkbox"><span class="toggle-slider"></span></label></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="converter-bottom">' +
          '<div class="progress-row"><span id="vidStage">Siap mengonversi video</span><span id="vidPct" style="font-family:var(--font-mono);font-weight:700;">0%</span></div>' +
          '<div class="progress-track"><div class="progress-fill" id="vidBar"></div></div>' +
          '<div class="conversion-log" id="vidLog"></div>' +
          '<div class="flex flex-wrap justify-between gap-2 mt-3">' +
            '<div class="flex flex-wrap gap-2">' +
              '<button class="btn btn-primary" id="vidConvertBtn">Konversi Video</button>' +
              '<button class="btn btn-danger-outline" id="vidCancelBtn">Cancel</button>' +
              '<button class="btn btn-ghost btn-sm" id="vidToggleLogBtn">Log</button>' +
            '</div>' +
            '<button class="btn btn-success" id="vidDownloadBtn" disabled>Download Video</button>' +
          '</div>' +
        '</div>';

      this.bindVideoEvents();
    },

    bindVideoEvents: function () {
      var self = this;
      var dz = document.getElementById('vidDropzone');
      var inp = document.getElementById('vidFileInput');
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); self.addFiles(e.dataTransfer.files); };
      inp.onchange = function (e) { self.addFiles(e.target.files); inp.value = ''; };

      function populateCodecs() {
        var fmt = document.getElementById('vidOutFmt').value;
        var list = VIDEO_FORMAT_CODECS[fmt] || [{ v: 'libx264', l: 'H.264' }];
        document.getElementById('vidCodec').innerHTML = list.map(function (c) {
          return '<option value="' + c.v + '">' + c.l + '</option>';
        }).join('');
        if (fmt === 'webm') document.getElementById('vidACodec').value = 'libopus';
        else if (fmt === 'mp4' || fmt === 'mov' || fmt === 'm4v') document.getElementById('vidACodec').value = 'aac';
      }
      document.getElementById('vidOutFmt').onchange = populateCodecs;
      populateCodecs();

      document.querySelectorAll('#vidSetTabs .tab-btn').forEach(function (b) {
        b.onclick = function () {
          document.querySelectorAll('#vidSetTabs .tab-btn').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          var t = b.getAttribute('data-vst');
          ['format', 'audio', 'extra'].forEach(function (n) { document.getElementById('vidTab-' + n).classList.toggle('active', n === t); });
        };
      });

      document.querySelectorAll('#vidPrevTabs .tab-btn').forEach(function (b) {
        b.onclick = function () {
          document.querySelectorAll('#vidPrevTabs .tab-btn').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          var showOut = b.getAttribute('data-vtab') === 'out';
          document.getElementById('vidOrigPlayer').classList.toggle('hidden', showOut);
          document.getElementById('vidOutPlayer').classList.toggle('hidden', !showOut);
        };
      });

      document.getElementById('vidReplaceAudio').onchange = function (e) { vidState.replaceAudioFile = e.target.files[0] || null; };
      document.getElementById('vidToggleLogBtn').onclick = function () { document.getElementById('vidLog').classList.toggle('open'); };
      document.getElementById('vidCancelBtn').onclick = function () {
        FCSP.FFmpeg.terminate();
        document.getElementById('vidStage').textContent = 'Cancelled.';
        FCSP.toast('Proses konversi dibatalkan.', 'warning');
      };
      document.getElementById('vidClearBtn').onclick = function () {
        vidState.files.forEach(function (x) { FCSP.URLManager.revoke(x.origUrl); FCSP.URLManager.revoke(x.outUrl); });
        vidState.files = []; vidState.selectedId = null; self.updateFileList();
      };
      document.getElementById('vidConvertBtn').onclick = function () { self.runVideoConversion(); };
      document.getElementById('vidDownloadBtn').onclick = function () {
        var cur = vidState.files.find(function (x) { return x.id === vidState.selectedId; });
        if (cur && cur.outBlob) FCSP.downloadBlob(cur.outBlob, cur.outName);
      };
    },

    selectFile: function (id) {
      vidState.selectedId = id;
      var cur = vidState.files.find(function (x) { return x.id === id; });
      this.updateFileList();
      if (!cur) return;
      var origP = document.getElementById('vidOrigPlayer');
      origP.src = cur.origUrl;
      origP.onloadedmetadata = function () {
        cur.duration = origP.duration; cur.width = origP.videoWidth; cur.height = origP.videoHeight;
        document.getElementById('vidMetaInfo').textContent = FCSP.formatDuration(cur.duration) + ' • ' + cur.width + '×' + cur.height;
      };
      document.getElementById('vidMetaIn').textContent = FCSP.formatBytes(cur.file.size);
      document.getElementById('vidMetaOut').textContent = cur.outBlob ? FCSP.formatBytes(cur.outBlob.size) : '-';
      document.getElementById('vidOutName').value = FCSP.getBaseName(cur.file.name);
      document.getElementById('vidDownloadBtn').disabled = !cur.outBlob;
    },

    updateFileList: function () {
      var self = this;
      document.getElementById('vidCount').textContent = vidState.files.length;
      var el = document.getElementById('vidFileList');
      el.innerHTML = vidState.files.map(function (f) {
        return '<div class="file-item' + (f.id === vidState.selectedId ? ' selected' : '') + '" data-id="' + f.id + '">' +
          '<div class="file-thumb">' + FCSP.Icons.video + '</div>' +
          '<div class="file-meta"><div class="file-name">' + FCSP.escapeHtml(f.file.name) + '</div>' +
          '<div class="file-info">' + FCSP.formatBytes(f.file.size) + (f.outBlob ? ' • ✓' : '') + '</div></div>' +
        '</div>';
      }).join('');
      el.querySelectorAll('.file-item').forEach(function (r) { r.onclick = function () { self.selectFile(r.getAttribute('data-id')); }; });
    },

    runVideoConversion: async function () {
      var cur = vidState.files.find(function (x) { return x.id === vidState.selectedId; });
      if (!cur) return FCSP.toast('Upload file video terlebih dahulu.', 'warning');
      var stage = document.getElementById('vidStage');
      var pct = document.getElementById('vidPct');
      var bar = document.getElementById('vidBar');
      var logEl = document.getElementById('vidLog');
      logEl.textContent = '';
      var t0 = performance.now();

      try {
        stage.textContent = 'Loading FFmpeg.wasm...';
        var ffmpeg = await FCSP.FFmpeg.ensureLoaded(
          function (msg) { logEl.textContent += msg + '\n'; logEl.scrollTop = logEl.scrollHeight; },
          function (p) {
            var v = Math.min(99, Math.max(0, Math.round(p * 100)));
            var elapsed = (performance.now() - t0) / 1000;
            var eta = v > 2 ? Math.round((elapsed / v) * (100 - v)) : 0;
            pct.textContent = v + '% (' + elapsed.toFixed(0) + 's' + (eta ? ' • ETA ' + eta + 's' : '') + ')';
            bar.style.width = v + '%';
          }
        );

        var inExt = FCSP.getExt(cur.file.name) || 'mp4';
        var outFmt = document.getElementById('vidOutFmt').value;
        var inName = 'v_in_' + Date.now() + '.' + inExt;
        var outName = 'v_out_' + Date.now() + '.' + outFmt;

        stage.textContent = 'Reading file...';
        await ffmpeg.writeFile(inName, new Uint8Array(await cur.file.arrayBuffer()));

        var args = [];
        var ts = parseFloat(document.getElementById('vidTrimS').value) || 0;
        var te = parseFloat(document.getElementById('vidTrimE').value) || 0;
        if (ts > 0) args.push('-ss', '' + ts);
        args.push('-i', inName);
        if (te > ts) args.push('-to', '' + (te - ts));

        var hasRepAud = !!vidState.replaceAudioFile;
        var repName = '';
        if (hasRepAud) {
          repName = 'rep_aud.' + (FCSP.getExt(vidState.replaceAudioFile.name) || 'mp3');
          await ffmpeg.writeFile(repName, new Uint8Array(await vidState.replaceAudioFile.arrayBuffer()));
          args.push('-i', repName, '-map', '0:v', '-map', '1:a', '-shortest');
        }

        var vf = [];
        var res = document.getElementById('vidRes').value;
        if (res !== 'original') vf.push('scale=-2:' + res);
        var rot = document.getElementById('vidRot').value;
        if (rot === '90') vf.push('transpose=1');
        else if (rot === '180') vf.push('transpose=1,transpose=1');
        else if (rot === '270') vf.push('transpose=2');
        if (document.getElementById('vidFlipH').checked) vf.push('hflip');
        if (document.getElementById('vidFlipV').checked) vf.push('vflip');
        var spd = parseFloat(document.getElementById('vidSpeed').value) || 1;
        if (spd !== 1) vf.push('setpts=' + (1 / spd).toFixed(3) + '*PTS');
        if (vf.length) args.push('-vf', vf.join(','));

        var fps = document.getElementById('vidFps').value;
        if (fps !== 'original') args.push('-r', fps);

        if (outFmt !== 'gif') {
          var vCodec = document.getElementById('vidCodec').value;
          args.push('-c:v', vCodec);
          var vBit = document.getElementById('vidBitrate').value;
          if (vBit !== 'auto') args.push('-b:v', vBit);
          if (vCodec === 'libx264') args.push('-preset', document.getElementById('vidPreset').value);

          if (document.getElementById('vidMute').checked && !hasRepAud) {
            args.push('-an');
          } else {
            args.push('-c:a', document.getElementById('vidACodec').value, '-b:a', document.getElementById('vidABitrate').value, '-ac', document.getElementById('vidACh').value, '-ar', document.getElementById('vidASR').value);
          }
        }
        args.push(outName);

        stage.textContent = 'Encoding ' + outFmt.toUpperCase() + '...';
        await ffmpeg.exec(args);
        stage.textContent = 'Finalizing...';
        var data = await ffmpeg.readFile(outName);
        await ffmpeg.deleteFile(inName);
        await ffmpeg.deleteFile(outName);
        if (repName) try { await ffmpeg.deleteFile(repName); } catch (e) {}

        var mime = outFmt === 'gif' ? 'image/gif' : (outFmt === 'webm' ? 'video/webm' : 'video/mp4');
        cur.outBlob = new Blob([data.buffer], { type: mime });
        if (cur.outUrl) FCSP.URLManager.revoke(cur.outUrl);
        cur.outUrl = FCSP.URLManager.create(cur.outBlob);
        var customBase = document.getElementById('vidOutName').value.trim() || FCSP.getBaseName(cur.file.name);
        cur.outName = FCSP.sanitizeFileName(customBase) + '.' + outFmt;

        document.getElementById('vidOutPlayer').src = cur.outUrl;
        document.getElementById('vidMetaOut').textContent = FCSP.formatBytes(cur.outBlob.size);
        document.getElementById('vidDownloadBtn').disabled = false;
        pct.textContent = '100%'; bar.style.width = '100%';
        stage.textContent = 'Completed in ' + ((performance.now() - t0) / 1000).toFixed(1) + 's!';

        FCSP.Storage.addHistory({
          fileName: cur.outName, category: 'video', inputFormat: inExt, outputFormat: outFmt,
          inputSize: cur.file.size, outputSize: cur.outBlob.size, status: 'completed', tool: 'Video Converter'
        });
        this.updateFileList();
        FCSP.toast('Konversi video selesai!', 'success');
      } catch (err) {
        stage.textContent = 'Error: ' + err.message;
        FCSP.toast(err.message, 'error', 6500);
      }
    },

    // ================= 2. VIDEO TO GIF =================
    renderVideoToGif: function () {
      var root = document.getElementById('page-video-to-gif');
      if (!root) return;
      var gifFile = null, gifBlob = null;
      root.innerHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">' +
          '<div class="card"><div class="card-header"><div class="card-title">' + FCSP.Icons.gif + ' Video to GIF</div></div><div class="card-body">' +
            '<div class="dropzone compact" id="v2gDrop"><input type="file" id="v2gInput" accept="video/*" hidden><div class="dropzone-icon">' + FCSP.Icons.upload + '</div><div class="dropzone-title" style="font-size:13px;">Pilih Video</div></div>' +
            '<video id="v2gVideo" controls class="w-full mt-3" style="max-height:220px;border-radius:8px;background:#000;"></video>' +
            '<div id="v2gPreview" class="mt-3" style="text-align:center;"></div>' +
          '</div></div>' +
          '<div class="card"><div class="card-header"><div class="card-title">Pengaturan Animasi GIF</div></div><div class="card-body">' +
            '<div class="form-row"><div class="form-group"><label class="form-label">Mulai (dtk)</label><input id="v2gStart" type="number" min="0" step="0.1" value="0" class="form-control"></div><div class="form-group"><label class="form-label">Durasi (dtk)</label><input id="v2gDur" type="number" min="0.5" max="20" step="0.5" value="3" class="form-control"></div></div>' +
            '<div class="form-row"><div class="form-group"><label class="form-label">FPS</label><select id="v2gFps" class="form-select"><option value="8">8 FPS</option><option value="10" selected>10 FPS</option><option value="15">15 FPS</option></select></div><div class="form-group"><label class="form-label">Lebar GIF (px)</label><input id="v2gWidth" type="number" value="480" min="64" max="1080" class="form-control"></div></div>' +
            '<div class="progress-row mt-3"><span id="v2gStage">Siap</span><span id="v2gPct">0%</span></div><div class="progress-track"><div class="progress-fill" id="v2gBar"></div></div>' +
            '<div class="flex gap-2 mt-4"><button class="btn btn-primary" style="flex:1" id="v2gRunBtn">Buat GIF</button><button class="btn btn-success" id="v2gDlBtn" disabled>Download GIF</button></div>' +
          '</div></div>' +
        '</div>';

      var dz = document.getElementById('v2gDrop'), inp = document.getElementById('v2gInput');
      dz.onclick = function () { inp.click(); };
      inp.onchange = function (e) {
        gifFile = e.target.files[0];
        if (gifFile) document.getElementById('v2gVideo').src = FCSP.URLManager.create(gifFile);
      };

      document.getElementById('v2gRunBtn').onclick = async function () {
        if (!gifFile) return FCSP.toast('Pilih file video terlebih dahulu.', 'warning');
        var st = document.getElementById('v2gStage'), pct = document.getElementById('v2gPct'), bar = document.getElementById('v2gBar');
        try {
          var start = parseFloat(document.getElementById('v2gStart').value) || 0;
          var dur = parseFloat(document.getElementById('v2gDur').value) || 3;
          var fps = parseInt(document.getElementById('v2gFps').value, 10) || 10;
          var w = parseInt(document.getElementById('v2gWidth').value, 10) || 480;

          st.textContent = 'Loading FFmpeg.wasm...';
          var ffmpeg = await FCSP.FFmpeg.ensureLoaded(null, function (p) {
            var v = Math.min(99, Math.max(0, Math.round(p * 100))); pct.textContent = v + '%'; bar.style.width = v + '%';
          });
          var inName = 'g_in.' + (FCSP.getExt(gifFile.name) || 'mp4');
          await ffmpeg.writeFile(inName, new Uint8Array(await gifFile.arrayBuffer()));
          st.textContent = 'Encoding GIF...';
          await ffmpeg.exec(['-ss', '' + start, '-t', '' + dur, '-i', inName, '-vf', 'fps=' + fps + ',scale=' + w + ':-1:flags=lanczos', '-loop', '0', 'out.gif']);
          var data = await ffmpeg.readFile('out.gif');
          await ffmpeg.deleteFile(inName); await ffmpeg.deleteFile('out.gif');
          gifBlob = new Blob([data.buffer], { type: 'image/gif' });
          document.getElementById('v2gPreview').innerHTML = '<img src="' + FCSP.URLManager.create(gifBlob) + '" style="max-width:100%;max-height:200px;border-radius:8px;" alt="GIF">';
          document.getElementById('v2gDlBtn').disabled = false;
          pct.textContent = '100%'; bar.style.width = '100%'; st.textContent = 'Completed (' + FCSP.formatBytes(gifBlob.size) + ')!';
          FCSP.Storage.addHistory({ fileName: FCSP.getBaseName(gifFile.name) + '.gif', category: 'video', inputFormat: FCSP.getExt(gifFile.name), outputFormat: 'gif', inputSize: gifFile.size, outputSize: gifBlob.size, status: 'completed', tool: 'Video to GIF' });
        } catch (err) {
          st.textContent = 'Error: ' + err.message;
          FCSP.toast(err.message, 'error', 6500);
        }
      };
      document.getElementById('v2gDlBtn').onclick = function () { if (gifBlob && gifFile) FCSP.downloadBlob(gifBlob, FCSP.getBaseName(gifFile.name) + '.gif'); };
    },

    // ================= 3. VIDEO TO AUDIO =================
    renderVideoToAudio: function () {
      var root = document.getElementById('page-video-to-audio');
      if (!root) return;
      var vFile = null, aBlob = null;
      root.innerHTML =
        '<div class="card"><div class="card-header"><div class="card-title">' + FCSP.Icons.audio + ' Video to Audio Extractor</div></div><div class="card-body">' +
          '<div class="dropzone compact" id="v2aDrop"><input type="file" id="v2aInput" accept="video/*" hidden><div class="dropzone-icon">' + FCSP.Icons.upload + '</div><div class="dropzone-title" style="font-size:13px;">Pilih Video untuk Ekstrak Audio</div></div>' +
          '<div class="form-row-3 mt-3">' +
            '<div class="form-group"><label class="form-label">Format Audio</label><select id="v2aFmt" class="form-select"><option value="mp3">MP3</option><option value="wav">WAV</option><option value="aac">AAC</option><option value="flac">FLAC</option><option value="ogg">OGG</option></select></div>' +
            '<div class="form-group"><label class="form-label">Mulai (dtk)</label><input id="v2aStart" type="number" min="0" value="0" class="form-control"></div>' +
            '<div class="form-group"><label class="form-label">Selesai (0=akhir)</label><input id="v2aEnd" type="number" min="0" value="0" class="form-control"></div>' +
          '</div>' +
          '<div class="progress-row"><span id="v2aStage">Siap</span><span id="v2aPct">0%</span></div><div class="progress-track"><div class="progress-fill" id="v2aBar"></div></div>' +
          '<audio id="v2aPlayer" controls class="w-full mt-3"></audio>' +
          '<div class="flex gap-2 mt-3"><button class="btn btn-primary" id="v2aRunBtn">Ekstrak Audio</button><button class="btn btn-success" id="v2aDlBtn" disabled>Download Audio</button></div>' +
        '</div></div>';

      document.getElementById('v2aDrop').onclick = function () { document.getElementById('v2aInput').click(); };
      document.getElementById('v2aInput').onchange = function (e) { vFile = e.target.files[0]; if (vFile) document.getElementById('v2aStage').textContent = 'File siap: ' + vFile.name; };
      document.getElementById('v2aRunBtn').onclick = async function () {
        if (!vFile) return FCSP.toast('Pilih file video terlebih dahulu.', 'warning');
        var st = document.getElementById('v2aStage'), pct = document.getElementById('v2aPct'), bar = document.getElementById('v2aBar');
        try {
          st.textContent = 'Loading FFmpeg.wasm...';
          var ffmpeg = await FCSP.FFmpeg.ensureLoaded(null, function (p) { var v = Math.min(99, Math.round(p * 100)); pct.textContent = v + '%'; bar.style.width = v + '%'; });
          var fmt = document.getElementById('v2aFmt').value;
          var inName = 'va_in.' + (FCSP.getExt(vFile.name) || 'mp4');
          var outName = 'va_out.' + fmt;
          await ffmpeg.writeFile(inName, new Uint8Array(await vFile.arrayBuffer()));
          var args = [];
          var s = parseFloat(document.getElementById('v2aStart').value) || 0;
          var e = parseFloat(document.getElementById('v2aEnd').value) || 0;
          if (s > 0) args.push('-ss', '' + s);
          args.push('-i', inName, '-vn');
          if (e > s) args.push('-to', '' + (e - s));
          args.push(outName);
          st.textContent = 'Extracting audio...';
          await ffmpeg.exec(args);
          var data = await ffmpeg.readFile(outName);
          await ffmpeg.deleteFile(inName); await ffmpeg.deleteFile(outName);
          aBlob = new Blob([data.buffer], { type: 'audio/' + (fmt === 'mp3' ? 'mpeg' : fmt) });
          document.getElementById('v2aPlayer').src = FCSP.URLManager.create(aBlob);
          document.getElementById('v2aDlBtn').disabled = false;
          pct.textContent = '100%'; bar.style.width = '100%'; st.textContent = 'Completed (' + FCSP.formatBytes(aBlob.size) + ')!';
          FCSP.Storage.addHistory({ fileName: FCSP.getBaseName(vFile.name) + '.' + fmt, category: 'audio', inputFormat: FCSP.getExt(vFile.name), outputFormat: fmt, inputSize: vFile.size, outputSize: aBlob.size, status: 'completed', tool: 'Video to Audio' });
        } catch (err) { st.textContent = 'Error: ' + err.message; FCSP.toast(err.message, 'error', 6500); }
      };
      document.getElementById('v2aDlBtn').onclick = function () { if (aBlob && vFile) FCSP.downloadBlob(aBlob, FCSP.getBaseName(vFile.name) + '.' + document.getElementById('v2aFmt').value); };
    },

    // ================= 4. VIDEO TO IMAGE (Works in BOTH Local & Hosting Mode!) =================
    renderVideoToImage: function () {
      var root = document.getElementById('page-video-to-image');
      if (!root) return;
      var frames = [];
      root.innerHTML =
        '<div class="card"><div class="card-header"><div class="card-title">' + FCSP.Icons.film + ' Video to Image Frame Extractor</div></div><div class="card-body">' +
          '<div class="dropzone compact" id="v2iDrop"><input type="file" id="v2iInput" accept="video/*" hidden><div class="dropzone-icon">' + FCSP.Icons.upload + '</div><div class="dropzone-title" style="font-size:13px;">Pilih Video (Berjalan di Local &amp; Hosting Mode)</div></div>' +
          '<video id="v2iVideo" controls class="w-full mt-3" style="max-height:240px;border-radius:8px;background:#000;"></video>' +
          '<div class="form-row-3 mt-3">' +
            '<div class="form-group"><label class="form-label">Mode Ekstrak</label><select id="v2iMode" class="form-select"><option value="single">1 Frame Saat Ini</option><option value="interval" selected>Setiap Interval Detik</option></select></div>' +
            '<div class="form-group"><label class="form-label">Interval (detik)</label><input id="v2iInterval" type="number" min="0.2" step="0.5" value="1" class="form-control"></div>' +
            '<div class="form-group"><label class="form-label">Format Gambar</label><select id="v2iFmt" class="form-select"><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WEBP</option></select></div>' +
          '</div>' +
          '<div class="flex gap-2 mt-2"><button class="btn btn-primary" id="v2iRunBtn">Ambil Frame</button><button class="btn btn-success" id="v2iZipBtn" disabled>Download Semua Frame (ZIP)</button></div>' +
          '<div id="v2iGrid" class="sortable-grid mt-3"></div>' +
        '</div></div>';

      var video = document.getElementById('v2iVideo');
      document.getElementById('v2iDrop').onclick = function () { document.getElementById('v2iInput').click(); };
      document.getElementById('v2iInput').onchange = function (e) { if (e.target.files[0]) video.src = FCSP.URLManager.create(e.target.files[0]); };

      document.getElementById('v2iRunBtn').onclick = async function () {
        if (!video.src || !video.videoWidth) return FCSP.toast('Muat video terlebih dahulu.', 'warning');
        frames = [];
        var fmt = document.getElementById('v2iFmt').value;
        var mime = fmt === 'jpg' ? 'image/jpeg' : (fmt === 'webp' ? 'image/webp' : 'image/png');
        var mode = document.getElementById('v2iMode').value;
        var c = document.createElement('canvas');
        c.width = video.videoWidth; c.height = video.videoHeight;
        var ctx = c.getContext('2d');

        async function grabAt(t, idx) {
          video.currentTime = t;
          await new Promise(function (res) { video.onseeked = res; });
          ctx.drawImage(video, 0, 0, c.width, c.height);
          var blob = await new Promise(function (res) { c.toBlob(res, mime, 0.92); });
          frames.push({ name: 'frame_' + String(idx).padStart(3, '0') + '.' + fmt, blob: blob, url: FCSP.URLManager.create(blob) });
        }

        if (mode === 'single') {
          await grabAt(video.currentTime, 1);
        } else {
          var step = Math.max(0.2, parseFloat(document.getElementById('v2iInterval').value) || 1);
          var maxFrames = 40;
          var idx = 1;
          for (var t = 0; t <= video.duration && idx <= maxFrames; t += step) {
            await grabAt(t, idx++);
          }
        }

        document.getElementById('v2iGrid').innerHTML = frames.map(function (f) {
          return '<div class="sortable-card"><img src="' + f.url + '" alt=""><div class="text-sm" style="text-align:center">' + f.name + '</div></div>';
        }).join('');
        document.getElementById('v2iZipBtn').disabled = !frames.length;
        FCSP.toast(frames.length + ' frame berhasil diekstrak!', 'success');
      };

      document.getElementById('v2iZipBtn').onclick = async function () {
        if (!frames.length) return;
        var zip = new global.JSZip();
        frames.forEach(function (f) { zip.file(f.name, f.blob); });
        FCSP.downloadBlob(await zip.generateAsync({ type: 'blob' }), 'video-frames.zip');
      };
    },

    // ================= 5. IMAGE TO VIDEO (Canvas + MediaRecorder WebM — works in Local & Hosting Mode!) =================
    renderImageToVideo: function () {
      var root = document.getElementById('page-image-to-video');
      if (!root) return;
      var slides = [];
      var outVidBlob = null;
      root.innerHTML =
        '<div class="card"><div class="card-header"><div class="card-title">' + FCSP.Icons.video + ' Image to Video Slideshow Maker</div></div><div class="card-body">' +
          '<div class="dropzone compact" id="i2vDrop"><input type="file" id="i2vInput" accept="image/*" multiple hidden><div class="dropzone-icon">' + FCSP.Icons.upload + '</div><div class="dropzone-title" style="font-size:13px;">Import Banyak Gambar (Slideshow Video)</div></div>' +
          '<div id="i2vGrid" class="sortable-grid mt-3"></div>' +
          '<div class="form-row-3 mt-3">' +
            '<div class="form-group"><label class="form-label">Durasi per Gambar (dtk)</label><input id="i2vDur" type="number" min="0.5" max="10" step="0.5" value="2" class="form-control"></div>' +
            '<div class="form-group"><label class="form-label">Resolusi Video</label><select id="i2vRes" class="form-select"><option value="1280x720" selected>1280×720 (HD)</option><option value="1920x1080">1920×1080 (Full HD)</option><option value="720x720">720×720 (Square)</option></select></div>' +
            '<div class="form-group"><label class="form-label">Teks Overlay (Opsional)</label><input id="i2vText" class="form-control" placeholder="Judul slideshow"></div>' +
          '</div>' +
          '<div class="flex gap-2 mt-3"><button class="btn btn-primary" id="i2vRunBtn">Render Video (WEBM)</button><button class="btn btn-success" id="i2vDlBtn" disabled>Download Video</button></div>' +
          '<video id="i2vPlayer" controls class="w-full mt-3 hidden" style="max-height:280px;border-radius:8px;background:#000;"></video>' +
        '</div></div>';

      document.getElementById('i2vDrop').onclick = function () { document.getElementById('i2vInput').click(); };
      document.getElementById('i2vInput').onchange = function (e) {
        Array.prototype.slice.call(e.target.files).forEach(function (f) {
          slides.push({ file: f, url: FCSP.URLManager.create(f) });
        });
        document.getElementById('i2vGrid').innerHTML = slides.map(function (s, i) {
          return '<div class="sortable-card"><img src="' + s.url + '" alt=""><div class="text-sm">#' + (i + 1) + ' ' + FCSP.escapeHtml(s.file.name.slice(0, 14)) + '</div></div>';
        }).join('');
      };

      document.getElementById('i2vRunBtn').onclick = async function () {
        if (!slides.length) return FCSP.toast('Import minimal 1 gambar.', 'warning');
        if (typeof MediaRecorder !== 'function') return FCSP.toast('Browser tidak mendukung MediaRecorder.', 'error');
        var dims = document.getElementById('i2vRes').value.split('x');
        var w = parseInt(dims[0], 10), h = parseInt(dims[1], 10);
        var durMs = (parseFloat(document.getElementById('i2vDur').value) || 2) * 1000;
        var text = document.getElementById('i2vText').value.trim();

        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        var stream = canvas.captureStream(25);
        var chunks = [];
        var rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
        rec.ondataavailable = function (ev) { if (ev.data.size > 0) chunks.push(ev.data); };
        var stopped = new Promise(function (res) { rec.onstop = res; });
        rec.start();

        FCSP.toast('Merender slideshow video secara real-time...', 'info');
        for (var i = 0; i < slides.length; i++) {
          var imgC = await FCSP.ImageConverter.decodeFileToCanvas(slides[i].file);
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, w, h);
          var scale = Math.min(w / imgC.width, h / imgC.height);
          var dw = imgC.width * scale, dh = imgC.height * scale;
          ctx.drawImage(imgC, (w - dw) / 2, (h - dh) / 2, dw, dh);
          if (text) {
            ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, h - 60, w, 60);
            ctx.fillStyle = '#fff'; ctx.font = '700 26px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(text, w / 2, h - 22);
          }
          await new Promise(function (r) { setTimeout(r, durMs); });
        }
        rec.stop();
        await stopped;
        outVidBlob = new Blob(chunks, { type: 'video/webm' });
        var p = document.getElementById('i2vPlayer');
        p.src = FCSP.URLManager.create(outVidBlob);
        p.classList.remove('hidden');
        document.getElementById('i2vDlBtn').disabled = false;
        FCSP.Storage.addHistory({ fileName: 'slideshow.webm', category: 'video', inputFormat: 'images', outputFormat: 'webm', inputSize: slides.reduce(function (a, b) { return a + b.file.size; }, 0), outputSize: outVidBlob.size, status: 'completed', tool: 'Image to Video' });
        FCSP.toast('Video slideshow selesai (' + FCSP.formatBytes(outVidBlob.size) + ')!', 'success');
      };
      document.getElementById('i2vDlBtn').onclick = function () { if (outVidBlob) FCSP.downloadBlob(outVidBlob, 'slideshow.webm'); };
    },

    // ================= 6. IMAGE TO PDF (jsPDF — 100% Local & Hosting Mode!) =================
    renderImageToPdf: function () {
      var root = document.getElementById('page-image-to-pdf');
      if (!root) return;
      var pages = [];
      root.innerHTML =
        '<div class="card"><div class="card-header"><div class="card-title">' + FCSP.Icons.pdf + ' Image to PDF Builder</div><button class="btn btn-ghost btn-sm" id="pdfClearBtn">Hapus Semua</button></div><div class="card-body">' +
          '<div class="dropzone compact" id="pdfDrop"><input type="file" id="pdfInput" accept="image/*,.heic,.tif,.tiff" multiple hidden><div class="dropzone-icon">' + FCSP.Icons.pdf + '</div><div class="dropzone-title" style="font-size:13px;">Import Banyak Gambar ke PDF</div><div class="dropzone-sub">Tarik kartu untuk mengatur urutan halaman</div></div>' +
          '<div id="pdfGrid" class="sortable-grid mt-3"></div>' +
          '<div class="form-row-3 mt-4">' +
            '<div class="form-group"><label class="form-label">Ukuran Halaman</label><select id="pdfSize" class="form-select"><option value="a4" selected>A4</option><option value="a3">A3</option><option value="a5">A5</option><option value="letter">Letter</option></select></div>' +
            '<div class="form-group"><label class="form-label">Orientasi</label><select id="pdfOrient" class="form-select"><option value="p">Portrait</option><option value="l">Landscape</option></select></div>' +
            '<div class="form-group"><label class="form-label">Margin (mm)</label><input id="pdfMargin" type="number" min="0" max="50" value="10" class="form-control"></div>' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-group"><label class="form-label">Kualitas Gambar (%)</label><input id="pdfQuality" type="number" min="30" max="100" value="88" class="form-control"></div>' +
            '<div class="form-group"><label class="form-label">Nama File PDF</label><input id="pdfFileName" class="form-control" value="dokumen-gambar.pdf"></div>' +
          '</div>' +
          '<button class="btn btn-primary mt-2" id="pdfBuildBtn">Gabungkan &amp; Download PDF</button>' +
        '</div></div>';

      function renderPdfGrid() {
        var grid = document.getElementById('pdfGrid');
        grid.innerHTML = pages.map(function (p, i) {
          return '<div class="sortable-card" draggable="true" data-idx="' + i + '">' +
            '<img src="' + p.url + '" alt=""><div class="flex justify-between items-center text-sm"><span>Hal ' + (i + 1) + '</span>' +
            '<button class="btn btn-ghost btn-sm" style="padding:2px 6px;" data-del="' + i + '">&times;</button></div></div>';
        }).join('');
        grid.querySelectorAll('[data-del]').forEach(function (b) {
          b.onclick = function () { pages.splice(parseInt(b.getAttribute('data-del'), 10), 1); renderPdfGrid(); };
        });
        var dragIdx = -1;
        grid.querySelectorAll('.sortable-card').forEach(function (card) {
          card.ondragstart = function () { dragIdx = parseInt(card.getAttribute('data-idx'), 10); card.classList.add('dragging'); };
          card.ondragend = function () { card.classList.remove('dragging'); };
          card.ondragover = function (e) { e.preventDefault(); };
          card.ondrop = function (e) {
            e.preventDefault();
            var dropIdx = parseInt(card.getAttribute('data-idx'), 10);
            if (dragIdx >= 0 && dropIdx !== dragIdx) {
              var moved = pages.splice(dragIdx, 1)[0];
              pages.splice(dropIdx, 0, moved);
              renderPdfGrid();
            }
          };
        });
      }

      document.getElementById('pdfDrop').onclick = function () { document.getElementById('pdfInput').click(); };
      document.getElementById('pdfInput').onchange = function (e) {
        Array.prototype.slice.call(e.target.files).forEach(function (f) {
          pages.push({ file: f, url: FCSP.URLManager.create(f) });
        });
        renderPdfGrid();
        e.target.value = '';
      };
      document.getElementById('pdfClearBtn').onclick = function () { pages = []; renderPdfGrid(); };

      document.getElementById('pdfBuildBtn').onclick = async function () {
        if (!pages.length) return FCSP.toast('Import minimal 1 gambar.', 'warning');
        if (!global.jspdf || !global.jspdf.jsPDF) return FCSP.toast('Library jsPDF tidak tersedia.', 'error');
        var jsPDF = global.jspdf.jsPDF;
        var orient = document.getElementById('pdfOrient').value;
        var size = document.getElementById('pdfSize').value;
        var margin = parseFloat(document.getElementById('pdfMargin').value) || 10;
        var q = Math.max(0.3, Math.min(1, (parseInt(document.getElementById('pdfQuality').value, 10) || 88) / 100));
        var doc = new jsPDF({ orientation: orient, unit: 'mm', format: size });
        var pw = doc.internal.pageSize.getWidth();
        var ph = doc.internal.pageSize.getHeight();
        var totalIn = 0;

        for (var i = 0; i < pages.length; i++) {
          if (i > 0) doc.addPage();
          totalIn += pages[i].file.size;
          var canvas = await FCSP.ImageConverter.decodeFileToCanvas(pages[i].file);
          var imgData = canvas.toDataURL('image/jpeg', q);
          var maxW = pw - margin * 2, maxH = ph - margin * 2;
          var ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
          var dw = canvas.width * ratio, dh = canvas.height * ratio;
          doc.addImage(imgData, 'JPEG', (pw - dw) / 2, (ph - dh) / 2, dw, dh);
        }

        var pdfBlob = doc.output('blob');
        var outName = FCSP.sanitizeFileName(document.getElementById('pdfFileName').value || 'dokumen-gambar.pdf');
        if (!/\.pdf$/i.test(outName)) outName += '.pdf';
        FCSP.downloadBlob(pdfBlob, outName);

        FCSP.Storage.addHistory({
          fileName: outName, category: 'pdf', inputFormat: 'images', outputFormat: 'pdf',
          inputSize: totalIn, outputSize: pdfBlob.size, status: 'completed', tool: 'Image to PDF'
        });
        FCSP.toast('PDF (' + pages.length + ' halaman) berhasil dibuat!', 'success');
      };
    }
  };
})(window);
