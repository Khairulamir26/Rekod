/* Borang Ujian Hafazan — satu pelajar Ijazah, 14 minggu.

   Mengikut borang kertas "Borang Ujian Hafazan I'adah Hifz Al-Quran": dua
   soalan setiap minggu, 2.5 markah setiap soalan, 5 markah seminggu, 70
   markah sepanjang semester.

   Satu minggu sahaja terbuka pada satu masa. Empat belas minggu dibuka
   serentak bermakna lebih seratus medan pada satu skrin telefon, dan guru
   hanya mengisi satu minggu setiap kali dia menguji. */

window.CT = window.CT || {};

CT.views = CT.views || {};

CT.borangUjian = (function () {
  'use strict';

  var u = CT.util;
  var mingguDibuka = null;
  var muridSemasa = null;

  function el(tag, kelas, teks) {
    var x = document.createElement(tag);
    if (kelas) { x.className = kelas; }
    if (teks !== undefined) { x.textContent = teks; }
    return x;
  }

  function nombor(n) {
    if (n === null || n === undefined) { return '-'; }
    return (Math.round(n * 100) / 100).toString();
  }

  /* ---------- Pemilih juzuk ---------- */

  /* Semua 30 juz disenaraikan, tetapi juz dalam sukatan I'adah murid ditanda
     supaya guru nampak mana yang sepatutnya diuji minggu ini. */
  function pilihanJuzuk(terpilih, julat) {
    var html = '<option value="">Pilih juzuk</option>';
    for (var n = 1; n <= 30; n++) {
      var dalam = julat && n >= julat.mula && n <= julat.habis;
      html += '<option value="' + n + '"' + (+terpilih === n ? ' selected' : '') + '>' +
        'Juz ' + n + (dalam ? ' · sukatan' : '') + '</option>';
    }
    return html;
  }

  /* ---------- Semakan nombor ayat ----------
     Hanya nombor tulen atau julat nombor disemak. Guru yang menulis
     "akhir surah" atau "muka 3" tidak dihalang — hanya salah taip angka
     yang ditangkap, contohnya ayat 300 dalam surah 7 ayat. */
  function ayatLuarJulat(surah, teks) {
    var bersih = String(teks || '').trim();
    if (!bersih || !surah) { return null; }
    if (!/^\d+\s*(?:-\s*\d+)?$/.test(bersih)) { return null; }
    var s = CT.surah.ambil(surah);
    if (!s) { return null; }
    var nombor2 = bersih.split('-').map(function (x) { return parseInt(x, 10); });
    for (var i = 0; i < nombor2.length; i++) {
      if (nombor2[i] < 1 || nombor2[i] > s.ayat) {
        return s.nama + ' hanya ada ' + s.ayat + ' ayat.';
      }
    }
    return null;
  }

  /* ---------- Satu minggu ---------- */

  function tajukMinggu(n, rekod) {
    var markah = CT.ujian.markahMinggu(rekod);
    var kiri = 'M' + u.pad(n);
    var kanan;
    if (markah !== null) {
      kanan = '<span class="uj-markah">' + nombor(markah) + ' / ' +
        CT.ujian.MARKAH_MINGGU + '</span>';
    } else if (rekod) {
      kanan = '<span class="lencana lencana-emas">Belum bermarkah</span>';
    } else {
      kanan = '<span class="lencana lencana-kelabu">Belum diisi</span>';
    }
    var tengah = rekod && rekod.tarikh
      ? u.tarikhRingkas(rekod.tarikh) + (rekod.juzuk ? ' · Juz ' + rekod.juzuk : '')
      : 'Tiada tarikh';
    return '<span class="uj-nombor">' + kiri + '</span>' +
      '<span class="uj-perinci kecil">' + u.selamat(tengah) + '</span>' + kanan;
  }

  function borangMinggu(murid, n, rekod) {
    var julat = CT.ujian.julatJuz(murid);
    var r = rekod || {};
    var s1 = r.s1 || {};
    var s2 = r.s2 || {};
    var tarikh = r.tarikh || CT.ujian.tarikhCadangan(n);

    var kotak = el('div', 'uj-borang');
    kotak.innerHTML =
      '<div class="medan-dua julat-medan">' +
      '<div class="medan"><label for="uj-tarikh">Tarikh</label>' +
      '<input type="date" id="uj-tarikh" value="' + u.selamat(tarikh) + '"></div>' +
      '<div class="medan"><label for="uj-juzuk">Juzuk</label>' +
      '<select id="uj-juzuk">' + pilihanJuzuk(r.juzuk, julat) + '</select></div>' +
      '</div>' +

      soalanHtml(1, s1) +
      soalanHtml(2, s2) +

      '<p class="uj-jumlah">Markah minggu ini: <b data-jumlah>-</b> / ' +
      CT.ujian.MARKAH_MINGGU + '</p>' +

      '<div class="baris-lipat jarak-atas">' +
      '<button class="butang tumbuh" type="button" data-simpan>Simpan minggu ini</button>' +
      (rekod ? '<button class="butang butang-luar tumbuh" type="button" data-kosong>' +
        'Kosongkan</button>' : '') +
      '</div>';

    CT.ui.hiasTarikh(kotak.querySelector('#uj-tarikh'));

    function segarJumlah() {
      var a = parseFloat(kotak.querySelector('#uj-markah-1').value);
      var b = parseFloat(kotak.querySelector('#uj-markah-2').value);
      var jumlah = null;
      if (!isNaN(a)) { jumlah = a; }
      if (!isNaN(b)) { jumlah = (jumlah || 0) + b; }
      kotak.querySelector('[data-jumlah]').textContent =
        jumlah === null ? '-' : nombor(jumlah);
    }
    kotak.querySelectorAll('[data-markah]').forEach(function (x) {
      x.addEventListener('input', segarJumlah);
    });
    segarJumlah();

    /* Bilangan ayat surah yang dipilih ditunjukkan di bawah medan ayat,
       supaya guru tahu sempadannya sebelum menaip. */
    [1, 2].forEach(function (i) {
      var pilih = kotak.querySelector('#uj-surah-' + i);
      var nota = kotak.querySelector('[data-nota-surah="' + i + '"]');
      function segar() {
        var s = CT.surah.ambil(pilih.value);
        nota.textContent = s ? s.nama + ' — ' + s.ayat + ' ayat' : '';
      }
      pilih.addEventListener('change', segar);
      segar();
    });

    kotak.querySelector('[data-simpan]').addEventListener('click', function () {
      var data = {
        tarikh: kotak.querySelector('#uj-tarikh').value,
        juzuk: kotak.querySelector('#uj-juzuk').value,
        s1: bacaSoalan(kotak, 1),
        s2: bacaSoalan(kotak, 2)
      };

      var ralat = ayatLuarJulat(data.s1.surah, data.s1.ayat) ||
        ayatLuarJulat(data.s2.surah, data.s2.ayat);
      if (ralat) { CT.ui.toast(ralat); return; }

      var hasil = CT.ujian.simpanMinggu(murid.id, n, data);
      if (!hasil.berjaya) { CT.ui.toast(hasil.sebab); return; }
      CT.ui.toast('Minggu M' + u.pad(n) + ' disimpan.');
      mingguDibuka = null;
      segar();
    });

    var butangKosong = kotak.querySelector('[data-kosong]');
    if (butangKosong) {
      butangKosong.addEventListener('click', function () {
        CT.ujian.padamMinggu(murid.id, n);
        CT.ui.toast('Minggu M' + u.pad(n) + ' dikosongkan.');
        mingguDibuka = null;
        segar();
      });
    }

    return kotak;
  }

  function soalanHtml(i, s) {
    return '<div class="uj-soalan">' +
      '<p class="uj-soalan-tajuk">Soalan ' + i + ' <span class="kecil">(' +
      CT.ujian.MARKAH_SOALAN + ' markah)</span></p>' +
      '<div class="medan"><label for="uj-surah-' + i + '">Surah</label>' +
      '<select id="uj-surah-' + i + '">' + CT.surah.pilihan(s.surah) + '</select>' +
      '<p class="kecil" data-nota-surah="' + i + '" style="margin-top:5px"></p></div>' +
      '<div class="medan-dua julat-medan">' +
      '<div class="medan"><label for="uj-ayat-' + i + '">Ayat</label>' +
      '<input type="text" id="uj-ayat-' + i + '" inputmode="numeric" autocomplete="off" ' +
      'value="' + u.selamat(s.ayat || '') + '" placeholder="15 atau 15-22"></div>' +
      '<div class="medan"><label for="uj-markah-' + i + '">Markah</label>' +
      '<input type="number" id="uj-markah-' + i + '" data-markah inputmode="decimal" ' +
      'min="0" max="' + CT.ujian.MARKAH_SOALAN + '" step="0.25" ' +
      'value="' + (s.markah === undefined ? '' : s.markah) + '" placeholder="0 - ' +
      CT.ujian.MARKAH_SOALAN + '"></div>' +
      '</div></div>';
  }

  function bacaSoalan(kotak, i) {
    return {
      surah: kotak.querySelector('#uj-surah-' + i).value,
      ayat: kotak.querySelector('#uj-ayat-' + i).value,
      markah: kotak.querySelector('#uj-markah-' + i).value
    };
  }

  /* ---------- Kandungan penuh ---------- */

  function bina(murid) {
    var kotak = el('div');
    var k = CT.ujian.jumlahMurid(murid.id);
    var julat = CT.ujian.julatJuz(murid);

    var kepala = el('div', 'kad');
    kepala.innerHTML =
      '<p class="murid-nama">' + u.selamat(murid.nama) + '</p>' +
      '<p class="kecil" style="margin-top:2px">' +
      u.selamat(murid.matrik || 'Tiada nombor pelajar') + '</p>' +
      '<div class="rekod-medan">' +
      '<div><b>I\'adah diambil</b>' + u.selamat(murid.hifz || '-') + '</div>' +
      '<div><b>Sukatan</b>' + (julat ? 'Juz ' + julat.mula + ' &ndash; ' + julat.habis : '-') + '</div>' +
      '<div><b>Minggu diuji</b>' + k.mingguBermarkah + ' / ' + CT.ujian.MINGGU_MAKS + '</div>' +
      '<div><b>Jumlah markah</b>' + nombor(k.jumlah) + ' / ' + k.maks + '</div>' +
      '</div>';
    kotak.appendChild(kepala);

    var senarai = el('div', 'uj-senarai');
    for (var n = 1; n <= CT.ujian.MINGGU_MAKS; n++) {
      senarai.appendChild(barisMinggu(murid, n));
    }
    kotak.appendChild(senarai);

    return kotak;
  }

  function barisMinggu(murid, n) {
    var rekod = CT.ujian.minggu(murid.id, n);
    var bekas = el('div', 'uj-minggu' + (mingguDibuka === n ? ' uj-buka' : ''));

    var kepala = document.createElement('button');
    kepala.type = 'button';
    kepala.className = 'uj-kepala';
    kepala.innerHTML = tajukMinggu(n, rekod);
    kepala.addEventListener('click', function () {
      mingguDibuka = (mingguDibuka === n) ? null : n;
      segar();
    });
    bekas.appendChild(kepala);

    if (mingguDibuka === n) { bekas.appendChild(borangMinggu(murid, n, rekod)); }
    return bekas;
  }

  function segar() {
    var bekas = document.getElementById('lapisan-kandungan');
    if (!bekas || !muridSemasa) { return; }
    var tatal = bekas.scrollTop;
    bekas.innerHTML = '';
    bekas.appendChild(bina(muridSemasa));
    bekas.scrollTop = tatal;
  }

  function buka(muridId) {
    var murid = CT.store.ambilMurid(muridId);
    if (!murid) { return; }
    muridSemasa = murid;
    mingguDibuka = null;
    CT.ui.bukaLapisan('Ujian Hafazan', bina(murid), function () {
      muridSemasa = null;
      CT.app.segarSemula();
    });
  }

  return { buka: buka };
})();
