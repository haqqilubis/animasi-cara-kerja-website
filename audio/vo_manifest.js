/* Konfigurasi slot Voice Over (vo_01.mp3 .. vo_10.mp3) & BGM opsional.
   Ubah enabled menjadi true setelah file MP3 ditaruh di folder audio/
   agar tidak memicu error file-not-found pada mode file://. */
window.AnimApp = window.AnimApp || {};
window.AnimApp.VO_CONFIG = {
  enabled: false,
  pattern: 'audio/vo_{nn}.mp3',
  bgmFile: ''
};
