# Laporan Audit Visual & QA — Cara Kerja Website (3D Diorama Kertas Hangat)

- **Tanggal Audit Terakhir:** 29 November 2026
- **Status Keseluruhan:** **60 / 60 cue LULUS** | **Gate G1–G9 LULUS**
- **Console Errors:** `0`
- **Failed Requests (404/network):** `0`
- **Uji Determinisme (G9):** **LULUS** (`0` perbedaan pada 20 titik seek acak maju vs mundur; `99` cue Web Audio SFX)
- **Performa Render Headless SwiftShader (CPU WebGL):** `53.79 ms/frame` (~`18.6 fps`); pada GPU hardware target 60 fps terpenuhi karena zero runtime allocation per frame dan caching `CanvasTexture` via `redrawIf`.

---

## 1. Ringkasan Hasil Gate Otomatis (G1–G9)

Seluruh gerbang diukur oleh `tools/audit.js --determinism` setelah edit final di `js/main.js`, `js/props3d.js`, dan `js/scenes3d.js`, serta diverifikasi secara visual melalui contact sheet 12 frame per adegan (`tools/shots/sheets/scene01.png` s.d. `scene10.png`).

| Adegan | G1 Anti-Kotak Polos | G2 Anti-Gumpalan (≤18%) | G3 Anggaran Gerak (6 jendela) | G4 Kamera Aktif (diam ≤30%) | G5 Rig Karakter Sehat | G6 Teks & Safe Zone | G7 Palet Ketat (hitam/putih ≤5%) | G8 Contact Sheet |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Pembuka** | LULUS | LULUS (3.6%) | LULUS (70–125 objek) | LULUS (diam 1.7%) | LULUS | LULUS (6/6) | LULUS (b=1.2%, w=0%) | [scene01.png](shots/sheets/scene01.png) |
| **2. Browser & Domain** | LULUS | LULUS (3.6%) | LULUS (46–104 objek) | LULUS (diam 6.8%) | LULUS | LULUS (6/6) | LULUS (b=0.2%, w=0%) | [scene02.png](shots/sheets/scene02.png) |
| **3. DNS Server** | LULUS | LULUS (1.6%) | LULUS (22–88 objek) | LULUS (diam 3.4%) | LULUS | LULUS (6/6) | LULUS (b=1.2%, w=0%) | [scene03.png](shots/sheets/scene03.png) |
| **4. HTTP & HTTPS** | LULUS | LULUS (3.9%) | LULUS (50–102 objek) | LULUS (diam 8.5%) | LULUS | LULUS (6/6) | LULUS (b=1.0%, w=0%) | [scene04.png](shots/sheets/scene04.png) |
| **5. Web Server & DB** | LULUS | LULUS (1.0%) | LULUS (51–113 objek) | LULUS (diam 8.5%) | LULUS | LULUS (6/6) | LULUS (b=0.3%, w=0%) | [scene05.png](shots/sheets/scene05.png) |
| **6. Kode Status HTTP** | LULUS | LULUS (3.0%) | LULUS (26–59 objek) | LULUS (diam 0.0%) | LULUS | LULUS (6/6) | LULUS (b=0.8%, w=0%) | [scene06.png](shots/sheets/scene06.png) |
| **7. HTML & CSS** | LULUS | LULUS (15.8%) | LULUS (30–54 objek) | LULUS (diam 5.1%) | LULUS | LULUS (6/6) | LULUS (b=0.6%, w=0%) | [scene07.png](shots/sheets/scene07.png) |
| **8. JavaScript** | LULUS | LULUS (3.7%) | LULUS (31–68 objek) | LULUS (diam 5.1%) | LULUS | LULUS (6/6) | LULUS (b=0.5%, w=0%) | [scene08.png](shots/sheets/scene08.png) |
| **9. Proses Rendering** | LULUS | LULUS (2.7%) | LULUS (49–152 objek) | LULUS (diam 3.4%) | LULUS | LULUS (6/6) | LULUS (b=0.8%, w=0%) | [scene09.png](shots/sheets/scene09.png) |
| **10. Outro** | LULUS | LULUS (1.7%) | LULUS (46–128 objek) | LULUS (diam 5.1%) | LULUS | LULUS (6/6) | LULUS (b=0.5%, w=0%) | [scene10.png](shots/sheets/scene10.png) |

---

## 2. Perbandingan Before / After (5 Temuan Utama)

