/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Settings, History & Help Pages
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  FCSP.Settings = {
    get: function () {
      return FCSP.Storage.getSettings();
    },

    applyTheme: function (themeMode) {
      var resolved = themeMode;
      if (themeMode === 'system') {
        resolved = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
      }
      document.documentElement.setAttribute('data-theme', resolved);
      var icon = document.getElementById('themeIcon');
      if (icon) {
        icon.innerHTML = resolved === 'dark'
          ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
          : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
      }
    },

    applyBranding: function () {
      var s = this.get();
      var titleEl = document.getElementById('brandTitle');
      if (titleEl) titleEl.textContent = s.appName || 'File Converter';
      document.title = s.appName || 'FILE CONVERTER STUDIO PRO';
      var logoEl = document.getElementById('brandLogo');
      if (logoEl) {
        var src = s.appLogoDataUrl || 'assets/icons/logo.svg';
        logoEl.innerHTML = '<img src="' + src + '" alt="Logo">';
      }
      var langBtn = document.getElementById('btnLangToggle');
      if (langBtn) langBtn.textContent = (s.language || 'id').toUpperCase();
    },

    init: function () {
      var s = this.get();
      this.applyTheme(s.theme);
      this.applyBranding();
      this.renderSettingsPage();
      this.renderHistory();
      this.renderHelpPage();
    },

    renderSettingsPage: function () {
      var root = document.getElementById('page-settings');
      if (!root) return;
      var s = this.get();
      root.innerHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;" class="settings-grid">' +
          '<div class="card">' +
            '<div class="card-header"><div class="card-title">' + FCSP.Icons.settings + ' Tampilan &amp; Identitas Aplikasi</div></div>' +
            '<div class="card-body">' +
              '<div class="form-group"><label class="form-label">Nama Aplikasi</label><input id="setAppName" class="form-control" value="' + FCSP.escapeHtml(s.appName) + '"></div>' +
              '<div class="form-group"><label class="form-label">Logo Aplikasi (Opsional, PNG/SVG)</label><input id="setAppLogo" type="file" accept="image/*" class="form-control"></div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Bahasa</label><select id="setLang" class="form-select">' +
                  '<option value="id"' + (s.language === 'id' ? ' selected' : '') + '>Bahasa Indonesia</option>' +
                  '<option value="en"' + (s.language === 'en' ? ' selected' : '') + '>English</option>' +
                '</select></div>' +
                '<div class="form-group"><label class="form-label">Tema Aplikasi</label><select id="setTheme" class="form-select">' +
                  '<option value="dark"' + (s.theme === 'dark' ? ' selected' : '') + '>Tema Gelap (Dark)</option>' +
                  '<option value="light"' + (s.theme === 'light' ? ' selected' : '') + '>Tema Terang (Light)</option>' +
                  '<option value="system"' + (s.theme === 'system' ? ' selected' : '') + '>Ikuti Sistem</option>' +
                '</select></div>' +
              '</div>' +
              '<div class="switch-row"><span>Notifikasi selesai konversi</span><label class="toggle-switch"><input id="setNotify" type="checkbox"' + (s.notifyOnComplete ? ' checked' : '') + '><span class="toggle-slider"></span></label></div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header"><div class="card-title">Pengaturan Default Konversi</div></div>' +
            '<div class="card-body">' +
              '<div class="form-row-3">' +
                '<div class="form-group"><label class="form-label">Default Image</label><select id="setDefImg" class="form-select">' +
                  ['png', 'jpg', 'webp', 'avif', 'bmp', 'gif', 'ico'].map(function (f) { return '<option value="' + f + '"' + (s.defaultImageFormat === f ? ' selected' : '') + '>' + f.toUpperCase() + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="form-group"><label class="form-label">Default Video</label><select id="setDefVid" class="form-select">' +
                  ['mp4', 'webm', 'mkv', 'mov', 'avi', 'gif'].map(function (f) { return '<option value="' + f + '"' + (s.defaultVideoFormat === f ? ' selected' : '') + '>' + f.toUpperCase() + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="form-group"><label class="form-label">Default Audio</label><select id="setDefAud" class="form-select">' +
                  ['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a', 'opus'].map(function (f) { return '<option value="' + f + '"' + (s.defaultAudioFormat === f ? ' selected' : '') + '>' + f.toUpperCase() + '</option>'; }).join('') +
                '</select></div>' +
              '</div>' +
              '<div class="form-row-3">' +
                '<div class="form-group"><label class="form-label">Default Quality (%)</label><input id="setDefQual" type="number" min="1" max="100" class="form-control" value="' + s.defaultQuality + '"></div>' +
                '<div class="form-group"><label class="form-label">Default Resolution</label><select id="setDefRes" class="form-select">' +
                  ['original', '1080p', '720p', '480p'].map(function (r) { return '<option value="' + r + '"' + (s.defaultResolution === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="form-group"><label class="form-label">Default FPS</label><select id="setDefFps" class="form-select">' +
                  ['original', '60', '30', '24', '15'].map(function (r) { return '<option value="' + r + '"' + (s.defaultFps === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') +
                '</select></div>' +
              '</div>' +
              '<div class="form-row">' +
                '<div class="form-group"><label class="form-label">Pola Nama File ({name})</label><input id="setDefNaming" class="form-control" value="' + FCSP.escapeHtml(s.defaultFileNaming) + '"></div>' +
                '<div class="form-group"><label class="form-label">Konversi Bersamaan (1-4)</label><input id="setMaxConc" type="number" min="1" max="4" class="form-control" value="' + s.maxConcurrency + '"></div>' +
              '</div>' +
              '<div class="flex flex-wrap gap-2 mt-3">' +
                '<button class="btn btn-primary" id="btnSaveSettings">Simpan Pengaturan</button>' +
                '<button class="btn btn-secondary" id="btnExportSettings">Export Settings</button>' +
                '<label class="btn btn-secondary" style="cursor:pointer;">Import Settings<input id="inputImportSettings" type="file" accept=".json" hidden></label>' +
                '<button class="btn btn-secondary" id="btnClearCache">Clear Cache</button>' +
                '<button class="btn btn-danger-outline" id="btnResetSettings">Reset Pengaturan</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('setAppLogo').onchange = function (e) {
        var f = e.target.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          FCSP.Storage.saveSettings({ appLogoDataUrl: reader.result });
          FCSP.Settings.applyBranding();
          FCSP.toast('Logo aplikasi diperbarui.', 'success');
        };
        reader.readAsDataURL(f);
      };

      document.getElementById('btnSaveSettings').onclick = function () {
        var updated = FCSP.Storage.saveSettings({
          appName: document.getElementById('setAppName').value.trim() || 'File Converter Studio Pro',
          language: document.getElementById('setLang').value,
          theme: document.getElementById('setTheme').value,
          notifyOnComplete: document.getElementById('setNotify').checked,
          defaultImageFormat: document.getElementById('setDefImg').value,
          defaultVideoFormat: document.getElementById('setDefVid').value,
          defaultAudioFormat: document.getElementById('setDefAud').value,
          defaultQuality: Math.max(1, Math.min(100, parseInt(document.getElementById('setDefQual').value, 10) || 85)),
          defaultResolution: document.getElementById('setDefRes').value,
          defaultFps: document.getElementById('setDefFps').value,
          defaultFileNaming: document.getElementById('setDefNaming').value || '{name}_converted',
          maxConcurrency: Math.max(1, Math.min(4, parseInt(document.getElementById('setMaxConc').value, 10) || 2))
        });
        FCSP.Settings.applyTheme(updated.theme);
        FCSP.Settings.applyBranding();
        if (FCSP.App && FCSP.App.renderSidebar) FCSP.App.renderSidebar();
        FCSP.toast('Pengaturan berhasil disimpan.', 'success');
      };

      document.getElementById('btnExportSettings').onclick = function () { FCSP.Storage.exportSettings(); };
      document.getElementById('inputImportSettings').onchange = function (e) {
        var f = e.target.files[0];
        if (!f) return;
        FCSP.Storage.importSettings(f).then(function (u) {
          FCSP.Settings.applyTheme(u.theme);
          FCSP.Settings.applyBranding();
          FCSP.Settings.renderSettingsPage();
          FCSP.toast('Pengaturan berhasil diimpor.', 'success');
        }).catch(function (err) { FCSP.toast(err.message, 'error'); });
      };
      document.getElementById('btnClearCache').onclick = function () { FCSP.Storage.clearCache(); };
      document.getElementById('btnResetSettings').onclick = function () {
        var def = FCSP.Storage.resetSettings();
        FCSP.Settings.applyTheme(def.theme);
        FCSP.Settings.applyBranding();
        FCSP.Settings.renderSettingsPage();
        FCSP.toast('Pengaturan dikembalikan ke default.', 'info');
      };
    },

    renderHistory: function () {
      var root = document.getElementById('page-history');
      if (!root) return;
      var list = FCSP.Storage.getHistory();
      var rows = list.length ? list.map(function (h, i) {
        var savedPct = (h.inputSize > 0 && h.outputSize > 0)
          ? Math.round((1 - h.outputSize / h.inputSize) * 100)
          : 0;
        var badge = h.status === 'completed'
          ? '<span class="badge badge-success">Completed</span>'
          : '<span class="badge badge-danger">Failed</span>';
        return '<tr>' +
          '<td>' + (i + 1) + '</td>' +
          '<td><strong>' + FCSP.escapeHtml(h.fileName) + '</strong><div class="text-muted text-sm">' + FCSP.escapeHtml(h.tool || '') + '</div></td>' +
          '<td><span class="badge badge-muted">' + FCSP.escapeHtml((h.inputFormat || '-').toUpperCase()) + '</span> &rarr; <span class="badge badge-blue">' + FCSP.escapeHtml((h.outputFormat || '-').toUpperCase()) + '</span></td>' +
          '<td>' + FCSP.formatBytes(h.inputSize) + '</td>' +
          '<td>' + FCSP.formatBytes(h.outputSize) + (savedPct > 0 ? ' <span class="badge badge-success">-' + savedPct + '%</span>' : '') + '</td>' +
          '<td>' + badge + '</td>' +
          '<td class="text-muted text-sm">' + FCSP.formatDate(h.timestamp) + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">Belum ada riwayat konversi.</td></tr>';

      root.innerHTML =
        '<div class="card">' +
          '<div class="card-header">' +
            '<div class="card-title">' + FCSP.Icons.history + ' Riwayat Konversi (' + list.length + ')</div>' +
            '<button class="btn btn-danger-outline btn-sm" id="btnClearHistory">Clear History</button>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th>#</th><th>Nama File</th><th>Konversi</th><th>Ukuran Asli</th><th>Ukuran Output</th><th>Status</th><th>Waktu</th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table></div>' +
        '</div>';

      var btn = document.getElementById('btnClearHistory');
      if (btn) btn.onclick = function () {
        FCSP.Storage.clearHistory();
        FCSP.toast('Riwayat konversi dibersihkan.', 'info');
      };
    },

    renderHelpPage: function () {
      var root = document.getElementById('page-help');
      if (!root) return;
      var cap = FCSP.Capabilities.detect();
      root.innerHTML =
        '<div class="card mb-4">' +
          '<div class="card-header"><div class="card-title">' + FCSP.Icons.help + ' Panduan Penggunaan &amp; Mode Pengoperasian</div></div>' +
          '<div class="card-body">' +
            '<div class="alert ' + (cap.isHosting ? 'alert-success' : 'alert-warning') + '">' +
              '<div><strong>Mode Saat Ini: ' + FCSP.escapeHtml(cap.mode) + '</strong><br>' +
              (cap.isHosting
                ? 'Seluruh fitur aktif termasuk FFmpeg.wasm single-thread untuk konversi Video, Audio, Video Editor, Video to GIF, dan kompresi video.'
                : 'Anda membuka aplikasi langsung via file:// (Local File Mode). Fitur Image Converter (JPG, PNG, WEBP, BMP, ICO, TGA, TIFF, HEIC, SVG, GIF), Image Editor (Pixel Grid), Image Compressor, Audio Converter (WAV &amp; MP3 via Web Audio + LAME), Image to PDF, Metadata Editor, dan Batch Image berjalan penuh 100% lokal. Untuk fitur Video FFmpeg.wasm, upload folder ini ke cPanel/public_html atau jalankan lewat HTTP server lokal.') +
              '</div>' +
            '</div>' +
            '<h3 style="font-size:15px;margin:14px 0 8px;">Cara Upload ke Shared Hosting (cPanel / public_html)</h3>' +
            '<ol style="padding-left:20px;color:var(--text-secondary);line-height:1.8;">' +
              '<li>Upload file <code>File-Converter-Studio-Pro.zip</code> ke folder <code>public_html</code> atau subfolder di cPanel File Manager.</li>' +
              '<li>Klik kanan lalu pilih <strong>Extract</strong>.</li>' +
              '<li>Pastikan file <code>.htaccess</code> ikut terekstrak agar MIME type <code>application/wasm</code> aktif.</li>' +
              '<li>Buka domain Anda di browser — tidak perlu PHP, Node.js, database, atau instalasi FFmpeg server.</li>' +
            '</ol>' +
            '<h3 style="font-size:15px;margin:16px 0 8px;">Privasi &amp; Keamanan</h3>' +
            '<p style="color:var(--text-secondary);">Seluruh file diproses 100% di RAM browser Anda. Tidak ada file yang pernah di-upload ke server eksternal, tidak memerlukan login, tidak memerlukan API key, dan tidak ada tracking.</p>' +
          '</div>' +
        '</div>';
    }
  };
})(window);
