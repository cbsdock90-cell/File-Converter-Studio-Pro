================================================================================
FILE CONVERTER STUDIO PRO v1.0.0
Aplikasi Multimedia Converter Lokal di Browser (100% Client-Side)
================================================================================

1. RINGKASAN APLIKASI
---------------------
FILE CONVERTER STUDIO PRO adalah aplikasi web statis (HTML5, CSS3, Vanilla JS)
yang memproses gambar, video, audio, GIF, PDF, kompresi, dan metadata 100%
secara lokal pada browser Anda tanpa upload ke server, tanpa login, dan tanpa
instalasi Node.js, Python, PHP, atau FFmpeg desktop.

2. DUA MODE PENGOPERASIAN
-------------------------
A. MODE 1 — Local File Mode (file://)
   - Klik dua kali langsung pada file `index.html`.
   - Fitur yang berjalan penuh 100% lokal:
     * Image Converter (JPG, JPEG, PNG, WEBP, BMP, GIF, TIFF, ICO, SVG, AVIF*,
       HEIC/HEIF decode, TGA, DPI metadata, Pixel Art LED P5/P10, Crop, Filter,
       Watermark)
     * Image Editor (Canvas, Brush, Pencil, Eraser, Text, Shape, Color Picker,
       Hapus Background Warna, Pixel Grid, Before/After, Undo/Redo)
     * Image Compressor (Preset, Target KB/MB, Before/After Slider, Batch ZIP)
     * Audio Converter (WAV PCM & MP3 via Web Audio + LAME + Waveform Player)
     * Audio Compressor (MP3 64-192 kbps + Mono/Stereo)
     * Video to Image (Ekstrak frame video via Canvas -> PNG/JPG/WEBP/ZIP)
     * Image to Video (Slideshow Video WEBM via Canvas + MediaRecorder)
     * Image to PDF (jsPDF A4/A3/A5/Letter, Portrait/Landscape, Margin)
     * Batch Converter (Gambar & Audio WAV/MP3 + Batch Rename + ZIP)
     * Metadata Editor (Baca/Edit EXIF JPEG & Hapus Metadata Privasi)
   - Catatan: Pada protokol file://, browser memblokir Web Worker & WebAssembly
     FFmpeg.wasm demi keamanan. Aplikasi akan memberi informasi jelas tanpa
     meminta Anda menonaktifkan keamanan browser.

B. MODE 2 — Hosting Mode (HTTP / HTTPS / localhost / cPanel)
   - Seluruh fitur Mode 1 PLUS seluruh fitur FFmpeg.wasm single-thread core:
     * Video Converter (MP4, WEBM, MKV, MOV, AVI, FLV, MPEG, MPG, M4V, TS, 3GP, GIF)
     * Video Editor (Trim, Merge, Speed, Rotate, Flip, Crop, Mute/Music, Logo, Export)
     * Video Compressor (Preset WhatsApp, Instagram, TikTok, YouTube, Target MB)
     * Audio Converter Lanjutan (AAC, OGG, FLAC, M4A, OPUS, AIFF)
     * Video to GIF & Video to Audio
     * Offline PWA Service Worker

3. PANDUAN UPLOAD KE SHARED HOSTING (cPanel / public_html)
----------------------------------------------------------
1. Login ke cPanel -> buka File Manager -> masuk ke `public_html` (atau subfolder).
2. Upload `File-Converter-Studio-Pro.zip`.
3. Klik kanan file ZIP -> pilih Extract.
4. Pastikan file `.htaccess` ikut terekstrak agar server mengirim MIME type
   `application/wasm` untuk file `libs/ffmpeg/ffmpeg-core.wasm`.
5. Akses melalui browser (Chrome/Edge/Firefox). Tidak butuh PHP atau Database!

4. DAFTAR FORMAT & CODEC YANG DIDUKUNG
--------------------------------------
- Image Input : JPG, JPEG, PNG, WEBP, BMP, GIF, TIFF, ICO, SVG, AVIF*, HEIC,
                HEIF, APNG, TGA
- Image Output: JPG, JPEG, PNG, WEBP, BMP, GIF, TIFF, ICO, SVG, AVIF*, TGA
  (*AVIF bergantung dukungan encoder browser modern)
- Video Output (Hosting Mode FFmpeg.wasm):
  MP4 (H.264/MPEG-4), WEBM (VP9/VP8), MKV, MOV, AVI, FLV, MPEG/MPG (MPEG-2),
  M4V, TS, 3GP, GIF
- Audio Output:
  MP3, WAV (Local & Hosting Mode); AAC, OGG, FLAC, M4A, OPUS, AIFF (Hosting Mode)
- Dokumen & Arsip: PDF (jsPDF), ZIP (JSZip)
================================================================================