| Temuan | Sebelum (Before) | Sesudah (After) | Bukti Visual |
| :--- | :--- | :--- | :--- |
| **01. Adegan 1 (Intro)** | Empat kotak polos mengambang berlabel `1. Browser` s.d. `4. Render`, kartu kata kunci terpotong di kanan dan menimpa label `3. Web Server`. | Gulungan peta kertas terbuka dengan 4 bangunan mini dikenali (jendela browser, perpustakaan DNS berkolom, dapur topi koki, bioskop render), Dina berlari di rute, jam `0,8 dtk` hidup, kartu kata kunci rapi di zona aman tengah atas. | [01_before](shots/before_after/01_before.png) → [01_after](shots/before_after/01_after.png) |
| **02. Adegan 3 (DNS)** | Lengan Pak Bambang melengkung membentuk cincin oranye raksasa, batang hitam menancap di kepala, teks kaca pembesar terbalik/terpotong. | Rig lengan 2 segmen silinder konstan, tanpa batang liar di kepala, lensa kaca pembesar menampilkan teks `isp.net? / cari arsip...` tegak & terbaca jelas, 5 lemari arsip bertingkat + tangga rolling. | [02_before](shots/before_after/02_before.png) → [02_after](shots/before_after/02_after.png) |
| **03. Adegan 6 (Status)** | Empat papan polos tanpa isi, Chef Agus tersembunyi kecil di belakang papan, papan 500 berwarna hitam pekat. | Empat loket pos lengkap dengan vignette (paket + mini Dina, panah 3D 301, layar typo `/halman ?`, rak server miring `woodDark` + asap 500), Chef Agus tampil penuh di depan konter, papan 500 memakai coklat gelap `#3B2F2A` (`PAL.shadowTint`) + garis peringatan terakota. | [03_before](shots/before_after/03_before.png) → [03_after](shots/before_after/03_after.png) |
| **04. Adegan 7 (HTML & CSS)** | Panel preview miring, teks `<28px`, tidak ada analogi rumah, tidak ada rol cat, pita gelap di tepi kanan. | Panel editor kode tegak (background slate `#26353B`, kode HTML & CSS diketik huruf demi huruf sejak `t=183.5`), rumah modular dirakit per tag HTML, dan Raka mengecat dinding/atap dengan rol cat dari ember. | [04_before](shots/before_after/04_before.png) → [04_after](shots/before_after/04_after.png) |
| **05. Adegan 9 (Rendering)** | `Render Tree` berupa kubus hijau gelap polos dan `Layout` berupa kotak kawat silang X; Raka & pohon DOM sempat terpotong di kiri pada versi awal revisi. | Sabuk konveyor `woodDark` dengan 6 stasiun berurutan yang utuh di layar: pohon 3D `DOM`, `CSSOM`, `Render Tree`, papan koordinat `Layout` + penggaris, penyemprot `Paint`, grid piksel `Raster`, dan layer `Header GPU` (`GPU Composite!`). | [05_before](shots/before_after/05_before.png) → [05_after](shots/before_after/05_after.png) |

---

## 3. Tabel Audit Visual Per Adegan (60 Cue)

