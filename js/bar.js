/* e-Dawam — amaran bar ketidakhadiran dan surat rasminya.

   Peraturan program: pelajar yang tidak hadir TANPA MAKLUMAN melebihi had
   layak dikenakan tindakan penghalangan (bar) — Diploma 4 kali, Ijazah 3 kali.

   Hanya ketidakhadiran yang guru tanda "Tidak dimaklum" dikira. Ketidakhadiran
   yang sebabnya belum ditanda langsung TIDAK dikira, kerana medan yang belum
   diisi bukan bukti bahawa murid tidak memaklumkan. Bilangan yang belum
   ditanda itu ditunjukkan berasingan supaya guru tahu ada baki untuk disemak
   sebelum surat dikeluarkan. */

window.CT = window.CT || {};

(function () {
  'use strict';

  var u = CT.util;

  var HAD = { diploma: 4, ijazah: 3 };

  function had(murid) {
    return HAD[CT.jadual.programMurid(murid)] || HAD.diploma;
  }

  /* Keadaan seorang murid: berapa kali tidak hadir tanpa makluman, tarikhnya,
     had programnya, dan sama ada dia sudah melepasi had itu. */
  function keadaan(murid, senaraiTarikh) {
    var r = CT.ringkasan.untukMurid(murid, senaraiTarikh);
    var hadMurid = had(murid);
    return {
      murid: murid,
      bil: r.tidakDimaklum,
      tarikh: r.tarikhTidakDimaklum.slice(),
      dimaklum: r.dimaklum,
      belumDitanda: r.tidak - r.dimaklum - r.tidakDimaklum,
      had: hadMurid,
      layak: r.tidakDimaklum >= hadMurid,
      baki: Math.max(0, hadMurid - r.tidakDimaklum)
    };
  }

  function senaraiLayak() {
    var tarikh = CT.ringkasan.tarikhDiambil();
    return CT.store.senaraiMurid()
      .map(function (m) { return keadaan(m, tarikh); })
      .filter(function (k) { return k.layak; })
      .sort(function (a, b) {
        if (b.bil !== a.bil) { return b.bil - a.bil; }
        return String(a.murid.nama || '').localeCompare(String(b.murid.nama || ''), 'ms');
      });
  }

  /* ---------- Surat ---------- */

  function namaProgram(murid) {
    return CT.sukatan.program(CT.jadual.programMurid(murid)).nama;
  }

  function tahap(murid) {
    return CT.sukatan.namaTahap(CT.jadual.programMurid(murid), murid.hifz || '-');
  }

  function namaFail(murid) {
    var nama = String(murid.nama || 'pelajar').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return 'surat-amaran-' + (murid.matrik ? murid.matrik + '-' : '') + nama + '-' +
      u.hariIni() + '.pdf';
  }

  /* Satu format untuk semua pelajar. Hanya nama, matrik, tahap dan senarai
     tarikh berubah — itulah sebabnya surat ini boleh dijana, bukan ditaip. */
  function blokSurat(murid, k) {
    var mula = CT.sukatan.tarikhMula();
    var akhir = CT.sukatan.tarikhAkhir();
    var blok = [];

    blok.push({ teks: 'UNIVERSITI ISLAM SELANGOR', saiz: 14, tebal: true, tengah: true });
    blok.push({ teks: 'PROGRAM TAHFIZ AL-QURAN', saiz: 10.5, tengah: true });
    blok.push({ ruang: 6 });
    blok.push({ garis: true });
    blok.push({ ruang: 10 });

    blok.push({ teks: 'Tarikh: ' + u.tarikhRingkas(u.hariIni()), saiz: 10.5 });
    blok.push({ ruang: 16 });

    blok.push({
      teks: 'NOTIS AMARAN KETIDAKHADIRAN KELAS TANPA MAKLUMAN',
      saiz: 12, tebal: true, tengah: true
    });
    blok.push({ ruang: 18 });

    [
      ['Nama pelajar', murid.nama || '-'],
      ['No. matrik', murid.matrik || '-'],
      ['Program', namaProgram(murid)],
      ['Tahap', tahap(murid)],
      ['Halaqah', murid.halaqah || '-']
    ].forEach(function (baris) {
      blok.push({ label: baris[0], nilai: baris[1], saiz: 11 });
    });

    blok.push({ ruang: 16 });
    blok.push({ teks: 'Dengan hormatnya perkara di atas dirujuk.', saiz: 11 });
    blok.push({ ruang: 12 });

    blok.push({
      saiz: 11,
      teks: '2.  Adalah dimaklumkan bahawa pelajar di atas telah tidak hadir ke kelas ' +
        'tahfiz sebanyak ' + k.bil + ' kali tanpa sebarang makluman sepanjang semester ' +
        u.tarikhRingkas(mula) + ' hingga ' + u.tarikhRingkas(akhir) +
        ', iaitu pada tarikh berikut:'
    });
    blok.push({ ruang: 10 });

    k.tarikh.forEach(function (t, i) {
      blok.push({ teks: (i + 1) + '. ' + u.tarikhPenuh(t), saiz: 11, kiri: 28 });
    });

    blok.push({ ruang: 14 });
    blok.push({
      saiz: 11,
      teks: '3.  Mengikut peraturan program, pelajar ' + namaProgram(murid) +
        ' yang tidak hadir tanpa makluman sebanyak ' + k.had + ' kali atau lebih ' +
        'layak dikenakan tindakan penghalangan (bar) daripada meneruskan kelas ' +
        'dan penilaian bagi semester ini.'
    });
    blok.push({ ruang: 12 });
    blok.push({
      saiz: 11,
      teks: '4.  Pelajar dikehendaki tampil memberikan penjelasan kepada guru ' +
        'halaqah dalam tempoh tujuh (7) hari dari tarikh notis ini.'
    });

    blok.push({ ruang: 18 });
    blok.push({ teks: 'Sekian, terima kasih.', saiz: 11 });
    blok.push({ ruang: 48 });

    blok.push({ teks: '.............................................', saiz: 11 });
    blok.push({ teks: 'Guru Halaqah', saiz: 11 });
    blok.push({ teks: 'Program Tahfiz Al-Quran', saiz: 10.5 });
    blok.push({ teks: 'Universiti Islam Selangor', saiz: 10.5 });

    blok.push({ ruang: 24 });
    blok.push({
      saiz: 8.5,
      teks: 'Dijana oleh e-Dawam pada ' + u.tarikhRingkas(u.hariIni()) + ', ' +
        u.masaSekarang() + '. Rekod kehadiran disimpan dalam aplikasi e-Dawam.'
    });

    return blok;
  }

  function muatTurun(murid, k) {
    var keadaanMurid = k || keadaan(murid);
    CT.pdf.muatTurun(namaFail(murid), blokSurat(murid, keadaanMurid));
    return keadaanMurid;
  }

  CT.bar = {
    HAD: HAD,
    had: had,
    keadaan: keadaan,
    senaraiLayak: senaraiLayak,
    blokSurat: blokSurat,
    namaFail: namaFail,
    muatTurun: muatTurun
  };
})();
