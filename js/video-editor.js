/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Video Editor (Real FFmpeg.wasm Export Pipeline)
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};
  var veClips = []; // { file, url, duration }
  var veMusicFile = null;
  var veLogoFile = null;
  var veSubFile = null;
  var veOutBlob = null;

  FCSP.VideoEditor = {
    init: function () {
      this.render();
    },

    render: function () {
      var root = document.getElementById('page-video-editor');
      if (!root) return;
      root.innerHTML =
        (!FCSP.isHostingMode ? '<div class="alert alert-warning"><div><strong>Local File Mode:</strong> Preview &amp; timeline berjalan lokal, namun Export Video dengan filter (trim, merge, speed, crop, watermark, subtitle) menggunakan FFmpeg.wasm yang memerlukan Hosting Mode (HTTP/HTTPS atau localhost).</div></div>' : '') +
        '<div class="converter-workspace">' +
          // LEFT: CLIPS & MERGE QUEUE
          '<div class="panel">' +
            '<div class="panel-header"><span>Klip Video (Merge)</span><button class="btn btn-ghost btn-sm" id="veClearBtn">Reset</button></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="dropzone compact" id="veDropzone"><input type="file" id="veFileInput" accept="video/*" multiple hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.scissors + '</div>' +
                '<div class="dropzone-title" style="font-size:13px;">Import 1 atau Banyak Video</div>' +
                '<div class="dropzone-sub" style="font-size:11px;">Beberapa klip akan digabungkan (Merge) sesuai urutan</div>' +
              '</div>' +
              '<div class="file-list" id="veClipList"></div>' +
            '</div>' +
          '</div>' +

          // CENTER: PLAYER & TIMELINE
          '<div class="panel">' +
            '<div class="panel-header"><span>Video Preview &amp; Timeline</span><button class="btn btn-secondary btn-sm" id="vePlayPauseBtn">Play / Pause</button></div>' +
            '<div class="panel-body">' +
              '<div class="preview-stage" style="background:#000;min-height:300px;">' +
                '<video id="vePlayer" controls style="width:100%;max-height:360px;"></video>' +
              '</div>' +
              '<div class="mt-3">' +
                '<div class="form-label"><span>Timeline Scrubber</span><span id="veTimeLabel" class="value-badge">00:00 / 00:00</span></div>' +
                '<input id="veTimeline" type="range" min="0" max="100" step="0.1" value="0">' +
                '<div class="flex flex-wrap gap-2 mt-2">' +
                  '<button class="btn btn-secondary btn-sm" id="veSetStartBtn">Set Trim Mulai di Posisi Ini</button>' +
                  '<button class="btn btn-secondary btn-sm" id="veSetEndBtn">Set Trim Selesai di Posisi Ini</button>' +
                  '<button class="btn btn-secondary btn-sm" id="veSplitBtn">Split Info</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          // RIGHT: EDIT CONTROLS
          '<div class="panel">' +
            '<div class="panel-header"><span>Alat Editing Video</span></div>' +
            '<div class="panel-body panel-scroll">' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Trim Mulai (dtk)</label><input id="veTrimStart" type="number" min="0" step="0.1" value="0" class="form-control"></div>' +
                '<div class="form-group"><label class="form-label">Trim Selesai (0=akhir)</label><input id="veTrimEnd" type="number" min="0" step="0.1" value="0" class="form-control"></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Speed Control</label><select id="veSpeed" class="form-select"><option value="0.5">0.5x (Slow Motion)</option><option value="0.75">0.75x</option><option value="1" selected>1.0x (Normal)</option><option value="1.5">1.5x</option><option value="2">2.0x (Fast Motion)</option></select></div>' +
                '<div class="form-group"><label class="form-label">Rotate</label><select id="veRotate" class="form-select"><option value="0">0°</option><option value="90">90° CW</option><option value="180">180°</option><option value="270">270° CW</option></select></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="switch-row"><span>Flip H</span><label class="toggle-switch"><input id="veFlipH" type="checkbox"><span class="toggle-slider"></span></label></div>' +
                '<div class="switch-row"><span>Flip V</span><label class="toggle-switch"><input id="veFlipV" type="checkbox"><span class="toggle-slider"></span></label></div>' +
              '</div>' +
              '<div class="form-group"><label class="form-label">Crop (W:H:X:Y, kosongkan jika tidak)</label><input id="veCrop" class="form-control" placeholder="Contoh: 1280:720:0:0"></div>' +
              '<div class="switch-row"><span>Mute Audio Asli</span><label class="toggle-switch"><input id="veMute" type="checkbox"><span class="toggle-slider"></span></label></div>' +
              '<div class="form-group"><label class="form-label">Ganti / Tambah Musik (Audio)</label><input id="veMusicInput" type="file" accept="audio/*" class="form-control"></div>' +
              '<div class="form-group"><label class="form-label">Tambahkan Logo (PNG)</label><input id="veLogoInput" type="file" accept="image/png,image/webp" class="form-control"></div>' +
              '<div class="form-group"><label class="form-label">Tambahkan Subtitle (.srt)</label><input id="veSubInput" type="file" accept=".srt" class="form-control"></div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Fade In (dtk)</label><input id="veFadeIn" type="number" min="0" step="0.5" value="0" class="form-control"></div>' +
                '<div class="form-group"><label class="form-label">Fade Out (dtk)</label><input id="veFadeOut" type="number" min="0" step="0.5" value="0" class="form-control"></div>' +
              '</div>' +
              '<div class="form-group"><label class="form-label">Format Export</label><select id="veOutFmt" class="form-select"><option value="mp4">MP4 (H.264 + AAC)</option><option value="webm">WEBM (VP8 + Opus)</option></select></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="converter-bottom">' +
          '<div class="progress-row"><span id="veStage">Siap mengedit &amp; mengekspor video</span><span id="vePct" style="font-family:var(--font-mono);font-weight:700;">0%</span></div>' +
          '<div class="progress-track"><div class="progress-fill" id="veBar"></div></div>' +
          '<div class="flex flex-wrap justify-between gap-2 mt-3">' +
            '<button class="btn btn-primary" id="veExportBtn">Export Video (Terapkan Semua Edit)</button>' +
            '<button class="btn btn-success" id="veDownloadBtn" disabled>Download Video Hasil Edit</button>' +
          '</div>' +
        '</div>';

      this.bindEvents();
    },

    bindEvents: function () {
      var self = this;
      var dz = document.getElementById('veDropzone');
      var inp = document.getElementById('veFileInput');
      var player = document.getElementById('vePlayer');
      var timeline = document.getElementById('veTimeline');

      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); addClips(e.dataTransfer.files); };
      inp.onchange = function (e) { addClips(e.target.files); inp.value = ''; };

      function addClips(list) {
        Array.prototype.slice.call(list).forEach(function (f) {
          var u = FCSP.URLManager.create(f);
          veClips.push({ file: f, url: u, duration: 0 });
        });
        if (veClips.length && !player.src) player.src = veClips[0].url;
        self.renderClips();
      }

      document.getElementById('veClearBtn').onclick = function () {
        veClips.forEach(function (c) { FCSP.URLManager.revoke(c.url); });
        veClips = []; player.removeAttribute('src'); player.load();
        self.renderClips();
      };

      player.onloadedmetadata = function () {
        timeline.max = player.duration || 100;
        document.getElementById('veTimeLabel').textContent = '00:00 / ' + FCSP.formatDuration(player.duration);
      };
      player.ontimeupdate = function () {
        timeline.value = player.currentTime;
        document.getElementById('veTimeLabel').textContent = FCSP.formatDuration(player.currentTime) + ' / ' + FCSP.formatDuration(player.duration);
      };
      timeline.oninput = function () { player.currentTime = parseFloat(timeline.value) || 0; };

      document.getElementById('vePlayPauseBtn').onclick = function () {
        if (player.paused) player.play(); else player.pause();
      };
      document.getElementById('veSetStartBtn').onclick = function () {
        document.getElementById('veTrimStart').value = player.currentTime.toFixed(1);
      };
      document.getElementById('veSetEndBtn').onclick = function () {
        document.getElementById('veTrimEnd').value = player.currentTime.toFixed(1);
      };
      document.getElementById('veSplitBtn').onclick = function () {
        FCSP.toast('Posisi Split ditandai di ' + player.currentTime.toFixed(1) + ' detik. Atur Trim Mulai/Selesai untuk mengekspor segmen tersebut.', 'info');
      };

      document.getElementById('veMusicInput').onchange = function (e) { veMusicFile = e.target.files[0] || null; };
      document.getElementById('veLogoInput').onchange = function (e) { veLogoFile = e.target.files[0] || null; };
      document.getElementById('veSubInput').onchange = function (e) { veSubFile = e.target.files[0] || null; };

      document.getElementById('veExportBtn').onclick = function () { self.exportEditedVideo(); };
      document.getElementById('veDownloadBtn').onclick = function () {
        if (veOutBlob) FCSP.downloadBlob(veOutBlob, 'edited-video.' + document.getElementById('veOutFmt').value);
      };
    },

    renderClips: function () {
      var listEl = document.getElementById('veClipList');
      listEl.innerHTML = veClips.map(function (c, idx) {
        return '<div class="file-item" data-idx="' + idx + '">' +
          '<div class="file-thumb">' + FCSP.Icons.video + '</div>' +
          '<div class="file-meta"><div class="file-name">' + (idx + 1) + '. ' + FCSP.escapeHtml(c.file.name) + '</div>' +
          '<div class="file-info">' + FCSP.formatBytes(c.file.size) + '</div></div>' +
        '</div>';
      }).join('');
      listEl.querySelectorAll('.file-item').forEach(function (el) {
        el.onclick = function () {
          var idx = parseInt(el.getAttribute('data-idx'), 10);
          document.getElementById('vePlayer').src = veClips[idx].url;
        };
      });
    },

    exportEditedVideo: async function () {
      if (!veClips.length) return FCSP.toast('Import minimal 1 klip video terlebih dahulu.', 'warning');
      var stage = document.getElementById('veStage');
      var pct = document.getElementById('vePct');
      var bar = document.getElementById('veBar');
      var tempFiles = [];

      try {
        stage.textContent = 'Loading FFmpeg.wasm...';
        var ffmpeg = await FCSP.FFmpeg.ensureLoaded(null, function (p) {
          var v = Math.min(99, Math.max(0, Math.round(p * 100)));
          pct.textContent = v + '%'; bar.style.width = v + '%';
        });

        var outFmt = document.getElementById('veOutFmt').value;
        var baseInputName = '';

        // If multiple clips -> concat first
        if (veClips.length > 1) {
          stage.textContent = 'Preparing merge (' + veClips.length + ' clips)...';
          var listLines = [];
          for (var i = 0; i < veClips.length; i++) {
            var cname = 'clip_' + i + '.' + (FCSP.getExt(veClips[i].file.name) || 'mp4');
            await ffmpeg.writeFile(cname, new Uint8Array(await veClips[i].file.arrayBuffer()));
            tempFiles.push(cname);
            listLines.push("file '" + cname + "'");
          }
          await ffmpeg.writeFile('concat.txt', new TextEncoder().encode(listLines.join('\n')));
          tempFiles.push('concat.txt');
          baseInputName = 'merged_src.mp4';
          await ffmpeg.exec(['-f', 'concat', '-safe', '0', '-i', 'concat.txt', '-c', 'copy', baseInputName]);
          tempFiles.push(baseInputName);
        } else {
          baseInputName = 've_in.' + (FCSP.getExt(veClips[0].file.name) || 'mp4');
          await ffmpeg.writeFile(baseInputName, new Uint8Array(await veClips[0].file.arrayBuffer()));
          tempFiles.push(baseInputName);
        }

        var args = [];
        var tStart = parseFloat(document.getElementById('veTrimStart').value) || 0;
        var tEnd = parseFloat(document.getElementById('veTrimEnd').value) || 0;
        if (tStart > 0) args.push('-ss', '' + tStart);
        args.push('-i', baseInputName);
        if (tEnd > tStart) args.push('-to', '' + (tEnd - tStart));

        var extraInputs = 0;
        var musicIdx = -1, logoIdx = -1;
        if (veMusicFile) {
          var mName = 've_music.' + (FCSP.getExt(veMusicFile.name) || 'mp3');
          await ffmpeg.writeFile(mName, new Uint8Array(await veMusicFile.arrayBuffer()));
          tempFiles.push(mName);
          args.push('-i', mName);
          musicIdx = ++extraInputs;
        }
        if (veLogoFile) {
          var lName = 've_logo.png';
          await ffmpeg.writeFile(lName, new Uint8Array(await veLogoFile.arrayBuffer()));
          tempFiles.push(lName);
          args.push('-i', lName);
          logoIdx = ++extraInputs;
        }

        var vf = [];
        var speed = parseFloat(document.getElementById('veSpeed').value) || 1;
        if (speed !== 1) vf.push('setpts=' + (1 / speed).toFixed(3) + '*PTS');
        var rot = document.getElementById('veRotate').value;
        if (rot === '90') vf.push('transpose=1');
        else if (rot === '180') vf.push('transpose=1,transpose=1');
        else if (rot === '270') vf.push('transpose=2');
        if (document.getElementById('veFlipH').checked) vf.push('hflip');
        if (document.getElementById('veFlipV').checked) vf.push('vflip');
        var crop = document.getElementById('veCrop').value.trim();
        if (crop && /^\d+:\d+:\d+:\d+$/.test(crop)) vf.push('crop=' + crop);
        var fIn = parseFloat(document.getElementById('veFadeIn').value) || 0;
        if (fIn > 0) vf.push('fade=t=in:st=0:d=' + fIn);

        if (logoIdx > 0) {
          var chain = (vf.length ? '[0:v]' + vf.join(',') + '[v0];[v0]' : '[0:v]') + '[' + logoIdx + ':v]overlay=W-w-16:16[vout]';
          args.push('-filter_complex', chain, '-map', '[vout]');
          if (musicIdx > 0) args.push('-map', musicIdx + ':a', '-shortest');
          else if (!document.getElementById('veMute').checked) args.push('-map', '0:a?');
        } else {
          if (vf.length) args.push('-vf', vf.join(','));
          if (musicIdx > 0) args.push('-map', '0:v', '-map', musicIdx + ':a', '-shortest');
        }

        if (document.getElementById('veMute').checked && musicIdx === -1) {
          args.push('-an');
        } else {
          if (speed !== 1 && musicIdx === -1) args.push('-af', 'atempo=' + speed.toFixed(2));
          args.push('-c:a', outFmt === 'mp4' ? 'aac' : 'libopus');
        }

        var outName = 've_out_' + Date.now() + '.' + outFmt;
        args.push('-c:v', outFmt === 'mp4' ? 'libx264' : 'libvpx', '-preset', 'veryfast', outName);

        stage.textContent = 'Rendering & Encoding Video...';
        await ffmpeg.exec(args);
        var data = await ffmpeg.readFile(outName);
        tempFiles.push(outName);
        for (var k = 0; k < tempFiles.length; k++) {
          try { await ffmpeg.deleteFile(tempFiles[k]); } catch (e) {}
        }

        veOutBlob = new Blob([data.buffer], { type: outFmt === 'mp4' ? 'video/mp4' : 'video/webm' });
        document.getElementById('veDownloadBtn').disabled = false;
        pct.textContent = '100%'; bar.style.width = '100%'; stage.textContent = 'Export selesai (' + FCSP.formatBytes(veOutBlob.size) + ')!';

        FCSP.Storage.addHistory({
          fileName: 'edited-video.' + outFmt, category: 'video',
          inputFormat: FCSP.getExt(veClips[0].file.name), outputFormat: outFmt,
          inputSize: veClips[0].file.size, outputSize: veOutBlob.size,
          status: 'completed', tool: 'Video Editor'
        });
        FCSP.toast('Export video editor selesai!', 'success');
      } catch (err) {
        stage.textContent = 'Error: ' + err.message;
        FCSP.toast(err.message, 'error', 6500);
      }
    }
  };
})(window);