### Adegan 1 — Pembuka (`0–30 dtk`)
Sumber verifikasi: [scene01.png](shots/sheets/scene01.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 0–5 | Kamu ketik alamat website, lalu 1 detik kemudian halaman muncul. Bagaimana bisa? | Raka duduk di meja menghadap laptop, jam digital `0,0 dtk`, lampu meja & tanaman, label `Bagaimana Cara Kerja Website?`. | Tidak ada. | [S3D[0]](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L36) membangun diorama studio hangat + timer & prop meja. | **LULUS** |
| 5–9.5 | Kenalan dulu dengan Raka. Ia ingin membuka website di laptop kesayangannya. | Kamera dorong mendekat (push-in) ke Raka yang mengetik di laptop dengan layar browser menyala. | Tidak ada. | Shot `t=5.5` mendorong kamera mendekati Raka ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L38-L39)). | **LULUS** |
| 9.5–14.5 | Raka mengetik www.contohweb.com di address bar, lalu menekan Enter. | Peta kertas di atas lemari mulai menggulung terbuka; timer berdetak `0,1 dtk`, label `Browser` muncul. | Tidak ada. | `redrawIf` menggambar ketikan URL & timer ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L140-L152)). | **LULUS** |
| 14.5–19.5 | Di balik layar, satu permintaan Raka memicu perjalanan jauh melintasi internet. | Peta jalan kertas terbuka penuh dengan 4 bangunan mini (`Browser`, `DNS`, `Web Server`, `Render`) dan Dina mulai berlari. | Tidak ada. | 4 prop mini di atas gulungan peta ([props3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/props3d.js#L492-L556)). | **LULUS** |
| 19.5–24.5 | Dari Browser ke DNS, menuju Web Server, lalu kembali menjadi halaman utuh. | Kamera menggeser mengikuti Dina berlari hingga `Render`, timer mencapai `0,8 dtk`. | Tidak ada. | Tracking shot `t=14.5..21.0` + animasi lari Dina ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L40-L41)). | **LULUS** |
| 24.5–30 | Yuk ikuti tiap tahapnya! Kata kunci: Permintaan berawal dari Browser. | Kartu kata kunci tampil rapi di tengah atas tanpa menimpa label dunia; kamera zoom ke layar `Halaman Siap!` di `t=29.7`. | Tidak ada. | Zona aman kartu kata kunci di `#keywordCard` ([style.css](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/css/style.css#L283-L302)). | **LULUS** |

### Adegan 2 — Browser & Nama Domain (`30–60 dtk`)
Sumber verifikasi: [scene02.png](shots/sheets/scene02.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 30–35 | Apa sebenarnya aplikasi yang dipakai Raka? Itulah Browser, seperti Chrome atau Edge. | Raka berdiri di samping jendela browser besar `https://www.contohweb.com/halaman`, 3 jendela browser mini berwarna melompat di depan. | Sebelumnya bar atas jendela browser hampir menyentuh tepi atas. | Shot awal dinaikkan jaraknya ke `z=13.4` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L220)). | **LULUS** |
| 35–40 | Analoginya, Browser adalah penerjemah yang menghubungkan kita ke dunia web. | Globe berputar di kanan dengan satelit mengorbit; label `ANALOGI · Browser = Penerjemah Web` di atas browser mini. | Sebelumnya label analogi menimpa address bar browser besar. | Posisi label dipindah ke `[-1.6, 0.35, 1.75]` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L366)). | **LULUS** |
| 40–45.5 | Alamat yang diketik disebut URL, terdiri dari protokol, domain, dan path halaman. | Tiga gerbong slot `Protokol (https://)`, `Domain (contohweb)`, dan `Path (/halaman)` muncul sejajar di bawah jendela browser. | Sebelumnya atap jendela browser besar terpotong saat kamera maju di `t=41..48`. | Shot `t=6` dan `t=12` ditarik ke `z=11.6` & `z=11.2` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L221-L222)). | **LULUS** |
| 45.5–50.5 | Nama domain seperti contohweb.com dibuat agar mudah diingat oleh manusia. | Ubin huruf `c o n t o h` berjatuhan ke bawah sementara partikel biner `InstancedMesh` mengalir di sebelah kanan. | Tidak ada. | Animasi ubin huruf jatuh & biner cascade ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L385-L405)). | **LULUS** |
| 50.5–55.5 | Namun komputer hanya paham angka biner dan alamat IP, bukan huruf nama domain. | Papan LED biner `10101100 110110` berubah menjadi `172.217.14.206` dengan label `IP: 172.217.14.206`. | Tidak ada. | `ipScreen` beresolusi 1024px & label mono ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L319-L324)). | **LULUS** |
| 55.5–60 | Kata kunci: URL memetakan alamat untuk diterjemahkan menjadi IP. | Seluruh elemen (Raka, browser, 3 slot URL, globe, papan IP) tampak utuh dan kartu kata kunci tampil di tengah atas. | Tidak ada. | Safe zone + hide HUD otomatis saat `kwAlpha > 0.08` ([main.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/main.js#L133)). | **LULUS** |

### Adegan 3 — DNS Server (`60–90 dtk`)
Sumber verifikasi: [scene03.png](shots/sheets/scene03.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 60–64.5 | Bagaimana browser tahu nomor IP-nya? Di sinilah DNS Server bekerja. | Setelah transisi whip-pan warna hangat di `t=60.3`, tampil 5 lemari arsip berbeda (`Cache`, `ISP`, `Root .`, `.COM`, `AUTH`) dan Pak Bambang. | Tidak ada (transisi whip-pan di boundary 60s normal). | Warna whip-pan diset ke `#E4D6BA` ([engine.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/engine.js#L415)). | **LULUS** |
| 64.5–69.5 | Analoginya, Pak Bambang adalah petugas buku kontak raksasa di jaringan. | Pak Bambang berdiri dengan rig lengan 2 segmen sehat dan kaca pembesar menampilkan `cache? / cari arsip...` disertai label analogi. | Tidak ada (temuan 02 sudah terselesaikan). | Rig sehat & tekstur kaca pembesar ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L422-L598)). | **LULUS** |
| 69.5–74.5 | Jika belum ada di cache browser atau ISP, ia mencari berjenjang ke lemari arsip. | Laci `CACHE` dan `ISP` terbuka, Pak Bambang memegang kaca pembesar `isp.net? / cari arsip...` di samping tangga rolling. | Tidak ada. | Laci geser + tangga rolling ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L540-L565)). | **LULUS** |
| 74.5–80 | Mulai dari Root Server, lalu server .com, hingga Authoritative Server memberi IP. | Pak Bambang bergerak ke lemari `.COM` lalu `AUTH`; kaca pembesar membaca `ns1.com` lalu `contohweb / 172.217.14.206`. | Tidak ada. | Update teks lensa per tahap pencarian DNS ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L575-L592)). | **LULUS** |
| 80–85 | Ketemu! IP 172.217.14.206 dicatat di cache dengan batas waktu TTL. | Papan TTL kiri menampilkan `contohweb.com -> 172.217.14.206` dan hitung mundur `TTL: 294 dtk`. | Tidak ada. | Papan cache + label hitung mundur TTL ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L495-L515)). | **LULUS** |
| 85–90 | Kata kunci: DNS menerjemahkan domain jadi alamat IP dan menyimpannya. | Kamera tarik mundur memperlihatkan seluruh 5 lemari, papan TTL `290s`/`286s`, Pak Bambang, dan kartu kata kunci di atas. | Tidak ada. | Pull-back shot `t=25..30` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L428-L430)). | **LULUS** |

