/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Main Application Controller & Router
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  var MENU_GROUPS = [
    {
      label: 'Utama',
      items: [
        { id: 'dashboard', key: 'nav_dashboard', icon: 'dashboard', sub: 'Ringkasan statistik, grafik aktivitas & konversi cepat' }
      ]
    },
    {
      label: 'Converter',
      items: [
        { id: 'image-converter', key: 'nav_image_converter', icon: 'image', sub: 'Konversi JPG, PNG, WEBP, HEIC, TIFF, BMP, ICO, GIF, TGA, AVIF + Pixel Art LED' },
        { id: 'video-converter', key: 'nav_video_converter', icon: 'video', sub: 'Konversi MP4, WEBM, MKV, MOV, AVI, GIF dengan kontrol codec & bitrate' },
        { id: 'audio-converter', key: 'nav_audio_converter', icon: 'audio', sub: 'Konversi MP3, WAV, AAC, OGG, FLAC, M4A, OPUS + Waveform Player' }
      ]
    },
    {
      label: 'Editor',
      items: [
        { id: 'image-editor', key: 'nav_image_editor', icon: 'edit', sub: 'Canvas Editor, Crop, Filter, Text, Shape, Color Picker & Pixel Grid' },
        { id: 'video-editor', key: 'nav_video_editor', icon: 'scissors', sub: 'Trim, Cut, Split, Merge, Speed, Rotate, Watermark, Subtitle & Export nyata' }
      ]
    },
    {
      label: 'Compressor',
      items: [
        { id: 'image-compressor', key: 'nav_image_compressor', icon: 'compress', sub: 'Perkecil ukuran gambar dengan target KB/MB & perbandingan Before/After' },
        { id: 'video-compressor', key: 'nav_video_compressor', icon: 'compress', sub: 'Kompresi video dengan preset WhatsApp, Instagram, TikTok, YouTube & target MB' },
        { id: 'audio-compressor', key: 'nav_audio_compressor', icon: 'compress', sub: 'Perkecil ukuran file audio dengan kontrol bitrate & sample rate' }
      ]
    },
    {
      label: 'Multimedia Tools',
      items: [
        { id: 'video-to-gif', key: 'nav_video_to_gif', icon: 'gif', sub: 'Ubah potongan video menjadi animasi GIF berkualitas tinggi' },
        { id: 'video-to-audio', key: 'nav_video_to_audio', icon: 'audio', sub: 'Ekstrak trek audio dari file video ke MP3, WAV, AAC, FLAC' },
        { id: 'video-to-image', key: 'nav_video_to_image', icon: 'film', sub: 'Ambil frame video per detik/interval dan simpan ke JPG/PNG/WEBP/ZIP' },
        { id: 'image-to-video', key: 'nav_image_to_video', icon: 'video', sub: 'Gabungkan urutan gambar + musik + teks menjadi video' },
        { id: 'image-to-pdf', key: 'nav_image_to_pdf', icon: 'pdf', sub: 'Susun banyak gambar ke dokumen PDF A4/A3/A5/Letter/Custom' }
      ]
    },
    {
      label: 'Produktivitas & Sistem',
      items: [
        { id: 'batch-converter', key: 'nav_batch_converter', icon: 'layers', sub: 'Antrean konversi banyak file sekaligus, Batch Rename & Download ZIP' },
        { id: 'metadata-editor', key: 'nav_metadata_editor', icon: 'tag', sub: 'Baca, edit, dan hapus metadata EXIF/GPS/Media demi privasi' },
        { id: 'history', key: 'nav_history', icon: 'history', sub: 'Catatan riwayat konversi lokal' },
        { id: 'settings', key: 'nav_settings', icon: 'settings', sub: 'Tema, bahasa, default format, backup & cache' },
        { id: 'help', key: 'nav_help', icon: 'help', sub: 'Panduan penggunaan, Local vs Hosting Mode & Upload cPanel' }
      ]
    }
  ];

  var currentPage = 'dashboard';

  FCSP.App = {
    init: function () {
      this.updateModePill();
      this.renderSidebar();
      this.bindGlobalEvents();

      // Initialize all modules
      FCSP.Settings.init();
      FCSP.Dashboard.init();
      if (FCSP.ImageConverter) FCSP.ImageConverter.init();
      if (FCSP.VideoConverter) FCSP.VideoConverter.init();
      if (FCSP.AudioConverter) FCSP.AudioConverter.init();
      if (FCSP.ImageEditor) FCSP.ImageEditor.init();
      if (FCSP.VideoEditor) FCSP.VideoEditor.init();
      if (FCSP.Compressor) FCSP.Compressor.init();
      if (FCSP.BatchConverter) FCSP.BatchConverter.init();
      if (FCSP.Metadata) FCSP.Metadata.init();

      this.navigate('dashboard');
      this.registerServiceWorker();
    },

    updateModePill: function () {
      var pill = document.getElementById('modePill');
      var txt = document.getElementById('modePillText');
      if (!pill || !txt) return;
      if (FCSP.isHostingMode) {
        pill.classList.remove('local');
        txt.textContent = 'Hosting Mode (Full Engine)';
      } else {
        pill.classList.add('local');
        txt.textContent = 'Local File Mode (file://)';
      }
    },

    renderSidebar: function () {
      var nav = document.getElementById('sidebarNav');
      if (!nav) return;
      nav.innerHTML = MENU_GROUPS.map(function (grp) {
        var itemsHtml = grp.items.map(function (it) {
          var active = it.id === currentPage ? ' active' : '';
          return '<button class="nav-item' + active + '" data-page="' + it.id + '" title="' + FCSP.escapeHtml(FCSP.t(it.key)) + '">' +
            (FCSP.Icons[it.icon] || '') +
            '<span class="nav-label">' + FCSP.escapeHtml(FCSP.t(it.key)) + '</span>' +
          '</button>';
        }).join('');
        return '<div class="nav-group"><div class="nav-group-label">' + grp.label + '</div>' + itemsHtml + '</div>';
      }).join('');

      nav.querySelectorAll('.nav-item').forEach(function (btn) {
        btn.onclick = function () {
          FCSP.App.navigate(btn.getAttribute('data-page'));
          document.getElementById('sidebar').classList.remove('mobile-open');
        };
      });
    },

    navigate: function (pageId) {
      var target = document.getElementById('page-' + pageId);
      if (!target) return;
      currentPage = pageId;

      document.querySelectorAll('.page-section').forEach(function (sec) {
        sec.classList.toggle('active', sec.id === 'page-' + pageId);
      });
      document.querySelectorAll('.nav-item').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-page') === pageId);
      });

      var meta = null;
      MENU_GROUPS.forEach(function (g) {
        g.items.forEach(function (it) { if (it.id === pageId) meta = it; });
      });
      if (meta) {
        document.getElementById('topbarTitle').textContent = FCSP.t(meta.key);
        document.getElementById('topbarSubtitle').textContent = meta.sub;
      }

      if (pageId === 'dashboard' && FCSP.Dashboard) FCSP.Dashboard.refresh();
      if (pageId === 'history' && FCSP.Settings) FCSP.Settings.renderHistory();
      document.getElementById('contentViewport').scrollTop = 0;
    },

    bindGlobalEvents: function () {
      var sidebar = document.getElementById('sidebar');
      var overlay = document.getElementById('sidebarOverlay');

      document.getElementById('btnCollapseSidebar').onclick = function () {
        sidebar.classList.toggle('collapsed');
      };

      document.getElementById('btnMobileMenu').onclick = function () {
        if (window.innerWidth <= 860) {
          sidebar.classList.toggle('mobile-open');
        } else {
          sidebar.classList.toggle('collapsed');
        }
      };

      overlay.onclick = function () {
        sidebar.classList.remove('mobile-open');
      };

      document.getElementById('btnThemeToggle').onclick = function () {
        var cur = document.documentElement.getAttribute('data-theme');
        var next = cur === 'dark' ? 'light' : 'dark';
        FCSP.Storage.saveSettings({ theme: next });
        FCSP.Settings.applyTheme(next);
        if (currentPage === 'dashboard') FCSP.Dashboard.refresh();
      };

      document.getElementById('btnLangToggle').onclick = function () {
        var cur = FCSP.Settings.get().language || 'id';
        var next = cur === 'id' ? 'en' : 'id';
        FCSP.Storage.saveSettings({ language: next });
        FCSP.Settings.applyBranding();
        FCSP.App.renderSidebar();
        FCSP.App.navigate(currentPage);
        FCSP.toast(next === 'id' ? 'Bahasa diubah ke Indonesia' : 'Language switched to English', 'info');
      };

      document.getElementById('btnQuickConvertTop').onclick = function () {
        FCSP.App.navigate('dashboard');
        var inp = document.getElementById('dashFileInput');
        if (inp) inp.click();
      };

      document.getElementById('modalCloseBtn').onclick = FCSP.closeModal;
      document.getElementById('globalModal').onclick = function (e) {
        if (e.target === this) FCSP.closeModal();
      };
    },

    registerServiceWorker: function () {
      if ('serviceWorker' in navigator && FCSP.isHostingMode) {
        var isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (isSecure) {
          navigator.serviceWorker.register('sw.js').catch(function () {});
        }
      }
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    FCSP.App.init();
  });
})(window);
