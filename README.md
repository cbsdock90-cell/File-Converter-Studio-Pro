# FILE CONVERTER STUDIO PRO

Aplikasi **Multimedia Converter** berbasis Web (HTML5, CSS3, Vanilla JavaScript) yang berjalan **100% lokal di browser** tanpa upload ke server, tanpa login, tanpa database, dan tanpa dependensi CDN.

Mendukung **GitHub Pages**, **cPanel Shared Hosting**, dan **Local File Mode (`file://`)**!

---

## Fitur Utama (19 Modul)

| Kategori | Fitur |
| :--- | :--- |
| **Dashboard** | Statistik konversi, penghematan ruang, grafik aktivitas 7 hari, Quick Convert drag & drop, deteksi kemampuan browser |
| **Image Converter** | JPG, JPEG, PNG, WEBP, BMP, GIF, TIFF (`UTIF.js`), ICO, SVG (disanitasi), AVIF*, HEIC/HEIF (`heic-to` modern `libheif` + `heic2any`), TGA, APNG + DPI metadata (72–600 DPI), Crop, Filter, Watermark, **Mode Pixel Art (LED P5/P10)** |
| **Video Converter** | MP4, WEBM, MKV, MOV, AVI, FLV, MPEG, MPG, M4V, TS, 3GP, GIF via `FFmpeg.wasm` lokal (single-thread) |
| **Audio Converter** | MP3 & WAV (Web Audio + LAME, berjalan di Local & Hosting Mode) + AAC, OGG, FLAC, M4A, OPUS, AIFF (Hosting Mode) + Waveform Player |
| **Image Editor** | Canvas Editor, Pencil, Brush, Eraser, Text, Shape, Color Picker, Hapus Background Warna, Rotate/Flip, Filter, Undo/Redo, Before/After, **Pixel Grid** |
| **Video Editor** | Timeline, Trim, Split, Merge klip, Speed (Slow/Fast Motion), Rotate/Flip, Crop, Mute/Ganti Musik, Logo overlay, Fade In/Out, Export nyata |
| **Compressors** | Image Compressor (Target KB/MB + Before/After Slider), Video Compressor (11 preset termasuk WhatsApp, Instagram, TikTok, YouTube), Audio Compressor |
| **Multimedia Tools** | Video to GIF, Video to Audio, Video to Image (ZIP), Image to Video (WEBM Slideshow), Image to PDF (`jsPDF`) |
| **Produktivitas** | Batch Converter (Multi-file, Select Folder, Batch Rename, Download All ZIP), Metadata Editor (EXIF/GPS + Remove Metadata), Riwayat Konversi, Pengaturan (Dark/Light Mode, ID/EN) |

---

## Mode Pengoperasian

### 1. GitHub Pages / Hosting Mode (Direkomendasikan — Semua Fitur Aktif)
Repo ini sudah dilengkapi workflow GitHub Actions di `.github/workflows/deploy-pages.yml` dan `.nojekyll`.
1. Push folder ini ke repository GitHub Anda.
2. Buka **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Setiap push ke branch `main`, aplikasi otomatis ter-deploy ke `https://<username>.github.io/<repo-name>/` dengan seluruh engine **FFmpeg.wasm** dan **Service Worker** aktif penuh!

### 2. Local File Mode (`file://`)
Klik dua kali langsung pada `index.html`. Fitur Image Converter (termasuk HEIC/TIFF/TGA/BMP/ICO/GIF/DPI/Pixel Art), Image Editor, Image Compressor, Audio WAV/MP3, Video to Image, Image to Video, Image to PDF, Batch Converter, dan Metadata Editor langsung berjalan tanpa server.

### 3. cPanel Shared Hosting
Upload seluruh isi folder ke `public_html` (pastikan file `.htaccess` ikut ter-upload agar MIME type `application/wasm` aktif).

---

## Struktur Folder

```text
File-Converter-Studio-Pro-GitHub/
├── .github/workflows/deploy-pages.yml
├── .gitattributes
├── .gitignore
├── .htaccess
├── .nojekyll
├── index.html
├── LICENSE
├── LICENSES.txt
├── manifest.json
├── README.md
├── README.txt
├── sw.js
├── assets/
├── css/
├── js/
├── libs/
└── workers/
```

---

## Privasi & Keamanan
- 100% pemrosesan lokal pada memori browser pengguna.
- Tidak ada file yang dikirim ke server eksternal atau API pihak ketiga.
- Sanitasi nama file & sanitasi SVG otomatis sebelum render.
- Seluruh library open-source tercantum dalam [LICENSES.txt](LICENSES.txt).
