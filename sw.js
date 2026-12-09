/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Offline Service Worker (Hosting Mode Only)
   ========================================================================== */
const CACHE_NAME = 'fcsp-cache-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icons/logo.svg',
  './css/style.css',
  './css/dark.css',
  './css/responsive.css',
  './libs/cropper/cropper.min.css',
  './libs/cropper/cropper.min.js',
  './libs/jszip/jszip.min.js',
  './libs/jszip/FileSaver.min.js',
  './libs/jspdf/jspdf.umd.min.js',
  './libs/image-codecs/heic-to.js',
  './libs/image-codecs/heic2any.min.js',
  './libs/image-codecs/UTIF.js',
  './libs/image-codecs/gif.js',
  './libs/image-codecs/gif.worker.js',
  './libs/image-codecs/piexif.js',
  './libs/image-codecs/lame.min.js',
  './libs/ffmpeg/ffmpeg.js',
  './libs/ffmpeg/814.ffmpeg.js',
  './js/utils.js',
  './js/storage.js',
  './js/settings.js',
  './js/dashboard.js',
  './js/image-converter.js',
  './js/video-converter.js',
  './js/audio-converter.js',
  './js/image-editor.js',
  './js/video-editor.js',
  './js/compressor.js',
  './js/batch-converter.js',
  './js/metadata.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
