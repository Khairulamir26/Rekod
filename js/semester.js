/* e-Dawam — memulakan semester baharu.

   Pada awal setiap semester guru mahu papan bersih: kehadiran, rekod bacaan
   dan markah ujian semester lepas dibuang, tetapi senarai murid kekal. Ini
   satu-satunya tempat dalam aplikasi yang membuang data secara berkelompok,
   jadi ia dibina dengan tiga perlindungan:

     1. Sandaran penuh mesti dibuat atau diakui dahulu.
     2. Titik undur disimpan sebelum apa-apa dibuang, jadi reset boleh
        dibatalkan sepenuhnya daripada skrin Tentang & Sandaran.
     3. Guru memilih sendiri apa yang dibuang; tiada apa yang dibuang secara
        senyap, dan senarai murid tidak pernah disentuh di sini. */

window.CT = window.CT || {};

(function () {
  'use strict';

  var u = CT.util;

  /* Semester semasa: 14 minggu, 10 November 2026 hingga 12 Februari 2027. */
  var LALAI_MULA = '2026-11-10';
  var LALAI_AKHIR = '2027-02-12';

  /* Setiap pilihan membuang satu perkara yang difahami guru, bukan satu kunci
     simpanan. "Kehadiran" membuang kedua-dua tanda hadir dan sebab tidak
     hadir, kerana sebab tanpa tandanya tidak bermakna. */
  var PILIHAN = [
    { kunci: 'kehadiran', label: 'Kehadiran dan sebab tidak hadir', lalai: true },
    { kunci: 'rekod', label: 'Rekod bacaan harian', lalai: true },
    { kunci: 'ujian', label: 'Markah Ujian Hafazan', lalai: true },
    { kunci: 'notaHarian', label: 'Nota harian daripada tab Rekod', lalai: true },
    { kunci: 'notaLain', label: 'Nota lain dalam tab Nota', lalai: false },
    { kunci: 'acara', label: 'Acara kalendar', lalai: false }
  ];

  function bilPeta(peta) {
    if (!peta || typeof peta !== 'object') { return 0; }
    return Object.keys(peta).filter(function (k) {
      var isi = peta[k];
      if (Array.isArray(isi)) { return isi.length > 0; }
      return isi && Object.keys(isi).length > 0;
    }).length;
  }

  function notaHarian() {
    return (CT.store.baca('nota', []) || []).filter(function (n) {
      return n && n.sumber === 'rekod';
    });
  }

  function notaLain() {
    return (CT.store.baca('nota', []) || []).filter(function (n) {
      return !n || n.sumber !== 'rekod';
    });
  }

  function bilUjian() {
    var peta = CT.store.baca('ujian', {}) || {};
    return Object.keys(peta).reduce(function (jumlah, id) {
      var isi = peta[id];
      return jumlah + (isi && typeof isi === 'object' ? Object.keys(isi).length : 0);
    }, 0);
  }

  /* Berapa banyak yang akan dibuang oleh setiap pilihan, supaya guru nampak
     berat tindakan itu sebelum menekannya. */
  function kiraan() {
    return {
      kehadiran: bilPeta(CT.store.baca('kehadiran', {})),
      rekod: bilPeta(CT.store.baca('rekod', {})),
      ujian: bilUjian(),
      notaHarian: notaHarian().length,
      notaLain: notaLain().length,
      acara: bilPeta(CT.store.baca('acara', {})),
      murid: (CT.store.baca('murid', []) || []).length
    };
  }

  function unit(kunci, bilangan) {
    var nama = {
      kehadiran: 'hari',
      rekod: 'hari',
      ujian: 'minggu',
      notaHarian: 'nota',
      notaLain: 'nota',
      acara: 'hari'
    }[kunci] || '';
    return bilangan + (nama ? ' ' + nama : '');
  }

  /* ---------- Reset ---------- */

  function mula(pilihan) {
    pilihan = pilihan || {};
    var buang = pilihan.buang || {};
    var mulaBaharu = u.sahKunci(pilihan.mula) ? pilihan.mula : LALAI_MULA;
    var akhirBaharu = u.sahKunci(pilihan.akhir) ? pilihan.akhir : LALAI_AKHIR;

    if (mulaBaharu > akhirBaharu) {
      return { berjaya: false, sebab: 'Hari pertama tidak boleh selepas hari terakhir.' };
    }

    /* Titik undur disimpan SEBELUM apa-apa disentuh. Jika simpanan penuh dan
       titik undur gagal ditulis, reset dihentikan — lebih baik guru tahu
       sekarang daripada kehilangan jalan pulang. */
    if (!CT.sandaran.titikUndurBaharu()) {
      return {
        berjaya: false,
        sebab: 'Titik undur tidak dapat disimpan, jadi reset dibatalkan. ' +
          'Muat turun fail sandaran dahulu, kemudian cuba lagi.'
      };
    }

    var sebelum = kiraan();
    var dibuang = {};

    if (buang.kehadiran) {
      CT.store.buang('kehadiran');
      CT.store.buang('hadirButiran');
      dibuang.kehadiran = sebelum.kehadiran;
    }
    if (buang.rekod) {
      CT.store.buang('rekod');
      dibuang.rekod = sebelum.rekod;
    }
    if (buang.ujian) {
      CT.store.buang('ujian');
      dibuang.ujian = sebelum.ujian;
    }
    if (buang.acara) {
      CT.store.buang('acara');
      dibuang.acara = sebelum.acara;
    }

    /* Nota ditapis, bukan dibuang sekali gus: guru boleh memilih membuang
       nota harian sahaja dan mengekalkan nota lain, atau sebaliknya. */
    if (buang.notaHarian || buang.notaLain) {
      var simpan = [];
      if (!buang.notaLain) { simpan = simpan.concat(notaLain()); }
      if (!buang.notaHarian) { simpan = simpan.concat(notaHarian()); }
      CT.store.tulis('nota', simpan);
      if (buang.notaHarian) { dibuang.notaHarian = sebelum.notaHarian; }
      if (buang.notaLain) { dibuang.notaLain = sebelum.notaLain; }
    }

    /* Tarikh semester ditetapkan, dan peringatan eksport mingguan dimulakan
       semula supaya ia tidak mengira minggu semester lepas. */
    CT.store.simpanTetapan({
      tarikhMulaSemester: mulaBaharu,
      tarikhAkhirSemester: akhirBaharu,
      eksportTerakhir: '',
      eksportTerakhirJulat: '',
      eksportTerakhirBil: 0,
      eksportPeringatanTutup: '',
      semesterDimulakan: new Date().toISOString()
    });

    ['murid', 'kehadiran', 'rekod', 'ujian', 'nota', 'acara', 'tetapan']
      .forEach(function (p) { CT.store.lapor(p); });

    return {
      berjaya: true,
      mula: mulaBaharu,
      akhir: akhirBaharu,
      dibuang: dibuang,
      muridKekal: sebelum.murid
    };
  }

  /* Semester lepas sudah tamat dan belum diganti? Digunakan untuk notis
     lembut dalam tab Sukatan, bukan untuk mengubah apa-apa sendiri. */
  function sudahTamat(tarikh) {
    var hariIni = tarikh || u.hariIni();
    return CT.sukatan.tarikhAkhir() < hariIni;
  }

  function panjang(mula, akhir) {
    var hari = CT.sukatan.bezaHari(mula, akhir) + 1;
    return { hari: hari, minggu: Math.ceil(hari / 7) };
  }

  CT.semester = {
    LALAI_MULA: LALAI_MULA,
    LALAI_AKHIR: LALAI_AKHIR,
    PILIHAN: PILIHAN,

    kiraan: kiraan,
    unit: unit,
    mula: mula,
    sudahTamat: sudahTamat,
    panjang: panjang
  };
})();