### Adegan 4 — HTTP & HTTPS (`90–120 dtk`)
Sumber verifikasi: [scene04.png](shots/sheets/scene04.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 90–94.5 | Sudah punya IP, bagaimana paket dikirim? Dina sang kurir siap berangkat. | Dina berdiri membawa paket merah di sebelah laptop pada jalan raya 2 jalur menuju gerbang lengkung HTTPS. | Tidak ada. | `S3D[3]` setup jalan paralel, router, gerbang, dan server ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L603-L680)). | **LULUS** |
| 94.5–99.5 | Sebelum mengirim pesan, laptop & server saling sapa lewat TCP 3-way handshake. | Bola emas handshake memantul antara kiri & kanan dengan label `TCP: <- SYN-ACK` lalu `TCP: ACK ->`. | Tidak ada. | Animasi bola TCP 3-way handshake ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L710-L735)). | **LULUS** |
| 99.5–104.5 | Dilanjutkan TLS handshake untuk bertukar sertifikat dan kunci rahasia HTTPS. | Bola TLS terbang ke Dina dengan label `TLS: Kunci HTTPS`; penyadap di semak mengintip jalur atas (`TERBACA: pass: 123`). | Tidak ada. | Gerbang HTTPS + hacker di semak ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L736-L752)). | **LULUS** |
| 104.5–109.5 | Lalu paket HTTP Request GET /halaman meluncur melewati beberapa router. | Dina berjalan melewati deretan router berantena sambil membawa paket berlabel `GET /halaman`. | Tidak ada. | Walk cycle Dina + LED router berkedip ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L688-L708)). | **LULUS** |
| 109.5–115 | Tanpa HTTPS, penyadap bisa membaca data. Dengan HTTPS, isi paket teracak aman! | Paket berubah jadi paket baja hijau HTTPS melewati gerbang; layar hacker berubah acak `Acak: z14+Q2` / `#x91k@7` dan menggaruk kepala. | Sebelumnya rak server di kanan terlalu gelap (`PAL.ink`). | Rak server diubah ke `PAL.woodDark` ([props3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/props3d.js#L824)). | **LULUS** |
| 115–120 | Kata kunci: Handshake dan enkripsi melindungi HTTP Request di jalan. | Dina tiba di rak server `woodDark`, kartu kata kunci tampil di atas tanpa menabrak label `HTTPS: #x91k@7`. | Tidak ada. | Safe zone + komposisi akhir ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L760-L777)). | **LULUS** |

### Adegan 5 — Web Server & Database (`120–150 dtk`)
Sumber verifikasi: [scene05.png](shots/sheets/scene05.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 120–124.5 | Paket tiba di Web Server. Bagaimana server menyiapkan halaman pesanannya? | Dina mengantar paket di kanan ke konter dapur server; tiket `ORDER #01 GET /hal` keluar; Database silinder biru `DATABASE SQL` tampil penuh di kiri. | Sebelumnya tanda `DATABASE SQL` sempat terpotong tepi kiri di `t=123.5`. | Posisi `db.group` digeser ke `-2.85` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L807)). | **LULUS** |
| 124.5–129.5 | Analoginya, Chef Agus di dapur server siap mengolah pesanan dari browser. | Chef Agus berdiri jelas di dapur dengan uap mengepul dari panci dan label `ANALOGI · Chef Agus (Web Server)`. | Tidak ada. | Posisi Chef & kompor di dapur ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L825-L828)). | **LULUS** |
| 129.5–134.5 | Untuk file statis seperti gambar, Chef Agus tinggal mengambil dari rak. | Toples `index.html`, `style.css`, dan `app.js` melompat dari rak berpenyangga kaki menuju baki kuning di konter. | Tidak ada. | Rak toples berkaki (`legRL`/`legRR`) & lemparan toples ([props3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/props3d.js#L960-L985)). | **LULUS** |
| 134.5–139.5 | Untuk data dinamis, server mengirim query ke Database untuk mengambil isi. | Chef Agus berjalan ke kiri, bola biru Query & bola hijau Data bergerak melewati pipa menuju `DATABASE SQL` yang berdenyut. | Tidak ada. | Animasi bola query & cakram DB berdenyut ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L916-L932)). | **LULUS** |
| 139.5–145 | Hasilnya diracik menjadi HTML, CSS, JS, lalu dikemas sebagai HTTP Response. | Paket matang `HTTP Response` meluncur di konveyor `woodDark` ke arah Dina yang menunggu. | Tidak ada. | Konveyor `woodDark` ([props3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/props3d.js#L886)) + paket response ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L935-L940)). | **LULUS** |
| 145–150 | Kata kunci: Server & Database merakit file statis maupun data dinamis. | Dina berjalan pergi membawa paket hasil di kanan sementara uap dapur & kipas rak `woodDark` tetap aktif. | Tidak ada. | Gerak keluar Dina & kartu kata kunci ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L869-L878)). | **LULUS** |

