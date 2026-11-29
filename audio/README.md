# Slot Audio (Voice Over & BGM Opsional)

1. Simpan rekaman narasi per adegan di folder ini dengan nama:
   - `vo_01.mp3` (Adegan 1: 00:00–00:30)
   - `vo_02.mp3` (Adegan 2: 00:30–01:00)
   - ...
   - `vo_10.mp3` (Adegan 10: 04:30–05:00)
2. Buka `audio/vo_manifest.js`, lalu ubah `enabled: false` menjadi `enabled: true`.
3. Saat `vo_XX.mp3` diputar, BGM otomatis diturunkan (ducking) agar suara narasi jelas.
4. Tanpa file MP3 sekalipun, SFX Web Audio API dan BGM hangat bawaan tetap aktif otomatis setelah tombol Play diklik.
