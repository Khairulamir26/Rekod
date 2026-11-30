/* e-Dawam — markah Ujian Hafazan (Borang Ujian Hafazan I'adah Hifz Al-Quran).

   Borang rasmi pelajar Ijazah: 14 minggu, dua soalan setiap minggu, setiap
   soalan 2.5 markah, jadi 5 markah seminggu dan 70 markah sepanjang semester.
   Sukatan I'adah tidak berubah — hanya cara memberi markah yang berbeza
   daripada Diploma, yang dinilai mengikut muka surat dihantar.

   Lajur MAQRA dalam borang kertas sengaja tidak diambil: guru mengisinya
   dengan membulatkan nombor, dan nombor itu tidak digunakan dalam pengiraan
   markah.

   Disimpan di bawah kunci 'ujian':
     { muridId: { "1": { tarikh, juzuk, s1:{surah,ayat,markah}, s2:{...} } } } */

window.CT = window.CT || {};

(function () {
  'use strict';

  var u = CT.util;

  var MINGGU_MAKS = 14;
  var MARKAH_SOALAN = 2.5;                       // satu soalan
  var MARKAH_MINGGU = MARKAH_SOALAN * 2;         // 5 markah seminggu
  var MARKAH_PENUH = MARKAH_MINGGU * MINGGU_MAKS;  // 70 markah semester

  var SOALAN = ['s1', 's2'];

  function semua() { return CT.store.baca('ujian', {}) || {}; }

  function untukMurid(muridId) {
    return semua()[muridId] || {};
  }

  function minggu(muridId, n) {
    return untukMurid(muridId)[String(n)] || null;
  }

  /* ---------- Membersih dan menyimpan ---------- */

  function nomborMarkah(nilai) {
    if (nilai === '' || nilai === null || nilai === undefined) { return null; }
    var n = parseFloat(nilai);
    if (isNaN(n)) { return null; }
    if (n < 0) { n = 0; }
    if (n > MARKAH_SOALAN) { n = MARKAH_SOALAN; }
    return Math.round(n * 100) / 100;
  }

  function bersihSoalan(s) {
    if (!s) { return null; }
    var surah = parseInt(s.surah, 10);
    var ayat = String(s.ayat === null || s.ayat === undefined ? '' : s.ayat).trim();
    var markah = nomborMarkah(s.markah);
    if (!surah && !ayat && markah === null) { return null; }
    var keluar = {};
    if (surah >= 1 && surah <= 114) { keluar.surah = surah; }
    if (ayat) { keluar.ayat = ayat; }
    if (markah !== null) { keluar.markah = markah; }
    return Object.keys(keluar).length ? keluar : null;
  }

  /* Satu minggu yang kosong sepenuhnya dibuang, bukan disimpan sebagai objek
     kosong — supaya "berapa minggu sudah diisi" sentiasa benar. */
  function simpanMinggu(muridId, n, data) {
    n = parseInt(n, 10);
    if (!muridId || !(n >= 1 && n <= MINGGU_MAKS)) {
      return { berjaya: false, sebab: 'Minggu tidak sah.' };
    }

    var bersih = {};
    if (data && u.sahKunci(data.tarikh)) { bersih.tarikh = data.tarikh; }
    var juzuk = parseInt(data && data.juzuk, 10);
    if (juzuk >= 1 && juzuk <= 30) { bersih.juzuk = juzuk; }

    var adaSoalan = false;
    SOALAN.forEach(function (k) {
      var s = bersihSoalan(data && data[k]);
      if (s) { bersih[k] = s; adaSoalan = true; }
    });

    var kedai = semua();
    var rekod = Object.assign({}, kedai[muridId]);

    if (!adaSoalan && !bersih.tarikh && bersih.juzuk === undefined) {
      delete rekod[String(n)];
    } else {
      bersih.dikemaskini = new Date().toISOString();
      rekod[String(n)] = bersih;
    }

    if (Object.keys(rekod).length) { kedai[muridId] = rekod; }
    else { delete kedai[muridId]; }

    CT.store.tulis('ujian', kedai);
    CT.store.lapor('ujian', muridId);
    return { berjaya: true };
  }

  function padamMinggu(muridId, n) {
    return simpanMinggu(muridId, n, null);
  }

  /* ---------- Pengiraan ---------- */

  /* Markah seminggu: jumlah dua soalan, atau null jika kedua-duanya belum
     diberi markah. Satu soalan sahaja yang bermarkah tetap dikira — guru
     kadangkala menilai satu soalan dahulu. */
  function markahMinggu(rekod) {
    if (!rekod) { return null; }
    var jumlah = null;
    SOALAN.forEach(function (k) {
      var m = rekod[k] && rekod[k].markah;
      if (m === null || m === undefined) { return; }
      jumlah = (jumlah === null ? 0 : jumlah) + m;
    });
    return jumlah === null ? null : Math.round(jumlah * 100) / 100;
  }

  function jumlahMurid(muridId) {
    var rekod = untukMurid(muridId);
    var jumlah = 0;
    var bermarkah = 0;
    var diisi = 0;

    for (var n = 1; n <= MINGGU_MAKS; n++) {
      var m = rekod[String(n)];
      if (!m) { continue; }
      diisi++;
      var markah = markahMinggu(m);
      if (markah !== null) { bermarkah++; jumlah += markah; }
    }

    return {
      jumlah: Math.round(jumlah * 100) / 100,
      maks: MARKAH_PENUH,
      mingguDiisi: diisi,
      mingguBermarkah: bermarkah,
      /* Peratus dikira atas markah penuh semester, bukan atas minggu yang
         sudah diuji — supaya ia tidak melonjak ke 100% selepas satu minggu. */
      peratus: Math.round((jumlah / MARKAH_PENUH) * 100)
    };
  }

  /* Semua pelajar Ijazah berserta jumlah markah, disusun mengikut nama. */
  function senaraiIjazah() {
    return CT.store.senaraiMurid()
      .filter(function (m) { return CT.jadual.programMurid(m) === 'ijazah'; })
      .map(function (m) {
        var k = jumlahMurid(m.id);
        k.murid = m;
        return k;
      })
      .sort(function (a, b) {
        return String(a.murid.nama || '').localeCompare(String(b.murid.nama || ''), 'ms');
      });
  }

  /* ---------- Cadangan ---------- */

  /* Tarikh cadangan bagi minggu ke-n: hari yang sama dalam minggu semester
     itu. Guru boleh menukarnya; ini hanya mengelakkan menatal kalendar jauh
     ke belakang setiap kali. */
  function tarikhCadangan(n) {
    var mula = CT.sukatan.tarikhMula();
    if (!u.sahKunci(mula)) { return u.hariIni(); }
    return u.tambahHari(mula, (Math.max(1, Math.min(MINGGU_MAKS, n)) - 1) * 7);
  }

  /* Julat juz sukatan I'adah murid, untuk menandakan juz yang berkaitan
     dalam pemilih juzuk. */
  function julatJuz(murid) {
    return CT.sukatan.julatJuz('ijazah', murid && murid.hifz) || null;
  }

  function kosongkan() {
    CT.store.buang('ujian');
    CT.store.lapor('ujian');
  }

  CT.ujian = {
    MINGGU_MAKS: MINGGU_MAKS,
    MARKAH_SOALAN: MARKAH_SOALAN,
    MARKAH_MINGGU: MARKAH_MINGGU,
    MARKAH_PENUH: MARKAH_PENUH,
    SOALAN: SOALAN,

    semua: semua,
    untukMurid: untukMurid,
    minggu: minggu,
    simpanMinggu: simpanMinggu,
    padamMinggu: padamMinggu,

    markahMinggu: markahMinggu,
    jumlahMurid: jumlahMurid,
    senaraiIjazah: senaraiIjazah,

    tarikhCadangan: tarikhCadangan,
    julatJuz: julatJuz,
    kosongkan: kosongkan
  };
})();