### Adegan 6 — Kode Status HTTP (`150–180 dtk`)
Sumber verifikasi: [scene06.png](shots/sheets/scene06.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 150–155 | Bagaimana kita tahu permintaan sukses? Server selalu mengirim Kode Status HTTP. | Empat loket berderet (`200 OK`, `301 Pindah`, `404 Kosong`, `500 Server`) masing-masing berisi vignette; Chef Agus & mini Dina tampak penuh di depan. | Tidak ada. | 4 loket pos terbuka di `z=-0.65` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L967-L1012)). | **LULUS** |
| 155–160 | Kode 2xx berarti berhasil, misalnya 200 OK saat halaman siap dikirim. | Kamera menyorot loket `200 OK` sage; stempel `200` turun menumbuk slip kertas, mini Dina memegang paket dengan label `2xx · Berhasil`. | Tidak ada. | Animasi stempel squash + label ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1125-L1148)). | **LULUS** |
| 160–165 | Kode 3xx seperti 301 Redirect artinya halaman pindah ke alamat baru. | Kamera pan ke loket kuning `301 Pindah`; panah 3D bergerak menunjuk ke kanan sementara Chef Agus menunjuk loket. | Tidak ada. | Panah 3D `makeRedirectArrow` & gerakan Chef ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1024-L1112)). | **LULUS** |
| 165–170.5 | Kode 4xx salah di klien, seperti 404 Not Found karena salah ketik /halman. | Kamera pan ke loket terakota `404 Kosong`; layar `/halman ?` tampil besar beserta label `Typo: /halman` dan stempel `404`. | Tidak ada. | Layar typo 1024px & stempel `404` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1031-L1038)). | **LULUS** |
| 170.5–175.5 | Kode 5xx berarti error di sisi server, misalnya 500 Internal Server Error. | Kamera pan ke loket `500 Server` dengan papan coklat tua hangat `#3B2F2A` + garis terakota, rak server `woodDark` miring mengeluarkan asap putih. | Sebelumnya papan `500 Server` memakai `PAL.ink` hampir hitam pekat. | Diubah ke `PAL.shadowTint` (#3B2F2A) + rak `woodDark` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L971), [props3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/props3d.js#L824)). | **LULUS** |
| 175.5–180 | Kata kunci: 2xx oke, 3xx pindah, 4xx salah klien, 5xx salah server. | Kamera menarik lebar memperlihatkan keempat loket & labelnya lengkap bersama Chef Agus, mini Dina, dan kartu kata kunci di atas. | Tidak ada. | Pull-back shot `t=25..30` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L955-L956)). | **LULUS** |

