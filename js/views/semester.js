/* Lapisan "Mula Semester Baharu".

   Tiga langkah dalam satu skrin: sandaran, tarikh, dan apa yang dibuang.
   Butang reset kekal mati sehingga sandaran diuruskan, kerana ini
   satu-satunya skrin dalam aplikasi yang membuang data berkelompok. */

window.CT = window.CT || {};

CT.semesterBaharu = (function () {
  'use strict';

  var u = CT.util;

  var sandaranSelesai = false;
  var tarikhMula = '';
  var tarikhAkhir = '';
  var buang = {};
  var hasil = null;
  var masaSah = null;

  function el(tag, kelas, teks) {
    var x = document.createElement(tag);
    if (kelas) { x.className = kelas; }
    if (teks !== undefined) { x.textContent = teks; }
    return x;
  }

  function butang(label, kelas, bila) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'butang ' + (kelas || 'butang-luar');
    b.textContent = label;
    b.addEventListener('click', bila);
    return b;
  }

  function kad(tajuk) {
    var kotak = el('div', 'kad');
    if (tajuk) { kotak.appendChild(el('p', 'tebal', tajuk)); }
    return kotak;
  }

  /* ---------- Langkah 1: sandaran ---------- */

  function kadSandaran() {
    var kotak = kad('1. Sandaran dahulu');
    var nota = el('p', 'kecil');
    nota.style.marginTop = '2px';
    nota.textContent = 'Semester lepas akan dibuang daripada peranti ini. ' +
      'Muat turun satu fail sandaran dahulu supaya rekodnya kekal ada.';
    kotak.appendChild(nota);

    var muat = butang('Muat turun fail sandaran', 'butang-penuh', function () {
      CT.sandaran.muatTurun(CT.sandaran.namaFail(), CT.sandaran.teks(), 'application/json');
      CT.sandaran.catat('semester-baharu');
      sandaranSelesai = true;
      CT.ui.toast('Fail sandaran dimuat turun.');
      segar();
    });
    muat.style.marginTop = '12px';
    kotak.appendChild(muat);

    var semak = el('div', 'semak jarak-atas');
    semak.innerHTML = '<input type="checkbox" id="sb-ada-sandaran"' +
      (sandaranSelesai ? ' checked' : '') + '>' +
      '<label for="sb-ada-sandaran">Saya sudah ada sandaran semester lepas</label>';
    semak.querySelector('input').addEventListener('change', function () {
      sandaranSelesai = this.checked;
      segar();
    });
    kotak.appendChild(semak);

    return kotak;
  }

  /* ---------- Langkah 2: tarikh ---------- */

  function kadTarikh() {
    var kotak = kad('2. Tarikh semester baharu');
    var p = CT.semester.panjang(tarikhMula, tarikhAkhir);

    var medan = el('div', 'medan-dua julat-medan jarak-atas');
    medan.innerHTML =
      '<div class="medan" style="margin-bottom:0">' +
      '<label for="sb-mula">Hari pertama</label>' +
      '<input type="date" id="sb-mula" value="' + u.selamat(tarikhMula) + '"></div>' +
      '<div class="medan" style="margin-bottom:0">' +
      '<label for="sb-akhir">Hari terakhir</label>' +
      '<input type="date" id="sb-akhir" value="' + u.selamat(tarikhAkhir) + '"></div>';
    medan.querySelector('#sb-mula').addEventListener('change', function () {
      if (u.sahKunci(this.value)) { tarikhMula = this.value; segar(); }
    });
    medan.querySelector('#sb-akhir').addEventListener('change', function () {
      if (u.sahKunci(this.value)) { tarikhAkhir = this.value; segar(); }
    });
    kotak.appendChild(medan);

    var ringkas = el('p', 'kecil jarak-atas');
    if (tarikhMula > tarikhAkhir) {
      ringkas.innerHTML = '<b style="color:var(--merah)">Hari pertama selepas hari ' +
        'terakhir.</b> Betulkan tarikh dahulu.';
    } else {
      ringkas.innerHTML = u.selamat(u.tarikhPenuh(tarikhMula)) + '<br>hingga ' +
        u.selamat(u.tarikhPenuh(tarikhAkhir)) + '<br><b>' + p.minggu + ' minggu</b> &middot; ' +
        p.hari + ' hari';
    }
    kotak.appendChild(ringkas);
    return kotak;
  }

  /* ---------- Langkah 3: apa yang dibuang ---------- */

  function kadBuang() {
    var kotak = kad('3. Apa yang dibuang');
    var kira = CT.semester.kiraan();

    var nota = el('p', 'kecil');
    nota.style.marginTop = '2px';
    nota.innerHTML = 'Senarai <b>' + kira.murid + ' murid</b> tidak disentuh — ' +
      'nama, matrik, halaqah, program dan tahap semuanya kekal.';
    kotak.appendChild(nota);

    var senarai = el('div', 'jarak-atas');
    CT.semester.PILIHAN.forEach(function (p) {
      var bilangan = kira[p.kunci] || 0;
      var baris = el('div', 'semak');
      baris.innerHTML =
        '<input type="checkbox" id="sb-' + p.kunci + '"' +
        (buang[p.kunci] ? ' checked' : '') + (bilangan ? '' : ' disabled') + '>' +
        '<label for="sb-' + p.kunci + '">' + u.selamat(p.label) +
        ' <span class="kecil">(' +
        (bilangan ? CT.semester.unit(p.kunci, bilangan) : 'tiada') + ')</span></label>';
      baris.querySelector('input').addEventListener('change', function () {
        buang[p.kunci] = this.checked;
        segar();
      });
      senarai.appendChild(baris);
    });
    kotak.appendChild(senarai);
    return kotak;
  }

  /* ---------- Butang reset ---------- */

  function kadMula() {
    var kotak = el('div');
    var adaPilihan = CT.semester.PILIHAN.some(function (p) { return buang[p.kunci]; });
    var tarikhSah = tarikhMula <= tarikhAkhir;
    var boleh = sandaranSelesai && tarikhSah;

    var b = butang('Mula Semester Baharu', 'butang-bahaya butang-penuh', function () {
      if (!masaSah) {
        masaSah = setTimeout(function () {
          masaSah = null;
          b.textContent = 'Mula Semester Baharu';
        }, 5000);
        b.textContent = 'Tekan sekali lagi untuk mengesahkan';
        return;
      }
      clearTimeout(masaSah);
      masaSah = null;
      jalankan();
    });
    b.disabled = !boleh;
    kotak.appendChild(b);

    var nota = el('p', 'kecil jarak-atas');
    if (!sandaranSelesai) {
      nota.textContent = 'Selesaikan langkah 1 dahulu.';
    } else if (!tarikhSah) {
      nota.textContent = 'Betulkan tarikh dalam langkah 2.';
    } else if (!adaPilihan) {
      nota.textContent = 'Tiada data dipilih untuk dibuang — hanya tarikh semester ' +
        'yang akan ditetapkan.';
    } else {
      nota.textContent = 'Reset ini boleh dibatalkan selepas itu, melalui ' +
        'Tentang & Sandaran → Batalkan pemulihan terakhir.';
    }
    kotak.appendChild(nota);
    return kotak;
  }

  function jalankan() {
    var keluar = CT.semester.mula({
      mula: tarikhMula,
      akhir: tarikhAkhir,
      buang: buang
    });

    if (!keluar.berjaya) {
      hasil = { jenis: 'ralat', teks: keluar.sebab };
      segar();
      return;
    }

    var baris = CT.semester.PILIHAN.filter(function (p) {
      return keluar.dibuang[p.kunci];
    }).map(function (p) {
      return p.label + ': ' + CT.semester.unit(p.kunci, keluar.dibuang[p.kunci]);
    });

    hasil = {
      jenis: 'baik',
      teks: 'Semester baharu dimulakan',
      perinci: u.tarikhRingkas(keluar.mula) + ' hingga ' + u.tarikhRingkas(keluar.akhir) +
        ' &middot; ' + keluar.muridKekal + ' murid dikekalkan' +
        (baris.length ? '<br>Dibuang — ' + baris.join('; ') : '<br>Tiada data dibuang.')
    };
    CT.app.segarSemula();
    segar();
  }

  /* ---------- Susunan ---------- */

  function bina() {
    var kotak = el('div');

    if (hasil) {
      var notis = el('div', 'notis ' + (hasil.jenis === 'baik' ? 'notis-baik' : 'notis-ralat'));
      notis.innerHTML = '<b>' + u.selamat(hasil.teks) + '</b>' +
        (hasil.perinci ? '<br>' + hasil.perinci : '');
      kotak.appendChild(notis);

      if (hasil.jenis === 'baik') {
        var tutup = butang('Selesai', 'butang-penuh jarak-atas', CT.ui.tutupLapisan);
        kotak.appendChild(tutup);
        return kotak;
      }
    }

    var amaran = el('div', 'notis notis-cuti');
    amaran.innerHTML = '<b>Ini membuang data semester lepas daripada peranti ini.</b> ' +
      'Senarai murid kekal. Ikut tiga langkah di bawah.';
    kotak.appendChild(amaran);

    kotak.appendChild(kadSandaran());
    kotak.appendChild(kadTarikh());
    kotak.appendChild(kadBuang());
    kotak.appendChild(kadMula());
    return kotak;
  }

  function segar() {
    var bekas = document.getElementById('lapisan-kandungan');
    if (!bekas) { return; }
    var tatal = bekas.scrollTop;
    bekas.innerHTML = '';
    bekas.appendChild(bina());
    CT.ui.hiasSemua(bekas);
    bekas.scrollTop = tatal;
  }

  function buka() {
    sandaranSelesai = false;
    hasil = null;
    masaSah = null;
    tarikhMula = CT.semester.LALAI_MULA;
    tarikhAkhir = CT.semester.LALAI_AKHIR;
    buang = {};
    CT.semester.PILIHAN.forEach(function (p) { buang[p.kunci] = p.lalai; });
    CT.ui.bukaLapisan('Mula Semester Baharu', bina());
  }

  return { buka: buka };
})();
