/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Audio Converter (Web Audio + LAME + FFmpeg.wasm)
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};
  var audState = {
    files: [],
    selectedId: null,
    decodedBuffer: null
  };

  FCSP.AudioConverter = {
    init: function () {
      this.render();
    },

    addFiles: function (fileList) {
      var self = this;
      Array.prototype.slice.call(fileList).forEach(function (f) {
        var v = FCSP.validateFile(f, 300);
        if (!v.ok) { FCSP.toast(f.name + ': ' + v.error, 'error'); return; }
        var item = {
          id: 'aud_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          file: f,
          origUrl: FCSP.URLManager.create(f),
          outBlob: null,
          outUrl: '',
          outName: '',
          duration: 0,
          sampleRate: 0
        };
        audState.files.push(item);
        if (!audState.selectedId) self.selectFile(item.id);
      });
      this.updateList();
    },

    render: function () {
      var root = document.getElementById('page-audio-converter');
      if (!root) return;
      root.innerHTML =
        '<div class="converter-workspace">' +
          '<div class="panel">' +
            '<div class="panel-header"><span>Daftar Audio (<span id="audCount">0</span>)</span><button class="btn btn-ghost btn-sm" id="audClearBtn">Hapus</button></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="dropzone compact" id="audDropzone"><input type="file" id="audFileInput" accept="audio/*" multiple hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.audio + '</div>' +
                '<div class="dropzone-title" style="font-size:13px;">Tambah Audio</div>' +
                '<div class="dropzone-sub" style="font-size:11px;">MP3, WAV, AAC, OGG, FLAC, M4A, OPUS, AIFF</div>' +
              '</div>' +
              '<div class="file-list" id="audFileList"></div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header"><span>Audio Player &amp; Waveform Preview</span></div>' +
            '<div class="panel-body">' +
              '<div class="waveform-box mb-3"><canvas id="audWaveform" width="600" height="110"></canvas></div>' +
              '<div class="form-group"><label class="form-label">Original Audio Player</label><audio id="audOrigPlayer" controls class="w-full"></audio></div>' +
              '<div class="form-group"><label class="form-label">Converted Audio Player</label><audio id="audOutPlayer" controls class="w-full"></audio></div>' +
              '<div class="preview-metrics">' +
                '<div class="metric-box"><div class="label">Durasi</div><div class="val" id="audMetaDur">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Asli</div><div class="val" id="audMetaIn">-</div></div>' +
                '<div class="metric-box"><div class="label">Ukuran Output</div><div class="val savings" id="audMetaOut">-</div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header"><span>Pengaturan Audio</span></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="form-group"><label class="form-label">Format Output</label><select id="audFmt" class="form-select">' +
                '<option value="mp3">MP3 (Lokal &amp; Hosting)</option>' +
                '<option value="wav">WAV PCM (Lokal &amp; Hosting)</option>' +
                '<option value="aac"' + (FCSP.isHostingMode ? '' : ' disabled') + '>AAC' + (FCSP.isHostingMode ? '' : ' (Perlu Hosting Mode)') + '</option>' +
                '<option value="ogg"' + (FCSP.isHostingMode ? '' : ' disabled') + '>OGG Vorbis' + (FCSP.isHostingMode ? '' : ' (Perlu Hosting Mode)') + '</option>' +
                '<option value="flac"' + (FCSP.isHostingMode ? '' : ' disabled') + '>FLAC Lossless' + (FCSP.isHostingMode ? '' : ' (Perlu Hosting Mode)') + '</option>' +
                '<option value="m4a"' + (FCSP.isHostingMode ? '' : ' disabled') + '>M4A' + (FCSP.isHostingMode ? '' : ' (Perlu Hosting Mode)') + '</option>' +
                '<option value="opus"' + (FCSP.isHostingMode ? '' : ' disabled') + '>OPUS' + (FCSP.isHostingMode ? '' : ' (Perlu Hosting Mode)') + '</option>' +
                '<option value="aiff"' + (FCSP.isHostingMode ? '' : ' disabled') + '>AIFF' + (FCSP.isHostingMode ? '' : ' (Perlu Hosting Mode)') + '</option>' +
              '</select></div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Bitrate</label><select id="audBitrate" class="form-select"><option value="64">64 kbps</option><option value="96">96 kbps</option><option value="128">128 kbps</option><option value="192" selected>192 kbps</option><option value="256">256 kbps</option><option value="320">320 kbps</option></select></div>' +
                '<div class="form-group"><label class="form-label">Sample Rate</label><select id="audSampleRate" class="form-select"><option value="original">Original</option><option value="48000">48000 Hz</option><option value="44100">44100 Hz</option><option value="22050">22050 Hz</option></select></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Channel</label><select id="audChannel" class="form-select"><option value="2">Stereo (2ch)</option><option value="1">Mono (1ch)</option></select></div>' +
                '<div class="form-group"><label class="form-label">Speed <span class="value-badge" id="audSpeedVal">1.0x</span></label><input id="audSpeed" type="range" min="0.5" max="2" step="0.1" value="1"></div>' +
              '</div>' +
              '<div class="form-group"><label class="form-label">Volume <span class="value-badge" id="audVolVal">100%</span></label><input id="audVolume" type="range" min="10" max="250" value="100"></div>' +
              '<div class="switch-row"><span>Normalize Audio (Peak -0.5 dB)</span><label class="toggle-switch"><input id="audNormalize" type="checkbox"><span class="toggle-slider"></span></label></div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Trim Mulai (detik)</label><input id="audTrimStart" type="number" min="0" step="0.1" value="0" class="form-control"></div>' +
                '<div class="form-group"><label class="form-label">Trim Selesai (0=akhir)</label><input id="audTrimEnd" type="number" min="0" step="0.1" value="0" class="form-control"></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Fade In (detik)</label><input id="audFadeIn" type="number" min="0" step="0.5" value="0" class="form-control"></div>' +
                '<div class="form-group"><label class="form-label">Fade Out (detik)</label><input id="audFadeOut" type="number" min="0" step="0.5" value="0" class="form-control"></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Judul (Metadata)</label><input id="audMetaTitle" class="form-control" placeholder="Opsional"></div>' +
                '<div class="form-group"><label class="form-label">Artist</label><input id="audMetaArtist" class="form-control" placeholder="Opsional"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="converter-bottom">' +
          '<div class="progress-row"><span id="audStage">Siap mengonversi audio</span><span id="audPct" style="font-family:var(--font-mono);font-weight:700;">0%</span></div>' +
          '<div class="progress-track"><div class="progress-fill" id="audBar"></div></div>' +
          '<div class="flex flex-wrap justify-between gap-2 mt-3">' +
            '<button class="btn btn-primary" id="audConvertBtn">Konversi Audio</button>' +
            '<button class="btn btn-success" id="audDownloadBtn" disabled>Download Hasil Audio</button>' +
          '</div>' +
        '</div>';

      this.bindEvents();
    },

    bindEvents: function () {
      var self = this;
      var dz = document.getElementById('audDropzone');
      var inp = document.getElementById('audFileInput');
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); self.addFiles(e.dataTransfer.files); };
      inp.onchange = function (e) { self.addFiles(e.target.files); inp.value = ''; };

      document.getElementById('audClearBtn').onclick = function () {
        audState.files.forEach(function (x) { FCSP.URLManager.revoke(x.origUrl); FCSP.URLManager.revoke(x.outUrl); });
        audState.files = []; audState.selectedId = null;
        self.updateList();
      };

      document.getElementById('audVolume').oninput = function (e) { document.getElementById('audVolVal').textContent = e.target.value + '%'; };
      document.getElementById('audSpeed').oninput = function (e) { document.getElementById('audSpeedVal').textContent = parseFloat(e.target.value).toFixed(1) + 'x'; };
      document.getElementById('audConvertBtn').onclick = function () { self.convertSelected(); };
      document.getElementById('audDownloadBtn').onclick = function () {
        var cur = self.getSelected();
        if (cur && cur.outBlob) FCSP.downloadBlob(cur.outBlob, cur.outName);
      };
    },

    getSelected: function () {
      return audState.files.find(function (x) { return x.id === audState.selectedId; }) || null;
    },

    selectFile: function (id) {
      audState.selectedId = id;
      var cur = this.getSelected();
      this.updateList();
      if (!cur) return;
      var origPlayer = document.getElementById('audOrigPlayer');
      origPlayer.src = cur.origUrl;
      document.getElementById('audOutPlayer').src = cur.outUrl || '';
      document.getElementById('audMetaIn').textContent = FCSP.formatBytes(cur.file.size);
      document.getElementById('audMetaOut').textContent = cur.outBlob ? FCSP.formatBytes(cur.outBlob.size) : '-';
      document.getElementById('audDownloadBtn').disabled = !cur.outBlob;
      this.decodeAndDrawWaveform(cur);
    },

    updateList: function () {
      var self = this;
      document.getElementById('audCount').textContent = audState.files.length;
      var el = document.getElementById('audFileList');
      el.innerHTML = audState.files.map(function (f) {
        var sel = f.id === audState.selectedId ? ' selected' : '';
        return '<div class="file-item' + sel + '" data-id="' + f.id + '">' +
          '<div class="file-thumb">' + FCSP.Icons.audio + '</div>' +
          '<div class="file-meta"><div class="file-name">' + FCSP.escapeHtml(f.file.name) + '</div>' +
          '<div class="file-info">' + FCSP.formatBytes(f.file.size) + (f.outBlob ? ' • ✓' : '') + '</div></div>' +
        '</div>';
      }).join('');
      el.querySelectorAll('.file-item').forEach(function (row) {
        row.onclick = function () { self.selectFile(row.getAttribute('data-id')); };
      });
    },

    decodeAndDrawWaveform: async function (entry) {
      try {
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        var ctx = new AudioCtx();
        var ab = await entry.file.arrayBuffer();
        var buf = await ctx.decodeAudioData(ab);
        audState.decodedBuffer = buf;
        entry.duration = buf.duration;
        entry.sampleRate = buf.sampleRate;
        document.getElementById('audMetaDur').textContent = FCSP.formatDuration(buf.duration) + ' (' + buf.sampleRate + ' Hz)';
        drawWaveformCanvas(document.getElementById('audWaveform'), buf);
        ctx.close();
      } catch (e) {
        document.getElementById('audMetaDur').textContent = 'Format butuh FFmpeg';
      }
    },

    convertSelected: async function () {
      var cur = this.getSelected();
      if (!cur) return FCSP.toast('Upload file audio terlebih dahulu.', 'warning');
      var fmt = document.getElementById('audFmt').value;
      var kbps = parseInt(document.getElementById('audBitrate').value, 10) || 192;
      var srOpt = document.getElementById('audSampleRate').value;
      var ch = parseInt(document.getElementById('audChannel').value, 10) || 2;
      var vol = (parseInt(document.getElementById('audVolume').value, 10) || 100) / 100;
      var speed = parseFloat(document.getElementById('audSpeed').value) || 1;
      var normalize = document.getElementById('audNormalize').checked;
      var trimStart = parseFloat(document.getElementById('audTrimStart').value) || 0;
      var trimEnd = parseFloat(document.getElementById('audTrimEnd').value) || 0;
      var fadeIn = parseFloat(document.getElementById('audFadeIn').value) || 0;
      var fadeOut = parseFloat(document.getElementById('audFadeOut').value) || 0;

      var stage = document.getElementById('audStage');
      var pct = document.getElementById('audPct');
      var bar = document.getElementById('audBar');
      var t0 = performance.now();

      try {
        var outBlob;
        // Pure Web Audio + LAME/WAV path (works in BOTH Local File Mode & Hosting Mode!)
        if ((fmt === 'wav' || fmt === 'mp3') && audState.decodedBuffer) {
          stage.textContent = 'Processing audio DSP (trim, volume, fade, speed)...';
          pct.textContent = '25%'; bar.style.width = '25%';
          var srcBuf = audState.decodedBuffer;
          var startSec = Math.max(0, Math.min(srcBuf.duration - 0.1, trimStart));
          var endSec = (trimEnd > startSec && trimEnd <= srcBuf.duration) ? trimEnd : srcBuf.duration;
          var segDur = Math.max(0.1, (endSec - startSec) / speed);
          var targetSR = srOpt === 'original' ? srcBuf.sampleRate : parseInt(srOpt, 10);
          var outFrames = Math.max(1, Math.floor(segDur * targetSR));

          var offCtx = new OfflineAudioContext(ch, outFrames, targetSR);
          var srcNode = offCtx.createBufferSource();
          srcNode.buffer = srcBuf;
          srcNode.playbackRate.value = speed;

          var gainNode = offCtx.createGain();
          gainNode.gain.setValueAtTime(fadeIn > 0 ? 0.001 : vol, 0);
          if (fadeIn > 0) gainNode.gain.linearRampToValueAtTime(vol, Math.min(segDur, fadeIn));
          if (fadeOut > 0 && segDur > fadeOut) {
            gainNode.gain.setValueAtTime(vol, segDur - fadeOut);
            gainNode.gain.linearRampToValueAtTime(0.001, segDur);
          }

          srcNode.connect(gainNode);
          gainNode.connect(offCtx.destination);
          srcNode.start(0, startSec, endSec - startSec);

          var rendered = await offCtx.startRendering();

          if (normalize) {
            var peak = 0;
            for (var c = 0; c < rendered.numberOfChannels; c++) {
              var chData = rendered.getChannelData(c);
              for (var i = 0; i < chData.length; i++) {
                var a = Math.abs(chData[i]);
                if (a > peak) peak = a;
              }
            }
            if (peak > 0.001) {
              var scale = 0.94 / peak;
              for (var c2 = 0; c2 < rendered.numberOfChannels; c2++) {
                var d2 = rendered.getChannelData(c2);
                for (var j = 0; j < d2.length; j++) d2[j] *= scale;
              }
            }
          }

          stage.textContent = 'Encoding ' + fmt.toUpperCase() + '...';
          if (fmt === 'wav') {
            outBlob = FCSP.AudioBinary.encodeWAV(rendered);
            pct.textContent = '100%'; bar.style.width = '100%';
          } else {
            outBlob = FCSP.AudioBinary.encodeMP3(rendered, kbps, function (p) {
              var mapped = 30 + Math.round(p * 0.7);
              pct.textContent = mapped + '%'; bar.style.width = mapped + '%';
            });
          }
        } else {
          // FFmpeg.wasm path (Hosting Mode) for AAC, OGG, FLAC, M4A, OPUS, AIFF
          stage.textContent = 'Loading FFmpeg.wasm...';
          var ffmpeg = await FCSP.FFmpeg.ensureLoaded(null, function (p) {
            var v = Math.min(99, Math.max(0, Math.round(p * 100)));
            pct.textContent = v + '%'; bar.style.width = v + '%';
          });
          var inExt = FCSP.getExt(cur.file.name) || 'mp3';
          var inName = 'aud_in_' + Date.now() + '.' + inExt;
          var outName = 'aud_out_' + Date.now() + '.' + fmt;
          await ffmpeg.writeFile(inName, new Uint8Array(await cur.file.arrayBuffer()));

          var args = ['-i', inName];
          if (trimStart > 0) args.push('-ss', '' + trimStart);
          if (trimEnd > trimStart) args.push('-to', '' + trimEnd);
          var af = [];
          if (vol !== 1) af.push('volume=' + vol.toFixed(2));
          if (speed !== 1) af.push('atempo=' + speed.toFixed(2));
          if (fadeIn > 0) af.push('afade=t=in:st=0:d=' + fadeIn);
          if (af.length) args.push('-af', af.join(','));
          args.push('-ac', '' + ch);
          if (srOpt !== 'original') args.push('-ar', srOpt);
          if (fmt !== 'flac' && fmt !== 'wav' && fmt !== 'aiff') args.push('-b:a', kbps + 'k');
          var title = document.getElementById('audMetaTitle').value.trim();
          var artist = document.getElementById('audMetaArtist').value.trim();
          if (title) args.push('-metadata', 'title=' + title);
          if (artist) args.push('-metadata', 'artist=' + artist);
          args.push(outName);

          stage.textContent = 'Encoding ' + fmt.toUpperCase() + ' via FFmpeg...';
          await ffmpeg.exec(args);
          var outData = await ffmpeg.readFile(outName);
          await ffmpeg.deleteFile(inName);
          await ffmpeg.deleteFile(outName);
          outBlob = new Blob([outData.buffer], { type: 'audio/' + (fmt === 'mp3' ? 'mpeg' : fmt) });
        }

        if (cur.outUrl) FCSP.URLManager.revoke(cur.outUrl);
        cur.outBlob = outBlob;
        cur.outUrl = FCSP.URLManager.create(outBlob);
        cur.outName = FCSP.sanitizeFileName(FCSP.getBaseName(cur.file.name)) + '.' + fmt;

        document.getElementById('audOutPlayer').src = cur.outUrl;
        document.getElementById('audMetaOut').textContent = FCSP.formatBytes(outBlob.size);
        document.getElementById('audDownloadBtn').disabled = false;
        pct.textContent = '100%'; bar.style.width = '100%';
        stage.textContent = 'Completed in ' + ((performance.now() - t0) / 1000).toFixed(1) + 's!';

        FCSP.Storage.addHistory({
          fileName: cur.outName, category: 'audio',
          inputFormat: FCSP.getExt(cur.file.name), outputFormat: fmt,
          inputSize: cur.file.size, outputSize: outBlob.size,
          status: 'completed', tool: 'Audio Converter'
        });
        this.updateList();
        FCSP.toast('Konversi audio selesai!', 'success');
      } catch (err) {
        stage.textContent = 'Error: ' + err.message;
        FCSP.toast(err.message, 'error', 6500);
      }
    }
  };

  function drawWaveformCanvas(canvas, audioBuffer) {
    if (!canvas || !audioBuffer) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, w, h);
    var data = audioBuffer.getChannelData(0);
    var step = Math.ceil(data.length / w);
    var amp = h / 2;
    var grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#3b82f6');
    grad.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = grad;
    for (var i = 0; i < w; i++) {
      var min = 1.0, max = -1.0;
      for (var j = 0; j < step; j++) {
        var datum = data[(i * step) + j] || 0;
        if (datum < min) min = datum;
        if (datum > max) max = datum;
      }
      var yTop = (1 + min) * amp;
      var barH = Math.max(1, (max - min) * amp);
      ctx.fillRect(i, yTop, 1, barH);
    }
  }
})(window);