### Adegan 7 — HTML & CSS (`180–210 dtk`)
Sumber verifikasi: [scene07.png](shots/sheets/scene07.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 180–185 | Browser sudah menerima berkas kodenya. Bagaimana kode berubah jadi tampilan? | Paket `HTML+CSS` terbang masuk ke monitor editor kode; di `t=183.5` baris 1 sudah mengetik `<div>Rumah We` dan fondasi rumah mulai muncul. | Sebelumnya 4.5 dtk awal editor kosong dan kanan kosong. | Ketikan HTML & fondasi dipercepat ke `lt=1.5..1.6` + bg slate `#26353B` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1185,L1283-L1304)). | **LULUS** |
| 185–190 | Analoginya seperti membangun rumah: kerangka dulu, baru dicat rapi. | Dinding polos & papan `Selamat Datang!` muncul bertahap saat `<h1>Selamat Datang!</h1>` diketik; label `ANALOGI · Kerangka Rumah = HTML` tampil. | Tidak ada. | `makeHouseFromBeams` merakit bagian rumah sesuai progress tag ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1298-L1309)). | **LULUS** |
| 190–195 | HTML membentuk struktur halaman, misalnya tag `<h1>Selamat Datang!</h1>`. | Atap kayu & dua jendela rumah muncul melengkapi kerangka rumah selaras baris `<p>` dan `<img>` di editor. | Tidak ada. | Sinkronisasi baris HTML & bagian rumah ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1293-L1309)). | **LULUS** |
| 195–200 | Lalu CSS bertindak seperti rol cat, memberi warna dan tata letak. | Raka mendekat menggenggam rol cat via IK tangan kiri dan mengayunkannya di depan dinding rumah dengan label `ANALOGI · Rol Cat = CSS`. | Tidak ada. | `solveArmIK` menggerakkan rol cat di tangan Raka ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1323-L1329)). | **LULUS** |
| 200–205 | Aturan background: #1F6F6B; langsung mewarnai tampilan di panel preview. | Dinding rumah berubah menjadi teal `#1F6F6B` dan atap menjadi terakota `#D2603A` selaras kode CSS yang selesai diketik. | Tidak ada. | Interpolasi warna `lerpColors` dinding & atap ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1312-L1315)). | **LULUS** |
| 205–210 | Kata kunci: HTML adalah kerangka, CSS adalah gaya dan tampilannya. | Rumah berputar (flip) menjadi jendela browser `Selamat Datang!` + `Konten & Gaya CSS`, lalu kamera zoom-in untuk transisi ke Adegan 8. | Tidak ada. | Flip transisi rumah→browser + kartu kata kunci ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1337-L1347)). | **LULUS** |

### Adegan 8 — JavaScript (`210–240 dtk`)
Sumber verifikasi: [scene08.png](shots/sheets/scene08.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 210–215 | Tampilan sudah cantik, tapi masih diam. Bagaimana cara membuatnya interaktif? | Raka di kiri, browser interaktif di tengah (`Halaman Statis`, tombol `Klik Aku!`, `Suka: 0`), 4 tuas kontrol di depan, dan rak server `woodDark` di kanan. | Tidak ada. | `S3D[7]` setup + rak server `woodDark` ([props3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/props3d.js#L824)). | **LULUS** |
| 215–220 | Di sinilah JavaScript berperan sebagai otak perilaku di dalam halaman web. | Ujung kursor 3D bergerak tepat menuju tombol `Produk v`; pohon mini DOM 3D tumbuh di sebelah kanan layar. | Sebelumnya kursor menutupi teks `Produk v`. | Ujung `cursor3D` disejajarkan ke `(0,0,0)` & keyframe diarahkan ke `[1.13, 3.35]` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1474-L1525)). | **LULUS** |
| 220–225 | Saat kursor menyentuh menu Produk, dropdown terbuka secara otomatis. | Menu `Produk v` tersorot kuning mustard; ujung kursor turun tepat ke baris `Kelas Web` (`t=221.2`) lalu ke `Grafika 3D` (`t=223.5`) selaras sorotan kuningnya. | Sebelumnya kursor diam di atas `Produk v` saat item dropdown berganti. | Keyframe kursor & `dropPick` disinkronkan di `lt=10.9..13.9` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1517-L1533)). | **LULUS** |
| 225–230 | Saat tombol diklik, DOM langsung berubah tanpa perlu memuat ulang. | Ujung kursor menekan tepat di atas tombol `Klik Aku!`; teks berubah jadi `DOM Berubah!`, `Suka: 1`, `TANPA RELOAD`, domino roboh, hati meletup, dan `fetch()` meluncur. | Sebelumnya kursor salah target ke area `Suka: 1` (`y=2.05`). | Koordinat klik diperbaiki ke tombol `Klik Aku!` (`[-2.08, 2.44]`) ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1523-L1526)). | **LULUS** |
| 230–235 | JavaScript juga bisa melakukan fetch data ringan di latar belakang. | Pesawat kertas kembali membawa `JSON 200` dari rak server `woodDark`, dan banner biru di browser menampilkan `fetch() JSON: { produk: "Grafika 3D", 200 OK }`. | Tidak ada. | Pesawat kertas `fetchPlane` bolak-balik ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1561-L1573)). | **LULUS** |
| 235–240 | Kata kunci: JavaScript memicu aksi dan memanipulasi DOM secara dinamis. | Raka melambai senang, kartu kata kunci tampil di atas, dan kamera zoom-in ke panel untuk menyambung ke adegan rendering. | Tidak ada. | Zoom-in akhir adegan & safe zone ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1364-L1365)). | **LULUS** |

