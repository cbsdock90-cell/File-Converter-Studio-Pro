/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Dashboard Module
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  FCSP.Dashboard = {
    init: function () {
      this.render();
    },

    refresh: function () {
      if (document.getElementById('page-dashboard')) {
        this.render();
      }
    },

    render: function () {
      var root = document.getElementById('page-dashboard');
      if (!root) return;
      var stats = FCSP.Storage.getStats();
      var cap = FCSP.Capabilities.detect();
      var recent = FCSP.Storage.getHistory().slice(0, 6);

      var capBadge = function (ok, labelOk, labelNo) {
        return ok
          ? '<span class="badge badge-success">' + (labelOk || 'Didukung') + '</span>'
          : '<span class="badge badge-warning">' + (labelNo || 'Terbatas') + '</span>';
      };

      root.innerHTML =
        '<div class="stats-grid">' +
          '<div class="stat-card"><div><div class="stat-label">Total File Dikonversi</div><div class="stat-value">' + stats.total + '</div><div class="stat-sub">Semua kategori</div></div><div class="stat-icon badge-blue">' + FCSP.Icons.layers + '</div></div>' +
          '<div class="stat-card"><div><div class="stat-label">Konversi Berhasil</div><div class="stat-value" style="color:var(--success)">' + stats.success + '</div><div class="stat-sub">Gagal: ' + stats.failed + '</div></div><div class="stat-icon badge-success">' + FCSP.Icons.image + '</div></div>' +
          '<div class="stat-card"><div><div class="stat-label">Ukuran Sebelum</div><div class="stat-value">' + FCSP.formatBytes(stats.totalIn) + '</div><div class="stat-sub">Total input</div></div><div class="stat-icon badge-purple">' + FCSP.Icons.upload + '</div></div>' +
          '<div class="stat-card"><div><div class="stat-label">Ukuran Sesudah</div><div class="stat-value">' + FCSP.formatBytes(stats.totalOut) + '</div><div class="stat-sub">Total output</div></div><div class="stat-icon badge-blue">' + FCSP.Icons.download + '</div></div>' +
          '<div class="stat-card"><div><div class="stat-label">Penghematan Ruang</div><div class="stat-value" style="color:var(--success)">' + FCSP.formatBytes(stats.saved) + '</div><div class="stat-sub">' + (stats.totalIn > 0 ? Math.round((stats.saved / stats.totalIn) * 100) + '% lebih hemat' : '0% hemat') + '</div></div><div class="stat-icon badge-success">' + FCSP.Icons.compress + '</div></div>' +
        '</div>' +

        '<div class="dashboard-hero-grid">' +
          '<div class="card">' +
            '<div class="card-header">' +
              '<div class="card-title">Quick Convert — Drag &amp; Drop File</div>' +
              '<button class="btn btn-primary btn-sm" id="dashQuickBtn">Pilih File Cepat</button>' +
            '</div>' +
            '<div class="card-body">' +
              '<div class="dropzone" id="dashDropzone">' +
                '<input type="file" id="dashFileInput" multiple hidden>' +
                '<div class="dropzone-icon">' + FCSP.Icons.upload + '</div>' +
                '<div class="dropzone-title">Tarik &amp; Lepas file Gambar, Video, atau Audio di sini</div>' +
                '<div class="dropzone-sub">Otomatis diarahkan ke converter yang sesuai • 100% proses lokal di browser Anda, tanpa upload server</div>' +
              '</div>' +
              '<div class="shortcut-grid">' +
                '<button class="shortcut-card" data-goto="image-converter"><div class="badge badge-blue" style="width:fit-content">IMAGE</div><h4>Image Converter</h4><p>JPG, PNG, WEBP, HEIC, TIFF, BMP, ICO, GIF, TGA, AVIF</p></button>' +
                '<button class="shortcut-card" data-goto="video-converter"><div class="badge badge-purple" style="width:fit-content">VIDEO</div><h4>Video Converter</h4><p>MP4, WEBM, MKV, MOV, AVI, GIF via FFmpeg.wasm</p></button>' +
                '<button class="shortcut-card" data-goto="audio-converter"><div class="badge badge-success" style="width:fit-content">AUDIO</div><h4>Audio Converter</h4><p>MP3, WAV, AAC, OGG, FLAC, M4A, OPUS + Waveform</p></button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header">' +
              '<div class="card-title">Dukungan Browser &amp; Encoder</div>' +
              '<span class="badge ' + (cap.isHosting ? 'badge-success' : 'badge-warning') + '">' + (cap.isHosting ? 'Hosting Mode' : 'Local Mode') + '</span>' +
            '</div>' +
            '<div class="card-body">' +
              '<div class="capability-list">' +
                '<div class="cap-item"><span>Canvas (JPG/PNG/BMP/ICO)</span>' + capBadge(true) + '</div>' +
                '<div class="cap-item"><span>WEBP / AVIF Encode</span>' + capBadge(cap.imageEncoders.webp, (cap.imageEncoders.avif ? 'WEBP+AVIF' : 'WEBP Only')) + '</div>' +
                '<div class="cap-item"><span>HEIC / TIFF Decode</span>' + capBadge(cap.heic && cap.utif) + '</div>' +
                '<div class="cap-item"><span>GIF / PDF / ZIP</span>' + capBadge(cap.gif && cap.jspdf && cap.jszip) + '</div>' +
                '<div class="cap-item"><span>Web Audio + MP3 LAME</span>' + capBadge(cap.webAudio && cap.lame) + '</div>' +
                '<div class="cap-item"><span>FFmpeg.wasm (Video)</span>' + capBadge(cap.ffmpegUsable, 'Siap', 'Perlu HTTP') + '</div>' +
                '<div class="cap-item"><span>MediaRecorder Video</span>' + capBadge(cap.mediaRecorder) + '</div>' +
                '<div class="cap-item"><span>WebCodecs API</span>' + capBadge(cap.webCodecs, 'Aktif', 'Fallback') + '</div>' +
              '</div>' +
              (!cap.isHosting ? '<div class="alert alert-warning mt-3" style="margin-bottom:0;font-size:12px;"><div><strong>Info Local File Mode:</strong> Konversi Gambar, Kompresi, Editor, PDF, ZIP, Metadata, dan Audio WAV/MP3 aktif penuh. Untuk Video FFmpeg.wasm, jalankan lewat localhost/cPanel HTTP.</div></div>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="dashboard-bottom-grid">' +
          '<div class="card">' +
            '<div class="card-header"><div class="card-title">Grafik Aktivitas Konversi (7 Hari Terakhir)</div></div>' +
            '<div class="card-body"><canvas id="dashActivityChart" width="520" height="190" style="width:100%;height:190px;display:block;"></canvas></div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-header">' +
              '<div class="card-title">Riwayat Konversi Terakhir</div>' +
              '<button class="btn btn-ghost btn-sm" data-goto="history">Lihat Semua</button>' +
            '</div>' +
            '<div class="card-body" style="padding:10px 14px;">' +
              (recent.length ? recent.map(function (r) {
                return '<div class="file-item" style="margin-bottom:6px;cursor:default;">' +
                  '<div class="file-meta"><div class="file-name">' + FCSP.escapeHtml(r.fileName) + '</div>' +
                  '<div class="file-info">' + FCSP.escapeHtml((r.inputFormat || '').toUpperCase()) + ' &rarr; ' + FCSP.escapeHtml((r.outputFormat || '').toUpperCase()) + ' • ' + FCSP.formatBytes(r.outputSize) + '</div></div>' +
                  '<span class="badge ' + (r.status === 'completed' ? 'badge-success' : 'badge-danger') + '">' + (r.status === 'completed' ? 'OK' : 'Gagal') + '</span>' +
                '</div>';
              }).join('') : '<div class="text-muted text-sm" style="text-align:center;padding:30px 10px;">Belum ada aktivitas konversi. Coba tarik file ke area Quick Convert di atas.</div>') +
            '</div>' +
          '</div>' +
        '</div>';

      // Bind dropzone & quick route
      var dz = document.getElementById('dashDropzone');
      var inp = document.getElementById('dashFileInput');
      document.getElementById('dashQuickBtn').onclick = function () { inp.click(); };
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = function () { dz.classList.remove('dragover'); };
      dz.ondrop = function (e) {
        e.preventDefault();
        dz.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files.length) routeQuickFiles(e.dataTransfer.files);
      };
      inp.onchange = function (e) {
        if (e.target.files && e.target.files.length) routeQuickFiles(e.target.files);
        inp.value = '';
      };

      root.querySelectorAll('[data-goto]').forEach(function (btn) {
        btn.onclick = function () { FCSP.App.navigate(btn.getAttribute('data-goto')); };
      });

      drawActivityChart();
    }
  };

  function routeQuickFiles(fileList) {
    var files = Array.prototype.slice.call(fileList);
    if (files.length > 1) {
      FCSP.App.navigate('batch-converter');
      if (FCSP.BatchConverter && FCSP.BatchConverter.addFiles) FCSP.BatchConverter.addFiles(files);
      return;
    }
    var f = files[0];
    var ext = FCSP.getExt(f.name);
    var mime = (f.type || '').toLowerCase();
    if (mime.indexOf('video/') === 0 || ['mp4', 'mkv', 'mov', 'avi', 'webm', 'wmv', 'flv', 'mpeg', 'mpg', '3gp', 'm4v', 'ts'].indexOf(ext) !== -1) {
      FCSP.App.navigate('video-converter');
      if (FCSP.VideoConverter && FCSP.VideoConverter.addFiles) FCSP.VideoConverter.addFiles([f]);
    } else if (mime.indexOf('audio/') === 0 || ['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a', 'wma', 'opus', 'aiff'].indexOf(ext) !== -1) {
      FCSP.App.navigate('audio-converter');
      if (FCSP.AudioConverter && FCSP.AudioConverter.addFiles) FCSP.AudioConverter.addFiles([f]);
    } else {
      FCSP.App.navigate('image-converter');
      if (FCSP.ImageConverter && FCSP.ImageConverter.addFiles) FCSP.ImageConverter.addFiles([f]);
    }
  }

  function drawActivityChart() {
    var canvas = document.getElementById('dashActivityChart');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    var days = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({ key: d.toDateString(), label: d.getDate() + '/' + (d.getMonth() + 1), count: 0 });
    }
    FCSP.Storage.getHistory().forEach(function (item) {
      var dk = new Date(item.timestamp).toDateString();
      for (var j = 0; j < days.length; j++) {
        if (days[j].key === dk) { days[j].count++; break; }
      }
    });

    var maxVal = Math.max(4, Math.max.apply(null, days.map(function (x) { return x.count; })));
    var padL = 32, padB = 26, padT = 16, padR = 12;
    var chartW = w - padL - padR;
    var chartH = h - padT - padB;
    var barW = (chartW / days.length) * 0.54;
    var step = chartW / days.length;
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    // Grid lines
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.15)' : 'rgba(15,23,42,0.08)';
    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '11px Inter, sans-serif';
    for (var g = 0; g <= 4; g++) {
      var y = padT + (chartH / 4) * g;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillText(Math.round(maxVal - (maxVal / 4) * g), 6, y + 4);
    }

    var grad = ctx.createLinearGradient(0, padT, 0, h - padB);
    grad.addColorStop(0, '#3b82f6');
    grad.addColorStop(1, '#7c3aed');

    days.forEach(function (d, idx) {
      var bh = (d.count / maxVal) * chartH;
      var x = padL + idx * step + (step - barW) / 2;
      var y = padT + chartH - bh;
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, barW, Math.max(2, bh));
      ctx.fillStyle = isDark ? '#cbd5e1' : '#475569';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, x + barW / 2, h - 8);
      if (d.count > 0) ctx.fillText(d.count, x + barW / 2, y - 5);
    });
  }
})(window);
