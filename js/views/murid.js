/* Tab Murid — senarai murid, carian, tambah murid dan profil murid.
   Profil hanya mengandungi: nama penuh, nombor matrik, nombor telefon,
   semester (1-8), Hifz/I'adah (1-8) dan — bagi Ijazah — hari kelas mingguan.
   Juz dan muka surat direkodkan dalam tab Rekod, bukan di sini.

   Senarai dipecahkan mengikut program: Diploma dahulu, kemudian Ijazah. */

window.CT = window.CT || {};
CT.views = CT.views || {};

CT.views.murid = (function () {
  'use strict';

  var u = CT.util;
  var carian = '';
  /* Keadaan amaran bar dikira sekali bagi setiap lukisan senarai, bukan
     sekali bagi setiap kad: ia membaca semua tarikh kehadiran semester. */
  var petaBar = {};

  /* Susunan kumpulan pada senarai: Diploma dahulu sehingga habis, kemudian
     Ijazah. Murid tanpa program dikira sebagai Diploma, sama seperti tab
     Sukatan. */
  var KUMPULAN = ['diploma', 'ijazah'];

  function kunciProgram(m) {
    return m.program === 'ijazah' ? 'ijazah' : 'diploma';
  }

  /* Semester menaik: Sem 1 di atas, Sem 8 di bawah. Nama menjadi pemutus
     dalam semester yang sama. Murid tanpa semester diletakkan di atas sekali
     supaya profil yang belum lengkap itu dilihat dan dibetulkan, bukan
     tersembunyi di hujung senarai. */
  function susunSemester(a, b) {
    var sa = +a.semester || 0;
    var sb = +b.semester || 0;
    if (sa !== sb) { return sa - sb; }
    return String(a.nama || '').localeCompare(String(b.nama || ''), 'ms');
  }

  function tapis(senarai) {
    var cari = carian.trim().toLowerCase();
    if (!cari) { return senarai; }
    return senarai.filter(function (m) {
      return String(m.nama || '').toLowerCase().indexOf(cari) !== -1 ||
        String(m.matrik || '').toLowerCase().indexOf(cari) !== -1 ||
        String(m.telefon || '').toLowerCase().indexOf(cari) !== -1;
    });
  }

  /* Hari kelas hanya bermakna untuk Ijazah — Diploma sentiasa Isnin hingga
     Jumaat, jadi lencana itu hanya menambah bunyi pada kad Diploma. */
  function lencanaHari(m) {
    if (kunciProgram(m) !== 'ijazah') { return ''; }
    if (CT.jadual.perluHari(m)) {
      return '<span class="lencana lencana-merah">Hari kelas?</span>';
    }
    return '<span class="lencana lencana-kelabu">' +
      u.selamat(CT.jadual.namaHari(CT.jadual.hariIjazah(m))) + '</span>';
  }

  /* Lencana kecil yang hanya muncul apabila murid sudah melepasi had
     ketidakhadiran tanpa makluman. Ia tiada pada kad murid yang lain, jadi
     senarai kekal senyap sehingga ada sebab. */
  function lencanaBar(m) {
    var k = petaBar[m.id];
    if (!k || !k.layak) { return ''; }
    return '<span class="lencana lencana-merah">Layak dibar &middot; ' + k.bil + '</span>';
  }

  function kadMurid(m) {
    var butang = document.createElement('button');
    butang.type = 'button';
    butang.className = 'murid-kad';
    butang.innerHTML =
      '<span class="tumbuh">' +
      '<span class="murid-nama">' + u.selamat(m.nama) + '</span><br>' +
      '<span class="kecil">' + u.selamat(m.matrik || 'Tiada nombor matrik') + '</span>' +
      '</span>' +
      '<span class="baris-lipat" style="flex:0 0 auto;justify-content:flex-end">' +
      '<span class="lencana">Sem ' + u.selamat(m.semester || '-') + '</span>' +
      '<span class="lencana lencana-biru">' +
      u.selamat(CT.sukatan.namaTahap(m.program, m.hifz || '-')) + '</span>' +
      lencanaHari(m) +
      lencanaBar(m) +
      '</span>';
    butang.addEventListener('click', function () { bukaProfil(m.id); });
    return butang;
  }

  /* Senarai halaqah yang sudah pernah ditaip, supaya ejaan kekal sama antara
     murid — eksport spreadsheet bergantung pada padanan nama ini. */
  function pilihanHalaqah() {
    var set = {};
    CT.store.senaraiMurid().forEach(function (m) {
      var h = String(m.halaqah || '').trim();
      if (h) { set[h] = true; }
    });
    return Object.keys(set).sort().map(function (h) {
      return '<option value="' + u.selamat(h) + '"></option>';
    }).join('');
  }

  function pilihanHari(terpilih) {
    var n = CT.jadual.hariIjazah({ program: 'ijazah', hariKelas: terpilih });
    return CT.jadual.NAMA_HARI.map(function (nama, i) {
      return '<option value="' + i + '"' + (n === i ? ' selected' : '') + '>' +
        nama + '</option>';
    }).join('');
  }

  /* ---------- Borang tambah / sunting ---------- */
  function borang(sedia) {
    var m = sedia || {};
    var kotak = document.createElement('div');
    kotak.innerHTML =
      '<div class="medan"><label for="m-nama">Nama penuh</label>' +
      '<input id="m-nama" type="text" value="' + u.selamat(m.nama || '') +
      '" placeholder="Nama penuh murid" autocomplete="off"></div>' +

      '<div class="medan"><label for="m-matrik">Nombor matrik</label>' +
      '<input id="m-matrik" type="text" value="' + u.selamat(m.matrik || '') +
      '" placeholder="Contoh: UIS2026001" autocomplete="off"></div>' +

      '<div class="medan"><label for="m-telefon">Nombor telefon</label>' +
      '<input id="m-telefon" type="tel" value="' + u.selamat(m.telefon || '') +
      '" placeholder="Contoh: 012-3456789" autocomplete="off"></div>' +

      /* Halaqah dan kumpulan diperlukan oleh eksport spreadsheet: halaqah
         menentukan blok mana dalam helaian, kumpulan menentukan helaian mana
         (Banin atau Banat). Kedua-duanya juga berguna pada kad murid. */
      '<div class="medan"><label for="m-halaqah">Halaqah</label>' +
      '<input id="m-halaqah" type="text" list="senarai-halaqah" value="' +
      u.selamat(m.halaqah || '') +
      '" placeholder="Contoh: HALAQAH UST MOHD MAHFUZ" autocomplete="off">' +
      '<datalist id="senarai-halaqah">' + pilihanHalaqah() + '</datalist>' +
      '<p class="kecil" style="margin-top:5px">Nama halaqah mesti sama seperti ' +
      'dalam spreadsheet supaya eksport masuk ke blok yang betul.</p></div>' +

      '<div class="medan-dua">' +
      '<div class="medan"><label for="m-kumpulan">Kumpulan</label>' +
      '<select id="m-kumpulan">' +
      '<option value="banin"' + (m.kumpulan !== 'banat' ? ' selected' : '') +
      '>Banin (lelaki)</option>' +
      '<option value="banat"' + (m.kumpulan === 'banat' ? ' selected' : '') +
      '>Banat (perempuan)</option>' +
      '</select></div>' +

      '<div class="medan"><label for="m-program">Program</label>' +
      '<select id="m-program">' +
      '<option value="diploma"' + (m.program !== 'ijazah' ? ' selected' : '') +
      '>Diploma (Hifz 1-6)</option>' +
      '<option value="ijazah"' + (m.program === 'ijazah' ? ' selected' : '') +
      '>Ijazah (I\'adah 1-8)</option>' +
      '</select></div>' +
      '</div>' +

      /* Hari kelas hanya dipaparkan untuk Ijazah. Diploma tetap Isnin hingga
         Jumaat, jadi tiada apa yang perlu dipilih. */
      '<div class="medan" data-medan-hari>' +
      '<label for="m-hari">Hari kelas</label>' +
      '<select id="m-hari">' +
      '<option value="">Belum ditetapkan</option>' + pilihanHari(m.hariKelas) +
      '</select>' +
      '<p class="kecil" style="margin-top:5px">Pelajar Ijazah berkelas sekali ' +
      'seminggu. Dia hanya muncul dalam Kehadiran dan Rekod pada hari ini.</p>' +
      '</div>' +

      '<div class="medan-dua">' +
      '<div class="medan"><label for="m-semester">Semester</label>' +
      '<select id="m-semester">' + CT.ui.pilihanNombor(1, 8, m.semester || 1) + '</select></div>' +
      '<div class="medan"><label for="m-hifz">Hifz / I\'adah</label>' +
      '<select id="m-hifz">' + CT.ui.pilihanNombor(1, 8, m.hifz || 1) + '</select></div>' +
      '</div>' +

      '<button class="butang butang-penuh" type="button" data-simpan>Simpan murid</button>';

    var pilihProgram = kotak.querySelector('#m-program');
    var medanHari = kotak.querySelector('[data-medan-hari]');

    function segarMedanHari() {
      medanHari.classList.toggle('tersembunyi', pilihProgram.value !== 'ijazah');
    }
    pilihProgram.addEventListener('change', segarMedanHari);
    segarMedanHari();

    kotak.querySelector('[data-simpan]').addEventListener('click', function () {
      var nama = kotak.querySelector('#m-nama').value.trim();
      if (!nama) { CT.ui.toast('Sila isi nama penuh murid.'); return; }

      var program = pilihProgram.value;
      var hari = kotak.querySelector('#m-hari').value;

      var rekod = {
        id: m.id,
        dicipta: m.dicipta,
        nama: nama,
        matrik: kotak.querySelector('#m-matrik').value.trim(),
        telefon: kotak.querySelector('#m-telefon').value.trim(),
        halaqah: kotak.querySelector('#m-halaqah').value.trim(),
        kumpulan: kotak.querySelector('#m-kumpulan').value,
        program: program,
        semester: +kotak.querySelector('#m-semester').value,
        hifz: +kotak.querySelector('#m-hifz').value
      };
      /* Hari kelas disimpan untuk Ijazah sahaja. Jika guru menukar murid
         kepada Diploma, hari lama digugurkan supaya tiada nilai tersorok. */
      if (program === 'ijazah' && hari !== '') { rekod.hariKelas = +hari; }

      CT.store.simpanMurid(rekod);
      CT.ui.tutupLapisan();
      CT.ui.toast(m.id ? 'Profil murid dikemas kini.' : 'Murid baharu ditambah.');
      CT.app.segarSemula();
    });

    return kotak;
  }

  function bukaBorang(sedia) {
    CT.ui.bukaLapisan(sedia ? 'Sunting Profil Murid' : 'Tambah Murid', borang(sedia));
  }

  /* ---------- Profil ---------- */
  function bukaProfil(id) {
    var m = CT.store.ambilMurid(id);
    if (!m) { return; }

    var kotak = document.createElement('div');
    kotak.innerHTML =
      '<div class="kad">' +
      '<div class="baris">' +
      '<span class="tumbuh"><span class="murid-nama">' + u.selamat(m.nama) + '</span></span></div>' +
      '<div class="rekod-medan">' +
      '<div><b>Nombor matrik</b>' + u.selamat(m.matrik || 'Tiada') + '</div>' +
      '<div><b>Nombor telefon</b>' + u.selamat(m.telefon || 'Tiada') + '</div>' +
      '<div><b>Program</b>' + u.selamat(CT.sukatan.program(m.program).nama) + '</div>' +
      '<div><b>Kumpulan</b>' + (m.kumpulan === 'banat' ? 'Banat' : 'Banin') + '</div>' +
      '<div><b>Halaqah</b>' + u.selamat(m.halaqah || 'Belum ditetapkan') + '</div>' +
      '<div><b>Hari kelas</b>' + u.selamat(CT.jadual.teksHari(m)) + '</div>' +
      '<div><b>Semester</b>' + u.selamat(m.semester || '-') + '</div>' +
      '<div><b>Hifz / I\'adah</b>' + u.selamat(m.hifz || '-') + '</div>' +
      '</div></div>' +

      '<div class="baris-lipat jarak-atas">' +
      '<button class="butang tumbuh" type="button" data-sunting>Sunting profil</button>' +
      '<button class="butang butang-luar tumbuh" type="button" data-rekod>Lihat rekod hari ini</button>' +
      '</div>' +
      '<button class="butang butang-bahaya butang-penuh jarak-atas" type="button" data-padam>' +
      'Padam murid</button>';

    var kadBar = kadAmaranBar(m);
    if (kadBar) { kotak.insertBefore(kadBar, kotak.querySelector('.baris-lipat')); }

    kotak.querySelector('[data-sunting]').addEventListener('click', function () {
      bukaBorang(m);
    });
    kotak.querySelector('[data-rekod]').addEventListener('click', function () {
      CT.ui.tutupLapisan();
      CT.app.pergi('rekod', { tarikh: u.hariIni() });
    });
    kotak.querySelector('[data-padam]').addEventListener('click', function () {
      CT.ui.sahkan('Padam murid',
        'Padam ' + m.nama + ' bersama semua kehadiran, rekod dan nota murid ini? ' +
        'Tindakan ini tidak boleh dibatalkan.',
        function () {
          CT.store.padamMurid(m.id);
          CT.ui.toast('Murid dipadam.');
          CT.app.segarSemula();
        }, 'Ya, padam');
    });

    CT.ui.bukaLapisan('Profil Murid', kotak);
  }

  /* ---------- Amaran bar ketidakhadiran ---------- */

  /* Hanya dipaparkan apabila had sudah dilepasi. Di bawah had, kad ini tidak
     wujud langsung — guru tidak perlu melihat kiraan yang belum bermakna. */
  function kadAmaranBar(m) {
    var k = CT.bar.keadaan(m);
    if (!k.layak) { return null; }

    var kad = document.createElement('div');
    kad.className = 'kad jarak-atas';
    kad.innerHTML =
      '<p class="tebal" style="margin-bottom:2px">Amaran ketidakhadiran</p>' +
      '<p class="kecil"><b>' + k.bil + ' kali</b> tidak hadir tanpa makluman. ' +
      'Had ' + u.selamat(CT.sukatan.program(CT.jadual.programMurid(m)).nama) +
      ' ialah ' + k.had + ' kali.</p>' +
      '<div class="baris-lipat" style="margin-top:10px">' +
      k.tarikh.map(function (t) {
        var p = u.pecah(t);
        return '<span class="lencana cip-tarikh">' +
          u.selamat(CT.jadual.namaHariPendek(u.hariMinggu(t))) + ' ' +
          u.selamat(('0' + p.hari).slice(-2) + '/' + ('0' + p.bulan).slice(-2)) +
          '</span>';
      }).join('') + '</div>' +
      (k.belumDitanda
        ? '<p class="kecil" style="margin-top:10px"><b>' + k.belumDitanda +
          '</b> ketidakhadiran lain belum ditanda sebabnya, jadi ia tidak dikira ' +
          'di sini. Semak dalam tab Kehadiran jika perlu.</p>'
        : '') +
      '<button class="butang butang-bahaya butang-penuh jarak-atas" type="button" ' +
      'data-surat>Muat turun surat amaran (PDF)</button>';

    var butangSurat = kad.querySelector('[data-surat]');
    butangSurat.addEventListener('click', function () {
      butangSurat.disabled = true;
      butangSurat.textContent = 'Menyediakan surat...';
      CT.bar.muatTurun(m, k).then(function () {
        butangSurat.disabled = false;
        butangSurat.textContent = 'Muat turun surat amaran (PDF)';
        CT.ui.toast('Surat amaran dimuat turun.');
      }, function (e) {
        butangSurat.disabled = false;
        butangSurat.textContent = 'Muat turun surat amaran (PDF)';
        CT.ui.toast('Surat tidak dapat dijana: ' + e.message);
      });
    });
    return kad;
  }

  /* ---------- Data contoh (pilihan guru) ---------- */
  function muatContoh() {
    var contoh = [
      { nama: 'Ahmad Danial bin Rosli', matrik: 'UIS2026001', telefon: '012-3456789', program: 'diploma', semester: 1, hifz: 1 },
      { nama: 'Nur Aisyah binti Kamal', matrik: 'UIS2026002', telefon: '013-2233445', program: 'diploma', semester: 2, hifz: 3 },
      { nama: 'Muhammad Haziq bin Zainal', matrik: 'UIS2026003', telefon: '011-98765432', program: 'diploma', semester: 3, hifz: 2 },
      { nama: 'Siti Khadijah binti Anuar', matrik: 'UIS2026004', telefon: '019-7766554', program: 'ijazah', semester: 4, hifz: 5, hariKelas: 4 },
      { nama: 'Amir Hamzah bin Ibrahim', matrik: 'UIS2026005', telefon: '017-4455667', program: 'ijazah', semester: 5, hifz: 4, hariKelas: 2 }
    ];
    contoh.forEach(function (m) { CT.store.simpanMurid(m); });
    CT.ui.toast('5 murid contoh ditambah.');
    CT.app.segarSemula();
  }

  function render(skrin) {
    var semua = CT.store.senaraiMurid();

    var kepala = document.createElement('div');
    kepala.className = 'seksyen';
    kepala.innerHTML =
      '<div class="medan" style="margin-bottom:0">' +
      '<input type="search" id="cari-murid" placeholder="Cari nama, matrik atau telefon" ' +
      'value="' + u.selamat(carian) + '" aria-label="Cari murid"></div>';

    var medanCari = kepala.querySelector('#cari-murid');
    medanCari.addEventListener('input', function () {
      carian = medanCari.value;
      lukisSenarai();
    });
    skrin.appendChild(kepala);

    var seksyen = document.createElement('div');
    seksyen.className = 'seksyen';
    skrin.appendChild(seksyen);

    function lukisSenarai() {
      var tarikhSemester = CT.ringkasan.tarikhDiambil();
      petaBar = {};
      semua.forEach(function (m) {
        petaBar[m.id] = CT.bar.keadaan(m, tarikhSemester);
      });

      seksyen.innerHTML = '';
      if (!semua.length) {
        var butang = document.createElement('button');
        butang.type = 'button';
        butang.className = 'butang butang-luar butang-kecil jarak-atas';
        butang.textContent = 'Muat 5 murid contoh';
        butang.addEventListener('click', muatContoh);
        seksyen.appendChild(CT.ui.kosong('Belum ada murid',
          'Tekan "Tambah Murid" untuk memasukkan murid pertama anda.', butang));
        return;
      }

      var ditapis = tapis(semua);
      var kira = document.createElement('p');
      kira.className = 'kecil';
      kira.style.marginBottom = '12px';
      kira.textContent = ditapis.length + ' daripada ' + semua.length + ' murid';
      seksyen.appendChild(kira);

      if (!ditapis.length) {
        seksyen.appendChild(CT.ui.kosong('Tiada padanan',
          'Tiada murid sepadan dengan carian "' + carian + '".'));
        return;
      }

      /* Setiap program menjadi kumpulan berasingan dengan tajuknya sendiri.
         Kumpulan yang tiada murid tidak dipaparkan. */
      KUMPULAN.forEach(function (kunci) {
        var ahli = ditapis.filter(function (m) { return kunciProgram(m) === kunci; })
          .sort(susunSemester);
        if (!ahli.length) { return; }

        var kumpulan = document.createElement('div');
        kumpulan.className = 'kumpulan';

        var tajuk = document.createElement('p');
        tajuk.className = 'seksyen-tajuk';
        tajuk.textContent = CT.sukatan.program(kunci).nama + ' · ' + ahli.length + ' murid';
        kumpulan.appendChild(tajuk);

        var senarai = document.createElement('div');
        senarai.className = 'senarai';
        ahli.forEach(function (m) { senarai.appendChild(kadMurid(m)); });
        kumpulan.appendChild(senarai);

        seksyen.appendChild(kumpulan);
      });
    }

    lukisSenarai();

    /* Butang tambah murid diletakkan di bawah senarai supaya senarai murid
       kelihatan dahulu apabila tab dibuka. */
    var tambah = document.createElement('button');
    tambah.type = 'button';
    tambah.className = 'butang butang-penuh jarak-atas';
    tambah.textContent = '+ Tambah Murid';
    tambah.addEventListener('click', function () { bukaBorang(null); });
    skrin.appendChild(tambah);
  }

  return { tajuk: 'Murid', render: render, bukaBorang: bukaBorang };
})();