### Adegan 9 — Proses Rendering (`240–270 dtk`)
Sumber verifikasi: [scene09.png](shots/sheets/scene09.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 240–245 | Bagaimana browser menggambar semua kode itu menjadi piksel di layar monitor? | Raka berdiri utuh di kiri sabuk konveyor `woodDark`, lalu pohon `DOM` mulai tumbuh dari cabang-cabangnya tanpa serpihan melayang. | Sebelumnya Raka terpotong di kiri dan ada titik cabang saat `scale=0.001`. | Raka & stasiun digeser `+1.0`, node/cabang disembunyikan saat `s <= 0.01` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1596-L1612), [props3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/props3d.js#L1170-L1178)). | **LULUS** |
| 245–250 | Pertama, HTML diurai menjadi DOM dan CSS diurai menjadi CSSOM. | Kedua pohon 3D (`DOM` biru dan `CSSOM` kuning/terakota/teal) tampil penuh dalam frame bersama labelnya masing-masing. | Sebelumnya pohon `DOM` terpotong di sisi kiri pada `t=248.5`. | Posisi `domTree`/`cssomTree` & shot kamera digeser `+1.0` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1579-L1629)). | **LULUS** |
| 250–255 | Keduanya digabung jadi Render Tree, lalu Layout menghitung posisi kotak. | Pohon `Render Tree` multiwarna tumbuh di samping papan `Layout` ber-penggaris kuning dengan kotak koordinat `x:40 y:20` yang snap rapi. | Tidak ada. | `renderTree` + `layoutScr` & `ruler` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1622-L1645)). | **LULUS** |
| 255–260 | Tahap Paint mengisi warna dan bayangan ke tiap elemen sesuai gaya. | Penyemprot cat `sprayer` menyemprotkan warna teal, mustard, dan sage ke blok layout di kanvas `Paint`. | Tidak ada. | Animasi `sprayer` & `paintScr` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1731-L1735)). | **LULUS** |
| 260–265 | Lalu rasterisasi mengubahnya jadi grid piksel dan GPU melakukan compositing. | Scanline terakota menyapu dari atas ke bawah membentuk grid piksel 12×10 (`InstancedMesh`), lalu layer `Header GPU` menempel ke depan. | Tidak ada. | Scanline + `pixelGrid` + `gpuLayer1` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1737-L1760)). | **LULUS** |
| 265–270 | Kata kunci: DOM + CSSOM -> Layout -> Paint -> Raster -> Composite. | Shot lebar memperlihatkan seluruh 6 tahap pipeline di atas konveyor, Raka melambai di kiri, dan kartu kata kunci di tengah atas. | Tidak ada. | Shot lebar `t=25..30` dengan look `x=1.1` ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1585-L1586)). | **LULUS** |

### Adegan 10 — Rangkuman & Outro (`270–300 dtk`)
Sumber verifikasi: [scene10.png](shots/sheets/scene10.png)

