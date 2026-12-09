/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Batch Converter (Multi-File Queue & ZIP Export)
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  var queue = []; // { id, file, selected, previewUrl, inFmt, outFmt, outBlob, outSize, outName, progress, status, error, category }
  var cancelled = false;
  var running = false;

  function detectCategory(file) {
    var ext = FCSP.getExt(file.name);
    var m = (file.type || '').toLowerCase();
    if (m.indexOf('video/') === 0 || ['mp4', 'mkv', 'mov', 'avi', 'webm', 'flv', 'mpeg', 'mpg', 'ts', '3gp', 'm4v'].indexOf(ext) !== -1) return 'video';
    if (m.indexOf('audio/') === 0 || ['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a', 'opus', 'aiff'].indexOf(ext) !== -1) return 'audio';
    return 'image';
  }

  FCSP.BatchConverter = {
    init: function () {
      this.render();
    },

    addFiles: function (fileList) {
      var self = this;
      var globalImgFmt = (document.getElementById('bcGlobalImgFmt') && document.getElementById('bcGlobalImgFmt').value) || 'png';
      var globalVidFmt = (document.getElementById('bcGlobalVidFmt') && document.getElementById('bcGlobalVidFmt').value) || 'mp4';
      var globalAudFmt = (document.getElementById('bcGlobalAudFmt') && document.getElementById('bcGlobalAudFmt').value) || 'mp3';

      Array.prototype.slice.call(fileList).forEach(function (file) {
        var v = FCSP.validateFile(file, 500);
        if (!v.ok) { FCSP.toast(file.name + ': ' + v.error, 'error'); return; }
        var cat = detectCategory(file);
        var defaultOut = cat === 'video' ? globalVidFmt : (cat === 'audio' ? globalAudFmt : globalImgFmt);
        var item = {
          id: 'bc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          file: file,
          selected: true,
          category: cat,
          previewUrl: cat === 'image' ? FCSP.URLManager.create(file) : '',
          inFmt: FCSP.getExt(file.name) || cat,
          outFmt: defaultOut,
          outBlob: null,
          outSize: 0,
          outName: '',
          progress: 0,
          status: 'Waiting',
          error: ''
        };
        queue.push(item);
      });
      self.renderTable();
    },

    render: function () {
      var root = document.getElementById('page-batch-converter');
      if (!root) return;
      root.innerHTML =
        '<div class="card mb-4">' +
          '<div class="card-header"><div class="card-title">' + FCSP.Icons.layers + ' Batch Converter — Konversi Banyak File Sekaligus</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<label class="btn btn-primary btn-sm" style="cursor:pointer;">Upload Banyak File<input id="bcFileInput" type="file" multiple hidden></label>' +
              '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">Select Folder<input id="bcFolderInput" type="file" webkitdirectory directory multiple hidden></label>' +
            '</div>' +
          '</div>' +
          '<div class="card-body">' +
            '<div class="dropzone compact mb-3" id="bcDropzone">' +
              '<div class="dropzone-icon">' + FCSP.Icons.upload + '</div>' +
              '<div class="dropzone-title" style="font-size:13.5px;">Tarik &amp; Lepas Banyak File (Gambar / Video / Audio) ke Sini</div>' +
              '<div class="dropzone-sub">Konversi video dibatasi 1 proses bersamaan agar RAM browser tetap stabil</div>' +
            '</div>' +

            '<div class="form-row-3">' +
              '<div class="form-group"><label class="form-label">Global Format Gambar</label><select id="bcGlobalImgFmt" class="form-select"><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WEBP</option><option value="bmp">BMP</option><option value="ico">ICO</option><option value="gif">GIF</option></select></div>' +
              '<div class="form-group"><label class="form-label">Global Format Video</label><select id="bcGlobalVidFmt" class="form-select"><option value="mp4">MP4</option><option value="webm">WEBM</option><option value="mkv">MKV</option><option value="gif">GIF</option></select></div>' +
              '<div class="form-group"><label class="form-label">Global Format Audio</label><select id="bcGlobalAudFmt" class="form-select"><option value="mp3">MP3</option><option value="wav">WAV</option><option value="ogg">OGG</option><option value="flac">FLAC</option></select></div>' +
            '</div>' +

            '<div class="form-row-3">' +
              '<div class="form-group"><label class="form-label">Batch Rename: Prefix</label><input id="bcPrefix" class="form-control" placeholder="Contoh: batch_"></div>' +
              '<div class="form-group"><label class="form-label">Batch Rename: Suffix</label><input id="bcSuffix" class="form-control" placeholder="Contoh: _hd"></div>' +
              '<div class="form-group"><label class="form-label">Kualitas Gambar (%)</label><input id="bcQuality" type="number" min="10" max="100" value="88" class="form-control"></div>' +
            '</div>' +

            '<div class="flex flex-wrap items-center justify-between gap-2 mt-2">' +
              '<div class="flex flex-wrap items-center gap-2">' +
                '<label class="flex items-center gap-2 text-sm" style="cursor:pointer;"><input type="checkbox" id="bcAutoNumber"> Penomoran Otomatis (001, 002...)</label>' +
                '<button class="btn btn-secondary btn-sm" id="bcApplyGlobalBtn">Terapkan Format Global</button>' +
                '<button class="btn btn-secondary btn-sm" id="bcSelectAllBtn">Select All</button>' +
                '<button class="btn btn-secondary btn-sm" id="bcRemoveSelBtn">Remove Selected</button>' +
                '<button class="btn btn-ghost btn-sm" id="bcClearAllBtn">Clear All</button>' +
              '</div>' +
              '<div class="flex flex-wrap gap-2">' +
                '<button class="btn btn-primary btn-sm" id="bcConvertSelBtn">Convert Selected</button>' +
                '<button class="btn btn-primary btn-sm" id="bcConvertAllBtn">Convert All</button>' +
                '<button class="btn btn-danger-outline btn-sm" id="bcCancelBtn">Cancel</button>' +
                '<button class="btn btn-secondary btn-sm" id="bcRetryBtn">Retry Failed</button>' +
                '<button class="btn btn-success btn-sm" id="bcDownloadZipBtn" disabled>Download All as ZIP</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="table-wrap">' +
            '<table class="data-table">' +
              '<thead><tr>' +
                '<th>No</th><th>Preview</th><th>Nama File</th><th>Format Asli</th><th>Ukuran Asli</th><th>Format Output</th><th>Ukuran Output</th><th>Progress</th><th>Status</th><th>Aksi</th>' +
              '</tr></thead>' +
              '<tbody id="bcTableBody"></tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      this.bindEvents();
      this.renderTable();
    },

    bindEvents: function () {
      var self = this;
      var dz = document.getElementById('bcDropzone');
      dz.onclick = function () { document.getElementById('bcFileInput').click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); self.addFiles(e.dataTransfer.files); };

      document.getElementById('bcFileInput').onchange = function (e) { self.addFiles(e.target.files); e.target.value = ''; };
      document.getElementById('bcFolderInput').onchange = function (e) { self.addFiles(e.target.files); e.target.value = ''; };

      document.getElementById('bcApplyGlobalBtn').onclick = function () {
        var gi = document.getElementById('bcGlobalImgFmt').value;
        var gv = document.getElementById('bcGlobalVidFmt').value;
        var ga = document.getElementById('bcGlobalAudFmt').value;
        queue.forEach(function (q) {
          q.outFmt = q.category === 'video' ? gv : (q.category === 'audio' ? ga : gi);
        });
        self.renderTable();
      };

      document.getElementById('bcSelectAllBtn').onclick = function () {
        var allSel = queue.every(function (q) { return q.selected; });
        queue.forEach(function (q) { q.selected = !allSel; });
        self.renderTable();
      };

      document.getElementById('bcRemoveSelBtn').onclick = function () {
        queue = queue.filter(function (q) { return !q.selected; });
        self.renderTable();
      };

      document.getElementById('bcClearAllBtn').onclick = function () {
        queue.forEach(function (q) { FCSP.URLManager.revoke(q.previewUrl); });
        queue = [];
        self.renderTable();
      };

      document.getElementById('bcConvertSelBtn').onclick = function () {
        self.processItems(queue.filter(function (q) { return q.selected; }));
      };
      document.getElementById('bcConvertAllBtn').onclick = function () {
        self.processItems(queue.slice());
      };
      document.getElementById('bcRetryBtn').onclick = function () {
        self.processItems(queue.filter(function (q) { return q.status === 'Failed' || q.status === 'Cancelled'; }));
      };
      document.getElementById('bcCancelBtn').onclick = function () {
        cancelled = true;
        if (running) FCSP.toast('Membatalkan antrean konversi...', 'warning');
      };

      document.getElementById('bcDownloadZipBtn').onclick = async function () {
        var ready = queue.filter(function (q) { return q.outBlob; });
        if (!ready.length) return;
        var zip = new global.JSZip();
        ready.forEach(function (q) { zip.file(q.outName, q.outBlob); });
        var blob = await zip.generateAsync({ type: 'blob' });
        FCSP.downloadBlob(blob, 'batch-converted-files.zip');
        FCSP.toast('ZIP (' + ready.length + ' file) berhasil diunduh!', 'success');
      };
    },

    renderTable: function () {
      var self = this;
      var body = document.getElementById('bcTableBody');
      if (!body) return;
      if (!queue.length) {
        body.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:30px;color:var(--text-muted)">Antrean kosong. Upload atau tarik banyak file untuk memulai.</td></tr>';
        document.getElementById('bcDownloadZipBtn').disabled = true;
        return;
      }

      var statusBadge = function (st) {
        if (st === 'Completed') return '<span class="badge badge-success">Completed</span>';
        if (st === 'Processing') return '<span class="badge badge-blue">Processing</span>';
        if (st === 'Failed') return '<span class="badge badge-danger">Failed</span>';
        if (st === 'Cancelled') return '<span class="badge badge-warning">Cancelled</span>';
        return '<span class="badge badge-muted">Waiting</span>';
      };

      var fmtOptions = function (q) {
        var list = q.category === 'video' ? ['mp4', 'webm', 'mkv', 'mov', 'gif']
          : (q.category === 'audio' ? ['mp3', 'wav', 'ogg', 'flac', 'aac']
          : ['png', 'jpg', 'webp', 'bmp', 'ico', 'gif', 'tga', 'tiff']);
        return '<select class="form-select bc-fmt-sel" data-id="' + q.id + '" style="padding:4px 6px;width:86px;">' +
          list.map(function (f) { return '<option value="' + f + '"' + (q.outFmt === f ? ' selected' : '') + '>' + f.toUpperCase() + '</option>'; }).join('') +
        '</select>';
      };

      body.innerHTML = queue.map(function (q, idx) {
        return '<tr>' +
          '<td><input type="checkbox" class="bc-chk" data-id="' + q.id + '"' + (q.selected ? ' checked' : '') + '> ' + (idx + 1) + '</td>' +
          '<td><div class="file-thumb" style="width:36px;height:36px;">' + (q.previewUrl ? '<img src="' + q.previewUrl + '" alt="">' : (q.category === 'video' ? FCSP.Icons.video : FCSP.Icons.audio)) + '</div></td>' +
          '<td><div style="font-weight:600;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + FCSP.escapeHtml(q.file.name) + '">' + FCSP.escapeHtml(q.file.name) + '</div>' + (q.error ? '<div class="text-sm" style="color:var(--danger)">' + FCSP.escapeHtml(q.error) + '</div>' : '') + '</td>' +
          '<td><span class="badge badge-muted">' + FCSP.escapeHtml(q.inFmt.toUpperCase()) + '</span></td>' +
          '<td>' + FCSP.formatBytes(q.file.size) + '</td>' +
          '<td>' + fmtOptions(q) + '</td>' +
          '<td>' + (q.outSize ? FCSP.formatBytes(q.outSize) : '-') + '</td>' +
          '<td style="min-width:90px;"><div class="progress-track"><div class="progress-fill" style="width:' + q.progress + '%"></div></div><div class="text-sm text-muted" style="text-align:right">' + q.progress + '%</div></td>' +
          '<td>' + statusBadge(q.status) + '</td>' +
          '<td>' +
            (q.outBlob ? '<button class="btn btn-success btn-sm bc-dl-btn" data-id="' + q.id + '">Download</button> ' : '') +
            '<button class="btn btn-ghost btn-sm bc-del-btn" data-id="' + q.id + '">&times;</button>' +
          '</td>' +
        '</tr>';
      }).join('');

      body.querySelectorAll('.bc-chk').forEach(function (chk) {
        chk.onchange = function () {
          var item = queue.find(function (x) { return x.id === chk.getAttribute('data-id'); });
          if (item) item.selected = chk.checked;
        };
      });
      body.querySelectorAll('.bc-fmt-sel').forEach(function (sel) {
        sel.onchange = function () {
          var item = queue.find(function (x) { return x.id === sel.getAttribute('data-id'); });
          if (item) item.outFmt = sel.value;
        };
      });
      body.querySelectorAll('.bc-dl-btn').forEach(function (btn) {
        btn.onclick = function () {
          var item = queue.find(function (x) { return x.id === btn.getAttribute('data-id'); });
          if (item && item.outBlob) FCSP.downloadBlob(item.outBlob, item.outName);
        };
      });
      body.querySelectorAll('.bc-del-btn').forEach(function (btn) {
        btn.onclick = function () {
          queue = queue.filter(function (x) { return x.id !== btn.getAttribute('data-id'); });
          self.renderTable();
        };
      });

      document.getElementById('bcDownloadZipBtn').disabled = !queue.some(function (q) { return !!q.outBlob; });
    },

    processItems: async function (items) {
      if (!items.length) return FCSP.toast('Tidak ada file yang dipilih.', 'warning');
      if (running) return FCSP.toast('Proses batch sedang berjalan.', 'warning');
      running = true;
      cancelled = false;

      var prefix = document.getElementById('bcPrefix').value || '';
      var suffix = document.getElementById('bcSuffix').value || '';
      var autoNum = document.getElementById('bcAutoNumber').checked;
      var quality = parseInt(document.getElementById('bcQuality').value, 10) || 88;

      for (var i = 0; i < items.length; i++) {
        var q = items[i];
        if (cancelled) {
          q.status = 'Cancelled';
          this.renderTable();
          continue;
        }
        q.status = 'Processing';
        q.progress = 15;
        q.error = '';
        this.renderTable();

        var numStr = autoNum ? ('_' + String(i + 1).padStart(3, '0')) : '';
        var baseName = FCSP.sanitizeFileName(prefix + FCSP.getBaseName(q.file.name) + suffix + numStr);

        try {
          if (q.category === 'image') {
            var res = await FCSP.ImageConverter.convertImage(q.file, { format: q.outFmt, quality: quality, transparent: q.outFmt !== 'jpg' });
            q.outBlob = res.blob;
          } else if (q.category === 'audio' && (q.outFmt === 'wav' || q.outFmt === 'mp3')) {
            var AudioCtx = window.AudioContext || window.webkitAudioContext;
            var actx = new AudioCtx();
            var buf = await actx.decodeAudioData(await q.file.arrayBuffer());
            q.outBlob = q.outFmt === 'wav' ? FCSP.AudioBinary.encodeWAV(buf) : FCSP.AudioBinary.encodeMP3(buf, 192);
            actx.close();
          } else {
            // Sequential FFmpeg.wasm execution (max 1 video/audio at a time to protect browser RAM)
            var ffmpeg = await FCSP.FFmpeg.ensureLoaded();
            var inName = 'bc_in_' + i + '.' + (q.inFmt || 'mp4');
            var outName = 'bc_out_' + i + '.' + q.outFmt;
            await ffmpeg.writeFile(inName, new Uint8Array(await q.file.arrayBuffer()));
            await ffmpeg.exec(['-i', inName, outName]);
            var data = await ffmpeg.readFile(outName);
            await ffmpeg.deleteFile(inName);
            await ffmpeg.deleteFile(outName);
            q.outBlob = new Blob([data.buffer]);
          }

          q.outSize = q.outBlob.size;
          q.outName = baseName + '.' + q.outFmt;
          q.progress = 100;
          q.status = 'Completed';

          FCSP.Storage.addHistory({
            fileName: q.outName, category: q.category, inputFormat: q.inFmt, outputFormat: q.outFmt,
            inputSize: q.file.size, outputSize: q.outSize, status: 'completed', tool: 'Batch Converter'
          });
        } catch (err) {
          q.status = 'Failed';
          q.error = err.message;
          q.progress = 0;
          FCSP.Storage.addHistory({
            fileName: q.file.name, category: q.category, inputFormat: q.inFmt, outputFormat: q.outFmt,
            inputSize: q.file.size, outputSize: 0, status: 'failed', tool: 'Batch Converter'
          });
        }
        this.renderTable();
      }

      running = false;
      FCSP.toast(cancelled ? 'Batch dibatalkan.' : 'Proses Batch Converter selesai!', cancelled ? 'warning' : 'success');
    }
  };
})(window);
