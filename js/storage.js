/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Storage System (LocalStorage + IndexedDB)
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};
  var SETTINGS_KEY = 'fcsp_settings_v1';
  var HISTORY_KEY = 'fcsp_history_v1';
  var PRESETS_KEY = 'fcsp_presets_v1';
  var DB_NAME = 'FCSP_Database';
  var DB_VERSION = 1;

  var DEFAULT_SETTINGS = {
    appName: 'File Converter Studio Pro',
    appLogoDataUrl: '',
    language: 'id',
    theme: 'dark', // 'light' | 'dark' | 'system'
    defaultImageFormat: 'png',
    defaultVideoFormat: 'mp4',
    defaultAudioFormat: 'mp3',
    defaultQuality: 85,
    defaultResolution: 'original',
    defaultFps: 'original',
    defaultFileNaming: '{name}_converted',
    maxConcurrency: 2,
    notifyOnComplete: true
  };

  function safeParse(str, fallback) {
    try {
      var v = JSON.parse(str);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  // IndexedDB wrapper for history & presets (gracefully falls back to LocalStorage if blocked)
  var dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!global.indexedDB) return resolve(null);
      try {
        var req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains('history')) {
            db.createObjectStore('history', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('presets')) {
            db.createObjectStore('presets', { keyPath: 'id' });
          }
        };
        req.onsuccess = function (e) { resolve(e.target.result); };
        req.onerror = function () { resolve(null); };
      } catch (err) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  FCSP.Storage = {
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,

    getSettings: function () {
      var saved = safeParse(localStorage.getItem(SETTINGS_KEY), {});
      return Object.assign({}, DEFAULT_SETTINGS, saved);
    },

    saveSettings: function (obj) {
      var merged = Object.assign({}, this.getSettings(), obj);
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged)); } catch (e) {}
      return merged;
    },

    resetSettings: function () {
      try { localStorage.removeItem(SETTINGS_KEY); } catch (e) {}
      return Object.assign({}, DEFAULT_SETTINGS);
    },

    getHistory: function () {
      return safeParse(localStorage.getItem(HISTORY_KEY), []);
    },

    addHistory: function (entry) {
      var item = Object.assign({
        id: 'h_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        timestamp: Date.now(),
        fileName: 'unknown',
        category: 'image',
        inputFormat: '',
        outputFormat: '',
        inputSize: 0,
        outputSize: 0,
        status: 'completed', // completed | failed
        durationMs: 0,
        tool: 'Image Converter'
      }, entry);

      var list = this.getHistory();
      list.unshift(item);
      if (list.length > 300) list = list.slice(0, 300);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch (e) {}

      // Mirror into IndexedDB (metadata only, never large media blobs)
      openDB().then(function (db) {
        if (!db) return;
        try {
          var tx = db.transaction('history', 'readwrite');
          tx.objectStore('history').put(item);
        } catch (e) {}
      });

      if (FCSP.Dashboard && FCSP.Dashboard.refresh) FCSP.Dashboard.refresh();
      if (FCSP.Settings && FCSP.Settings.renderHistory) FCSP.Settings.renderHistory();
      return item;
    },

    clearHistory: function () {
      try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
      openDB().then(function (db) {
        if (!db) return;
        try {
          var tx = db.transaction('history', 'readwrite');
          tx.objectStore('history').clear();
        } catch (e) {}
      });
      if (FCSP.Dashboard && FCSP.Dashboard.refresh) FCSP.Dashboard.refresh();
      if (FCSP.Settings && FCSP.Settings.renderHistory) FCSP.Settings.renderHistory();
    },

    getPresets: function () {
      return safeParse(localStorage.getItem(PRESETS_KEY), []);
    },

    savePreset: function (preset) {
      var list = this.getPresets();
      preset.id = preset.id || ('p_' + Date.now());
      list.unshift(preset);
      try { localStorage.setItem(PRESETS_KEY, JSON.stringify(list)); } catch (e) {}
      return preset;
    },

    clearCache: function () {
      FCSP.URLManager.revokeAll();
      if ('caches' in global) {
        caches.keys().then(function (keys) {
          keys.forEach(function (k) { caches.delete(k); });
        }).catch(function () {});
      }
      FCSP.toast('Cache sementara dan Object URL berhasil dibersihkan.', 'success');
    },

    exportSettings: function () {
      var data = {
        exportedAt: new Date().toISOString(),
        settings: this.getSettings(),
        presets: this.getPresets()
      };
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      FCSP.downloadBlob(blob, 'fcsp-settings-backup.json');
    },

    importSettings: function (file) {
      var self = this;
      return file.text().then(function (txt) {
        var parsed = JSON.parse(txt);
        if (!parsed || !parsed.settings) throw new Error('Format file pengaturan tidak valid.');
        self.saveSettings(parsed.settings);
        if (Array.isArray(parsed.presets)) {
          try { localStorage.setItem(PRESETS_KEY, JSON.stringify(parsed.presets)); } catch (e) {}
        }
        return self.getSettings();
      });
    },

    getStats: function () {
      var list = this.getHistory();
      var total = list.length;
      var success = 0, failed = 0, totalIn = 0, totalOut = 0;
      list.forEach(function (item) {
        if (item.status === 'completed') {
          success++;
          totalIn += Number(item.inputSize) || 0;
          totalOut += Number(item.outputSize) || 0;
        } else {
          failed++;
        }
      });
      var saved = Math.max(0, totalIn - totalOut);
      return {
        total: total,
        success: success,
        failed: failed,
        totalIn: totalIn,
        totalOut: totalOut,
        saved: saved
      };
    }
  };
})(window);
