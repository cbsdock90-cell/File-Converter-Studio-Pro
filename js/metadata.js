/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Metadata Editor & Privacy Stripper
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};
  var currentFile = null;
  var currentDataUrl = null;
  var currentExifObj = null;

  FCSP.Metadata = {
    init: function () {
      this.render();
    },

    render: function () {
      var root = document.getElementById('page-metadata-editor');
      if (!root) return;
      root.innerHTML =
        '<div style="display:grid;grid-template-columns:1fr 1.2fr;gap:18px;">' +
          '<div class="card">' +
            '<div class="card-header"><div class="card-title">' + FCSP.Icons.tag + ' Pilih File Multimedia</div></div>' +
            '<div class="card-body">' +
              '<div class="dropzone compact" id="metaDropzone">' +
                '<input type="file" id="metaFileInput" accept="image/*,video/*,audio/*" hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.upload + '</div>' +
                '<div class="dropzone-title" style="font-size:13.5px;">Tarik atau Pilih File</div>' +
                '<div class="dropzone-sub">Baca EXIF/GPS pada JPG/JPEG, dimensi gambar, atau durasi Video/Audio</div>' +
              '</div>' +
              '<div id="metaBasicInfo" class="mt-3 text-sm text-muted">Belum ada file dipilih.</div>' +
              '<div class="flex flex-wrap gap-2 mt-4">' +
                '<button class="btn btn-danger" id="btnStripMeta" disabled>Remove Metadata (Privasi)</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header"><div class="card-title">Edit Metadata EXIF (JPEG) &amp; Info Detail</div></div>' +
            '<div class="card-body">' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Judul / Description</label><input id="metaDesc" class="form-control"></div>' +
                '<div class="form-group"><label class="form-label">Author / Artist</label><input id="metaArtist" class="form-control"></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Copyright</label><input id="metaCopy" class="form-control"></div>' +
                '<div class="form-group"><label class="form-label">Software / Comment</label><input id="metaComment" class="form-control"></div>' +
              '</div>' +
              '<div class="form-group"><label class="form-label">Tanggal Pembuatan (YYYY:MM:DD HH:MM:SS)</label><input id="metaDate" class="form-control"></div>' +
              '<div class="form-group"><label class="form-label">GPS &amp; Raw EXIF Terdeteksi</label><textarea id="metaRawDump" class="form-textarea" rows="6" readonly style="font-family:var(--font-mono);font-size:11.5px;"></textarea></div>' +
              '<button class="btn btn-primary" id="btnSaveMetaJpg" disabled>Simpan Perubahan EXIF (Download JPEG)</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      var self = this;
      var dz = document.getElementById('metaDropzone');
      var inp = document.getElementById('metaFileInput');
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) self.loadFile(e.dataTransfer.files[0]); };
      inp.onchange = function (e) { if (e.target.files[0]) self.loadFile(e.target.files[0]); inp.value = ''; };

      document.getElementById('btnSaveMetaJpg').onclick = function () { self.saveEditedJpeg(); };
      document.getElementById('btnStripMeta').onclick = function () { self.stripMetadata(); };
    },

    loadFile: function (file) {
      currentFile = file;
      currentDataUrl = null;
      currentExifObj = null;
      var ext = FCSP.getExt(file.name);
      var infoEl = document.getElementById('metaBasicInfo');
      var rawEl = document.getElementById('metaRawDump');
      var isJpg = (ext === 'jpg' || ext === 'jpeg' || file.type === 'image/jpeg');

      document.getElementById('btnStripMeta').disabled = false;
      document.getElementById('btnSaveMetaJpg').disabled = !isJpg;

      infoEl.innerHTML =
        '<div><strong>Nama File:</strong> ' + FCSP.escapeHtml(file.name) + '</div>' +
        '<div><strong>Ukuran:</strong> ' + FCSP.formatBytes(file.size) + ' • <strong>MIME:</strong> ' + FCSP.escapeHtml(file.type || ext) + '</div>' +
        '<div><strong>Terakhir Diubah:</strong> ' + FCSP.formatDate(file.lastModified) + '</div>';

      if (isJpg && typeof global.piexif === 'object') {
        var reader = new FileReader();
        reader.onload = function () {
          currentDataUrl = reader.result;
          try {
            currentExifObj = global.piexif.load(currentDataUrl);
            var zeroth = currentExifObj['0th'] || {};
            var exif = currentExifObj.Exif || {};
            var gps = currentExifObj.GPS || {};
            document.getElementById('metaDesc').value = zeroth[global.piexif.ImageIFD.ImageDescription] || '';
            document.getElementById('metaArtist').value = zeroth[global.piexif.ImageIFD.Artist] || '';
            document.getElementById('metaCopy').value = zeroth[global.piexif.ImageIFD.Copyright] || '';
            document.getElementById('metaComment').value = zeroth[global.piexif.ImageIFD.Software] || '';
            document.getElementById('metaDate').value = zeroth[global.piexif.ImageIFD.DateTime] || '';
            rawEl.value = JSON.stringify({ '0th': zeroth, Exif: exif, GPS: gps }, null, 2);
          } catch (err) {
            currentExifObj = { '0th': {}, Exif: {}, GPS: {} };
            rawEl.value = 'Tidak ada header EXIF yang ditemukan pada JPEG ini.';
          }
        };
        reader.readAsDataURL(file);
      } else if ((file.type || '').indexOf('image/') === 0) {
        var u = FCSP.URLManager.create(file);
        var im = new Image();
        im.onload = function () {
          infoEl.innerHTML += '<div><strong>Resolusi:</strong> ' + im.naturalWidth + ' × ' + im.naturalHeight + ' px</div>';
          rawEl.value = 'Format ' + ext.toUpperCase() + ': Edit EXIF langsung tersedia untuk JPEG. Anda tetap dapat menghapus semua metadata dengan tombol Remove Metadata.';
          FCSP.URLManager.revoke(u);
        };
        im.src = u;
      } else {
        var mediaUrl = FCSP.URLManager.create(file);
        var el = document.createElement((file.type || '').indexOf('video/') === 0 ? 'video' : 'audio');
        el.preload = 'metadata';
        el.onloadedmetadata = function () {
          infoEl.innerHTML += '<div><strong>Durasi:</strong> ' + FCSP.formatDuration(el.duration) + (el.videoWidth ? ' • <strong>Resolusi:</strong> ' + el.videoWidth + '×' + el.videoHeight : '') + '</div>';
          rawEl.value = 'Metadata media dibaca dari browser. Untuk menghapus metadata video/audio secara penuh, gunakan tombol Remove Metadata (memerlukan Hosting Mode FFmpeg.wasm untuk video).';
          FCSP.URLManager.revoke(mediaUrl);
        };
        el.src = mediaUrl;
      }
    },

    saveEditedJpeg: function () {
      if (!currentDataUrl || typeof global.piexif !== 'object') return;
      try {
        var obj = currentExifObj || { '0th': {}, Exif: {}, GPS: {} };
        obj['0th'] = obj['0th'] || {};
        obj['0th'][global.piexif.ImageIFD.ImageDescription] = document.getElementById('metaDesc').value;
        obj['0th'][global.piexif.ImageIFD.Artist] = document.getElementById('metaArtist').value;
        obj['0th'][global.piexif.ImageIFD.Copyright] = document.getElementById('metaCopy').value;
        obj['0th'][global.piexif.ImageIFD.Software] = document.getElementById('metaComment').value;
        if (document.getElementById('metaDate').value) {
          obj['0th'][global.piexif.ImageIFD.DateTime] = document.getElementById('metaDate').value;
        }
        var exifBytes = global.piexif.dump(obj);
        var newDataUrl = global.piexif.insert(exifBytes, currentDataUrl);
        fetch(newDataUrl).then(function (r) { return r.blob(); }).then(function (blob) {
          FCSP.downloadBlob(blob, FCSP.getBaseName(currentFile.name) + '_meta.jpg');
          FCSP.toast('Metadata EXIF berhasil diperbarui dan diunduh.', 'success');
        });
      } catch (err) {
        FCSP.toast('Gagal menyimpan EXIF: ' + err.message, 'error');
      }
    },

    stripMetadata: async function () {
      if (!currentFile) return;
      var ext = FCSP.getExt(currentFile.name);
      if ((currentFile.type || '').indexOf('image/') === 0 || ['jpg', 'jpeg', 'png', 'webp', 'heic', 'tiff', 'bmp'].indexOf(ext) !== -1) {
        try {
          var targetFmt = (ext === 'jpg' || ext === 'jpeg') ? 'jpg' : (ext === 'webp' ? 'webp' : 'png');
          var res = await FCSP.ImageConverter.convertImage(currentFile, { format: targetFmt, quality: 95, transparent: true });
          FCSP.downloadBlob(res.blob, FCSP.getBaseName(currentFile.name) + '_clean.' + targetFmt);
          FCSP.toast('Seluruh metadata EXIF & GPS berhasil dihapus!', 'success');
        } catch (err) {
          FCSP.toast(err.message, 'error');
        }
      } else {
        try {
          var ffmpeg = await FCSP.FFmpeg.ensureLoaded();
          var inName = 'in_' + Date.now() + '.' + ext;
          var outName = 'clean_' + Date.now() + '.' + ext;
          await ffmpeg.writeFile(inName, new Uint8Array(await currentFile.arrayBuffer()));
          await ffmpeg.exec(['-i', inName, '-map_metadata', '-1', '-c', 'copy', outName]);
          var data = await ffmpeg.readFile(outName);
          await ffmpeg.deleteFile(inName);
          await ffmpeg.deleteFile(outName);
          FCSP.downloadBlob(new Blob([data.buffer]), FCSP.getBaseName(currentFile.name) + '_clean.' + ext);
          FCSP.toast('Metadata media berhasil dihapus via FFmpeg!', 'success');
        } catch (err) {
          FCSP.toast(err.message, 'error', 6000);
        }
      }
    }
  };
})(window);
