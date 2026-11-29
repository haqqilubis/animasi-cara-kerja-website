# Bagaimana Cara Kerja Website — Animasi Edukasi 3D (Diorama Kertas Hangat)

Animasi edukasi 3D bergaya *Diorama Kertas Hangat* (Three.js r128 WebGL + fallback SVG 2D) berdurasi **300 detik (5 menit)** yang menjelaskan perjalanan permintaan website, mulai dari mengetik URL di browser sampai proses rendering di layar.
Seluruh pustaka (`js/lib/three.min.js`) dan font (`fonts/`) tersimpan **lokal** tanpa ES Modules atau CDN, sehingga berjalan langsung saat `index.html` dibuka dengan klik ganda (`file://`).

## Cara Menjalankan
1. Buka folder `animasi-cara-kerja-website`.
2. Klik ganda `index.html` di Chrome, Edge, atau Firefox versi terbaru.
3. Klik tombol **Play** atau tekan **Spasi** (suara SFX & BGM otomatis aktif setelah interaksi).

## Kontrol
| Kontrol | Fungsi |
|---|---|
| Play / Pause (atau Spasi) | Memulai dan menjeda animasi |
| Restart | Mengulang dari detik 00:00 |
| Tombol 1–10 (atau tombol angka keyboard) | Lompat ke Adegan 1–10 |
| Slider waktu | Geser ke detik tertentu |
| ← / → | Mundur / maju 5 detik |
| **H** | Mode Rekam: menyembunyikan seluruh kontrol, mengunci rasio 16:9 (1920×1080) |
| **⬇ Unduh MP4** | Merender otomatis seluruh animasi 1920×1080 + audio ke format `.mp4` (Chrome / Edge) |
| Tombol Suara & Slider Volume | Bisukan / atur volume SFX, BGM, dan Voice Over |

## Struktur Proyek
```
animasi-cara-kerja-website/
├── index.html          Panggung 1920x1080, layer label, transisi, kontrol
├── css/
│   ├── style.css       @font-face lokal, palet hangat, HUD, subtitle >= 28px
│   └── animations.css  Transisi ringan UI kontrol (gerak adegan murni di JS)
├── fonts/              Font lokal Plus Jakarta Sans & JetBrains Mono (.woff2)
├── audio/              vo_manifest.js, README.md, slot vo_01.mp3..vo_10.mp3
└── js/
    ├── lib/three.min.js  Three.js r128 UMD lokal
    ├── engine.js         Palet, easing lengkap, track(), kamera, transisi, label pool
    ├── subtitles.js      Naskah 10 adegan edukasi (0–300 detik)
    ├── audio.js          SFX Web Audio API deterministik, BGM ducking, slot VO
    ├── characters.js     Rig karakter 3D berrig hierarki + IK 2-segmen (+ fallback SVG)
    ├── props3d.js        Properti diorama 3D, pencahayaan, InstancedMesh
    ├── scenes.js         Cadangan Mode B (SVG 2D)
    ├── scenes3d.js       10 adegan 3D lengkap + shot list kamera
    └── main.js           Engine timeline 300 dtk, HUD 10 titik, Mode Rekam
```

## Anggota Kelompok
- Tafazzul
- Bayu
- Satria

Kelas **TRPL 5A** — Tugas Proyek Grafika Komputer
