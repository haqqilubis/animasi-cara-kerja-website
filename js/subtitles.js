/* Data 10 adegan, naskah edukasi (Hook -> Analogi -> Istilah -> Demo -> Kata Kunci),
   serta subtitle <= 2 baris x 42 karakter pada ~15 karakter/detik. */
window.AnimApp = window.AnimApp || {};
(function () {
  'use strict';
  var A = window.AnimApp;
  A.TOTAL = 300;

  A.sceneInfo = [
    { no: 1,  title: 'Pembuka',               short: 'Intro',    start: 0,   end: 30,  keyword: 'Kata kunci: Permintaan berawal dari Browser.' },
    { no: 2,  title: 'Browser & Nama Domain', short: 'Domain',   start: 30,  end: 60,  keyword: 'Kata kunci: URL memetakan domain ke angka IP.' },
    { no: 3,  title: 'DNS Server',            short: 'DNS',      start: 60,  end: 90,  keyword: 'Kata kunci: DNS mencari IP dan menyimpan cache TTL.' },
    { no: 4,  title: 'HTTP & HTTPS',          short: 'HTTPS',    start: 90,  end: 120, keyword: 'Kata kunci: TCP + TLS mengenkripsi paket HTTP.' },
    { no: 5,  title: 'Web Server & Database', short: 'Server',   start: 120, end: 150, keyword: 'Kata kunci: Server & Database merakit HTTP Response.' },
    { no: 6,  title: 'Kode Status HTTP',      short: 'Status',   start: 150, end: 180, keyword: 'Kata kunci: 2xx oke, 3xx pindah, 4xx klien, 5xx server.' },
    { no: 7,  title: 'HTML & CSS',            short: 'HTML/CSS', start: 180, end: 210, keyword: 'Kata kunci: HTML adalah kerangka, CSS adalah gaya.' },
    { no: 8,  title: 'JavaScript',            short: 'JS',       start: 210, end: 240, keyword: 'Kata kunci: JavaScript mengubah DOM tanpa reload.' },
    { no: 9,  title: 'Proses Rendering',      short: 'Render',   start: 240, end: 270, keyword: 'Kata kunci: DOM + CSSOM -> Layout -> Paint -> Raster.' },
    { no: 10, title: 'Rangkuman & Outro',     short: 'Outro',    start: 270, end: 300, keyword: 'Kata kunci: Domain -> IP -> HTTPS -> Server -> Render.' }
  ];

  var raw = [
    /* Adegan 1: Intro (0-30) */
    [0,     5,     'Kamu ketik alamat website, lalu 1 detik\nkemudian halaman muncul. Bagaimana bisa?'],
    [5,     9.5,   'Kenalan dulu dengan Raka. Ia ingin\nmembuka website di laptop kesayangannya.'],
    [9.5,   14.5,  'Raka mengetik www.contohweb.com\ndi address bar, lalu menekan Enter.'],
    [14.5,  19.5,  'Di balik layar, satu permintaan Raka\nmemicu perjalanan jauh melintasi internet.'],
    [19.5,  24.5,  'Dari Browser ke DNS, menuju Web Server,\nlalu kembali menjadi halaman utuh.'],
    [24.5,  30,    'Yuk ikuti tiap tahapnya! Kata kunci:\nPermintaan berawal dari Browser.'],

    /* Adegan 2: Browser & Domain (30-60) */
    [30,    35,    'Apa sebenarnya aplikasi yang dipakai Raka?\nItulah Browser, seperti Chrome atau Edge.'],
    [35,    40,    'Analoginya, Browser adalah penerjemah\nyang menghubungkan kita ke dunia web.'],
    [40,    45.5,  'Alamat yang diketik disebut URL, terdiri\ndari protokol, domain, dan path halaman.'],
    [45.5,  50.5,  'Nama domain seperti contohweb.com\ndibuat agar mudah diingat oleh manusia.'],
    [50.5,  55.5,  'Namun komputer hanya paham angka biner\ndan alamat IP, bukan huruf nama domain.'],
    [55.5,  60,    'Kata kunci: URL memetakan alamat\nuntuk diterjemahkan menjadi IP.'],

    /* Adegan 3: DNS (60-90) */
    [60,    64.5,  'Bagaimana browser tahu nomor IP-nya?\nDi sinilah DNS Server bekerja.'],
    [64.5,  69.5,  'Analoginya, Pak Bambang adalah petugas\nbuku kontak raksasa di jaringan.'],
    [69.5,  74.5,  'Jika belum ada di cache browser atau ISP,\nia mencari berjenjang ke lemari arsip.'],
    [74.5,  80,    'Mulai dari Root Server, lalu server .com,\nhingga Authoritative Server memberi IP.'],
    [80,    85,    'Ketemu! IP 172.217.14.206 dicatat di\ncache dengan batas waktu TTL.'],
    [85,    90,    'Kata kunci: DNS menerjemahkan domain\njadi alamat IP dan menyimpannya.'],

    /* Adegan 4: HTTP & HTTPS (90-120) */
    [90,    94.5,  'Sudah punya IP, bagaimana paket dikirim?\nDina sang kurir siap berangkat.'],
    [94.5,  99.5,  'Sebelum mengirim pesan, laptop & server\nsaling sapa lewat TCP 3-way handshake.'],
    [99.5,  104.5, 'Dilanjutkan TLS handshake untuk bertukar\nsertifikat dan kunci rahasia HTTPS.'],
    [104.5, 109.5, 'Lalu paket HTTP Request GET /halaman\nmeluncur melewati beberapa router.'],
    [109.5, 115,   'Tanpa HTTPS, penyadap bisa membaca data.\nDengan HTTPS, isi paket teracak aman!'],
    [115,   120,   'Kata kunci: Handshake dan enkripsi\nmelindungi HTTP Request di jalan.'],

    /* Adegan 5: Web Server & Database (120-150) */
    [120,   124.5, 'Paket tiba di Web Server. Bagaimana\nserver menyiapkan halaman pesanannya?'],
    [124.5, 129.5, 'Analoginya, Chef Agus di dapur server\nsiap mengolah pesanan dari browser.'],
    [129.5, 134.5, 'Untuk file statis seperti gambar,\nChef Agus tinggal mengambil dari rak.'],
    [134.5, 139.5, 'Untuk data dinamis, server mengirim\nquery ke Database untuk mengambil isi.'],
    [139.5, 145,   'Hasilnya diracik menjadi HTML, CSS, JS,\nlalu dikemas sebagai HTTP Response.'],
    [145,   150,   'Kata kunci: Server & Database merakit\nfile statis maupun data dinamis.'],

    /* Adegan 6: Kode Status HTTP (150-180) */
    [150,   155,   'Bagaimana kita tahu permintaan sukses?\nServer selalu mengirim Kode Status HTTP.'],
    [155,   160,   'Kode 2xx berarti berhasil, misalnya\n200 OK saat halaman siap dikirim.'],
    [160,   165,   'Kode 3xx seperti 301 Redirect artinya\nhalaman pindah ke alamat baru.'],
    [165,   170.5, 'Kode 4xx salah di klien, seperti 404\nNot Found karena salah ketik /halman.'],
    [170.5, 175.5, 'Kode 5xx berarti error di sisi server,\nmisalnya 500 Internal Server Error.'],
    [175.5, 180,   'Kata kunci: 2xx oke, 3xx pindah,\n4xx salah klien, 5xx salah server.'],

    /* Adegan 7: HTML & CSS (180-210) */
    [180,   185,   'Browser sudah menerima berkas kodenya.\nBagaimana kode berubah jadi tampilan?'],
    [185,   190,   'Analoginya seperti membangun rumah:\nkerangka dulu, baru dicat rapi.'],
    [190,   195,   'HTML membentuk struktur halaman,\nmisalnya tag <h1>Selamat Datang!</h1>.'],
    [195,   200,   'Lalu CSS bertindak seperti rol cat,\nmemberi warna dan tata letak.'],
    [200,   205,   'Aturan background: #1F6F6B; langsung\nmewarnai tampilan di panel preview.'],
    [205,   210,   'Kata kunci: HTML adalah kerangka,\nCSS adalah gaya dan tampilannya.'],

    /* Adegan 8: JavaScript (210-240) */
    [210,   215,   'Tampilan sudah cantik, tapi masih diam.\nBagaimana cara membuatnya interaktif?'],
    [215,   220,   'Di sinilah JavaScript berperan sebagai\notak perilaku di dalam halaman web.'],
    [220,   225,   'Saat kursor menyentuh menu Produk,\ndropdown terbuka secara otomatis.'],
    [225,   230,   'Saat tombol diklik, DOM langsung\nberubah tanpa perlu memuat ulang.'],
    [230,   235,   'JavaScript juga bisa melakukan fetch\ndata ringan di latar belakang.'],
    [235,   240,   'Kata kunci: JavaScript memicu aksi\ndan memanipulasi DOM secara dinamis.'],

    /* Adegan 9: Proses Rendering (240-270) */
    [240,   245,   'Bagaimana browser menggambar semua kode\nitu menjadi piksel di layar monitor?'],
    [245,   250,   'Pertama, HTML diurai menjadi DOM dan\nCSS diurai menjadi CSSOM.'],
    [250,   255,   'Keduanya digabung jadi Render Tree,\nlalu Layout menghitung posisi kotak.'],
    [255,   260,   'Tahap Paint mengisi warna dan bayangan\nke tiap elemen sesuai gaya.'],
    [260,   265,   'Lalu rasterisasi mengubahnya jadi\ngrid piksel dan GPU melakukan compositing.'],
    [265,   270,   'Kata kunci: DOM + CSSOM -> Layout ->\nPaint -> Raster -> Composite.'],

    /* Adegan 10: Outro (270-300) */
    [270,   275,   'Mari kita sambungkan seluruh perjalanan\nsatu permintaan website dari awal.'],
    [275,   280,   'URL diterjemahkan DNS, dikirim aman\nlewat HTTPS, lalu diracik Web Server.'],
    [280,   285,   'Browser merakit HTML, CSS, dan JS\nhingga tampil utuh kurang dari 1 detik!'],
    [285,   290,   'Tiga hal inti: domain butuh IP, HTTPS\nmenjaga data, dan browser merender kode.'],
    [290,   295,   'Penasaran bagaimana website jadi makin\ncepat? Nantikan topik CDN dan Caching!'],
    [295,   300,   'Terima kasih sudah menonton!\nDisusun oleh Tafazzul, Bayu, dan Satria.']
  ];

  A.subtitles = raw.map(function (r) {
    return { start: r[0], end: r[1], text: r[2] };
  });

  A.sceneAt = function (t) {
    for (var i = 0; i < A.sceneInfo.length; i++) {
      if (t < A.sceneInfo[i].end) return i;
    }
    return A.sceneInfo.length - 1;
  };
})();