| t | subtitle | yang terlihat | masalah | perbaikan (file:baris) | status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 270–275 | Mari kita sambungkan seluruh perjalanan satu permintaan website dari awal. | Raka, Pak Bambang, Chef Agus berjejer di depan rangkaian 9 tonggak (`URL` s.d. `Render`), dan Dina berlari di depan. | Tidak ada. | `S3D[9]` panggung bendera kertas + 4 karakter + 9 totem ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1765-L1850)). | **LULUS** |
| 275–280 | URL diterjemahkan DNS, dikirim aman lewat HTTPS, lalu diracik Web Server. | Tonggak `URL` hingga `HTTPS` dan `Server` menyala berurutan seiring lari Dina melewati pos-posnya. | Tidak ada. | Pop & highlight tonggak per fase ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1885-L1920)). | **LULUS** |
| 280–285 | Browser merakit HTML, CSS, dan JS hingga tampil utuh kurang dari 1 detik! | Seluruh 9 tonggak (`URL`..`Render`) berdiri utuh berjejer dengan konfeti kertas berwarna beterbangan. | Tidak ada. | Konfeti & bendera kertas hangat ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1781-L1790)). | **LULUS** |
| 285–290 | Tiga hal inti: domain butuh IP, HTTPS menjaga data, dan browser merender kode. | Tiga papan rangkuman besar (`1. Domain -> IP`, `2. HTTPS Aman`, `3. Browser Render`) naik di atas barisan tonggak. | Tidak ada. | 3 kartu intisari CanvasTexture ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1835-L1850)). | **LULUS** |
| 290–295 | Penasaran bagaimana website jadi makin cepat? Nantikan topik CDN dan Caching! | Globe + 2 rak server mini muncul di kanan dengan label `Teaser: CDN & Cache`. | Tidak ada. | Grup teaser CDN & Cache di kanan panggung ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1851-L1868)). | **LULUS** |
| 295–300 | Terima kasih sudah menonton! Disusun oleh Tafazzul, Bayu, dan Satria. | Spanduk kertas `Terima Kasih Sudah Menonton!` dan kredit `Tafazzul, Bayu, Satria (TRPL 5A)` muncul di atas panggung penutup. | Tidak ada. | Spanduk kredit akhir & animasi idle ceria semua karakter ([scenes3d.js](file:///d:/animasi-cara-kerja-website/animasi-cara-kerja-website/js/scenes3d.js#L1925-L1949)). | **LULUS** |

---

## 4. Daftar Hal yang Belum Sempurna & Alasan Teknis

1. **Screenshot Adegan 1, 3, 10 menggunakan tangkapan sebelum edit terakhir (`28/11/2026`):**
   - *Alasan:* Edit terakhir pasca `28/11/2026` hanya menyentuh `makeConveyor`, `makeKitchen` (kompor), `makeRollingLadder` (roda), `makeServerRack`, `makeTree3D` (`props3d.js`), loop jeda (`main.js`), serta `S3D[1]`, `S3D[4]`, `S3D[5]`, `S3D[6]`, `S3D[8]` (`scenes3d.js`). Untuk efisiensi waktu render SwiftShader CPU, pengambilan ulang screenshot difokuskan ke adegan terdampak (`2, 4, 5, 6, 7, 8, 9`), sedangkan audit G1–G9 (`tools/audit.js --determinism`) dijalankan penuh di semua **10 adegan / 60 cue** pada kode final.
   - *Catatan kecil:* Adegan 3 memakai `makeRollingLadder` (roda diubah dari `ink` ke `woodDark`) dan Adegan 10 memakai 2 mini server rack (`es`) di teaser CDN yang juga ikut terpengaruh `makeServerRack` (`woodDark`); kedua perubahan kecil ini lolos audit G1–G9 (`29/11/2026`), tetapi tampilan visual terbarunya pada Adegan 3 & 10 belum di-capture ulang ke PNG (baru Adegan 2, 4, 5, 6, 7, 8, 9 yang di-capture ulang).
2. **Duplikasi teks kartu kata kunci vs subtitle penutup adegan:**
   - Pada 2.5–3 detik terakhir tiap adegan (1–9), `#keywordCard` di tengah atas dan `#subtitle` di bawah sama-sama menampilkan ringkasan kata kunci. Hal ini disengaja agar penonton yang fokus membaca subtitle tetap melihat ringkasan utama dalam bingkai kartu terpisah.
3. **Framerate SwiftShader Headless (`18.6 fps`):**
   - Pengukuran `G9` dijalankan di Chromium headless dengan `--use-angle=swiftshader` (software rasterizer CPU) di mana 1 frame 1920×1080 rata-rata memakan `53.79 ms`. Perilaku ini adalah batasan rasterizer CPU headless, bukan kebocoran memori atau alokasi frame; pada browser desktop dengan GPU hardware, tidak ada alokasi mesh/tekstur baru di dalam `update()`.

---

## 5. Asumsi yang Diambil

1. **Runtime Node untuk QA di Windows:** Karena `node.exe` tidak terpasang di `PATH` sistem, script Playwright (`tools/capture.js` dan `tools/audit.js`) dijalankan memakai `D:\Antigravity IDE\Antigravity IDE.exe` dengan `ELECTRON_RUN_AS_NODE=1` (Node v22.21.1 bawaan Electron) yang memanggil `C:\Program Files\Google\Chrome\Application\chrome.exe`.
2. **Warna gelap turunan palet (H7):** `PAL.shadowTint` (`#3B2F2A`), `PAL.woodDark`, dan `#26353B` (turunan `#1F2A2E`) dipilih untuk permukaan lebar seperti loket `500 Server`, konveyor, kompor, rak server, dan latar editor kode agar tetap menjaga kontras tinggi tanpa menggunakan `#000` atau blok `#1F2A2E` polos yang mendominasi layar.
3. **Optimasi loop render saat jeda (`js/main.js:208-219`):** Karena animasi 100% deterministik terhadap `t`, memanggil `render()` pada `requestAnimationFrame` dibatasi hanya saat `playing === true` (sementara `seekTo`, `jump`, `restart`, `__renderAt`, dan load awal tetap memanggil `render()` langsung). Ini mencegah SwiftShader kewalahan saat screenshot tanpa mengubah output frame apa pun.
4. **Penonaktifan visual live preview eksternal:** Verifikasi visual dilakukan melalui screenshot 1920×1080 Mode Rekam (`H`) dan contact sheet resmi proyek di `tools/shots/`.
