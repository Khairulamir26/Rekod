/* e-Dawam — penjana PDF ringkas.

   e-Dawam mesti berfungsi di luar talian, jadi tiada pustaka PDF daripada CDN
   yang boleh digunakan. Modul ini menulis fail PDF 1.4 terus: satu jenis fail
   yang hanya memerlukan teks, kedudukan, dan salah satu daripada dua fon asas
   (Helvetica dan Helvetica-Bold) yang wajib ada pada setiap pembaca PDF. Tiada
   fon dibenamkan, jadi failnya kecil dan sentiasa boleh dibuka.

   Lebar setiap huruf diambil daripada jadual metrik Helvetica rasmi, supaya
   pembalutan baris dan penengahan teks betul dan bukan anggaran.

   Hadnya: teks sahaja, huruf Latin sahaja (cukup untuk surat rasmi Bahasa
   Melayu), tiada gambar dan tiada jadual. */

window.CT = window.CT || {};

(function () {
  'use strict';

  /* A4 dalam unit PDF (1/72 inci). */
  var LEBAR = 595.28;
  var TINGGI = 841.89;
  var JIDAR = 56;                     // lebih kurang 2 cm

  /* Lebar huruf ASCII 32-126, per 1000 unit fon. */
  var LEBAR_BIASA = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584
  ];
  var LEBAR_TEBAL = [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584
  ];

  function lebarHuruf(kod, tebal) {
    var jadual = tebal ? LEBAR_TEBAL : LEBAR_BIASA;
    if (kod >= 32 && kod <= 126) { return jadual[kod - 32]; }
    return jadual[0];                 // huruf luar julat dilukis sebagai ruang
  }

  function lebarTeks(teks, saiz, tebal) {
    var jumlah = 0;
    for (var i = 0; i < teks.length; i++) {
      jumlah += lebarHuruf(teks.charCodeAt(i), tebal);
    }
    return (jumlah / 1000) * saiz;
  }

  /* ---------- Pembalutan baris ---------- */

  function balut(teks, saiz, tebal, lebarMuat) {
    var perenggan = String(teks === null || teks === undefined ? '' : teks).split('\n');
    var keluar = [];

    perenggan.forEach(function (satu) {
      var kata = satu.split(/\s+/).filter(function (k) { return k.length; });
      if (!kata.length) { keluar.push(''); return; }

      var baris = '';
      kata.forEach(function (k) {
        var cuba = baris ? baris + ' ' + k : k;
        if (baris && lebarTeks(cuba, saiz, tebal) > lebarMuat) {
          keluar.push(baris);
          baris = k;
        } else {
          baris = cuba;
        }
      });
      if (baris) { keluar.push(baris); }
    });

    return keluar;
  }

  /* ---------- Rentetan PDF ---------- */

  /* Hanya WinAnsi (0-255) boleh ditulis. Huruf di luar julat itu ditukar
     kepada '?' supaya fail tetap sah dan bukan rosak separuh jalan. */
  function rentetan(teks) {
    var keluar = '';
    for (var i = 0; i < teks.length; i++) {
      var kod = teks.charCodeAt(i);
      if (kod > 255) { keluar += '?'; continue; }
      var c = teks.charAt(i);
      if (c === '\\' || c === '(' || c === ')') { keluar += '\\' + c; }
      else if (kod < 32 || kod > 126) {
        keluar += '\\' + ('00' + kod.toString(8)).slice(-3);
      } else { keluar += c; }
    }
    return keluar;
  }

  /* ---------- Imej ----------

     PDF menerima JPEG terus melalui penapis DCTDecode, tanpa perlu memampat
     apa-apa sendiri. Jadi logo dilukis pada kanvas di atas latar putih (JPEG
     tiada lut sinar), kemudian bait JPEG itu dibenamkan apa adanya. Ini cara
     paling kecil dan paling serasi yang boleh dibuat tanpa pustaka luar.

     Kanvas boleh menjadi "tainted" apabila fail dibuka terus dari cakera
     (protokol file:), dan toDataURL akan gagal. Pemanggil mesti bersedia
     meneruskan tanpa imej. */
  function muatImej(sumber, lebarPiksel) {
    return new Promise(function (terima, tolak) {
      var imej = new Image();
      imej.onload = function () {
        try {
          var lebar = Math.min(lebarPiksel || 900, imej.naturalWidth);
          var tinggi = Math.round(lebar * (imej.naturalHeight / imej.naturalWidth));

          var kanvas = document.createElement('canvas');
          kanvas.width = lebar;
          kanvas.height = tinggi;
          var konteks = kanvas.getContext('2d');
          konteks.fillStyle = '#ffffff';
          konteks.fillRect(0, 0, lebar, tinggi);
          konteks.drawImage(imej, 0, 0, lebar, tinggi);

          var dataUri = kanvas.toDataURL('image/jpeg', 0.92);
          var base64 = dataUri.slice(dataUri.indexOf(',') + 1);
          var mentah = atob(base64);
          var bait = new Uint8Array(mentah.length);
          for (var i = 0; i < mentah.length; i++) { bait[i] = mentah.charCodeAt(i); }

          terima({ bait: bait, lebar: lebar, tinggi: tinggi });
        } catch (e) { tolak(e); }
      };
      imej.onerror = function () { tolak(new Error('Imej tidak dapat dimuat.')); };
      imej.src = sumber;
    });
  }

  /* ---------- Susun atur ---------- */

  /* blok: senarai arahan.
       { teks, saiz, tebal, tengah, kiri }   satu perenggan
       { label, nilai, lajur }               baris dua lajur, contoh "Nama : Ali"
       { imej, lebar, tengah }               imej daripada muatImej()
       { ruang }                             ruang menegak dalam unit PDF
       { garis }                             garis mendatar penuh lebar

     Baris dua lajur mempunyai jenisnya sendiri kerana penjajaran tidak boleh
     dibuat dengan ruang: pembalut baris di bawah memisahkan teks pada ruang
     putih, jadi ruang berganda akan hilang. */
  function susun(blok) {
    var lebarMuat = LEBAR - JIDAR * 2;
    var halaman = [];
    var semasa = [];
    var y = TINGGI - JIDAR;

    function halamanBaharu() {
      halaman.push(semasa);
      semasa = [];
      y = TINGGI - JIDAR;
    }

    function ruangCukup(perlu) {
      if (y - perlu < JIDAR) { halamanBaharu(); }
    }

    blok.forEach(function (b) {
      if (b.ruang) {
        y -= b.ruang;
        if (y < JIDAR) { halamanBaharu(); }
        return;
      }

      if (b.garis) {
        ruangCukup(10);
        semasa.push({ jenis: 'garis', y: y - 4 });
        y -= 10;
        return;
      }

      if (b.imej) {
        var lebarImej = b.lebar || 180;
        var tinggiImej = lebarImej * (b.imej.tinggi / b.imej.lebar);
        ruangCukup(tinggiImej);
        var xImej = b.tengah === false ? JIDAR : (LEBAR - lebarImej) / 2;
        semasa.push({
          jenis: 'imej', imej: b.imej,
          x: xImej, y: y - tinggiImej, w: lebarImej, h: tinggiImej
        });
        y -= tinggiImej;
        return;
      }

      if (b.label !== undefined) {
        var saizM = b.saiz || 11;
        var tinggiM = saizM * 1.45;
        var lajur = b.lajur || 108;
        var barisNilai = balut(b.nilai, saizM, false, lebarMuat - lajur);

        barisNilai.forEach(function (t, i) {
          ruangCukup(tinggiM);
          if (i === 0) {
            semasa.push({ jenis: 'teks', teks: b.label, x: JIDAR, y: y - saizM, saiz: saizM });
            semasa.push({ jenis: 'teks', teks: ':', x: JIDAR + lajur - 10, y: y - saizM, saiz: saizM });
          }
          semasa.push({ jenis: 'teks', teks: t, x: JIDAR + lajur, y: y - saizM, saiz: saizM });
          y -= tinggiM;
        });
        if (!barisNilai.length) { y -= tinggiM; }
        return;
      }

      var saiz = b.saiz || 11;
      var tinggiBaris = b.tinggiBaris || saiz * 1.45;
      var kiri = JIDAR + (b.kiri || 0);
      var muat = lebarMuat - (b.kiri || 0);
      var baris = balut(b.teks, saiz, b.tebal, muat);

      baris.forEach(function (t) {
        ruangCukup(tinggiBaris);
        var x = kiri;
        if (b.tengah) { x = (LEBAR - lebarTeks(t, saiz, b.tebal)) / 2; }
        semasa.push({ jenis: 'teks', teks: t, x: x, y: y - saiz, saiz: saiz, tebal: b.tebal });
        y -= tinggiBaris;
      });
    });

    halaman.push(semasa);
    return halaman.filter(function (h, i) { return h.length || i === 0; });
  }

  /* ---------- Penulis fail ---------- */

  function aliran(unsur, namaImej) {
    var keluar = [];
    unsur.forEach(function (x) {
      if (x.jenis === 'imej') {
        keluar.push('q ' + x.w.toFixed(2) + ' 0 0 ' + x.h.toFixed(2) + ' ' +
          x.x.toFixed(2) + ' ' + x.y.toFixed(2) + ' cm /' + namaImej(x.imej) + ' Do Q');
        return;
      }
      if (x.jenis === 'garis') {
        keluar.push('0.6 w ' + JIDAR + ' ' + x.y.toFixed(2) + ' m ' +
          (LEBAR - JIDAR) + ' ' + x.y.toFixed(2) + ' l S');
        return;
      }
      keluar.push('BT /' + (x.tebal ? 'F2' : 'F1') + ' ' + x.saiz + ' Tf ' +
        x.x.toFixed(2) + ' ' + x.y.toFixed(2) + ' Td (' + rentetan(x.teks) + ') Tj ET');
    });
    return keluar.join('\n');
  }

  /* Bait mentah ditukar kepada rentetan satu-bait-satu-aksara. Dipotong
     kepada kepingan kerana String.fromCharCode.apply melimpahkan tindanan
     panggilan apabila tatasusunan terlalu panjang. */
  function baitKeRentetan(bait) {
    var kepingan = [];
    var saiz = 8192;
    for (var i = 0; i < bait.length; i += saiz) {
      kepingan.push(String.fromCharCode.apply(null, bait.subarray(i, i + saiz)));
    }
    return kepingan.join('');
  }

  function jana(blok, meta) {
    meta = meta || {};
    var halaman = susun(blok);

    var objek = [];                   // objek[i] ialah objek nombor i+1
    function tambah(isi) { objek.push(isi); return objek.length; }

    /* Imej yang benar-benar digunakan dikumpul dahulu. Imej yang sama pada
       beberapa halaman hanya dibenamkan sekali. */
    var imejUnik = [];
    halaman.forEach(function (unsur) {
      unsur.forEach(function (x) {
        if (x.jenis === 'imej' && imejUnik.indexOf(x.imej) === -1) { imejUnik.push(x.imej); }
      });
    });
    function namaImej(imej) { return 'Im' + (imejUnik.indexOf(imej) + 1); }

    /* Nombor objek dikira dahulu supaya rujukan silang tepat. */
    var nKatalog = 1;
    var nPages = 2;
    var nFon1 = 3;
    var nFon2 = 4;
    var nImejPertama = 5;
    var nPertama = nImejPertama + imejUnik.length;   // halaman: objek + aliran

    var kanak = [];
    for (var i = 0; i < halaman.length; i++) { kanak.push((nPertama + i * 2) + ' 0 R'); }

    var sumberImej = imejUnik.length
      ? ' /XObject << ' + imejUnik.map(function (imej, idx) {
        return '/' + namaImej(imej) + ' ' + (nImejPertama + idx) + ' 0 R';
      }).join(' ') + ' >>'
      : '';

    tambah('<< /Type /Catalog /Pages ' + nPages + ' 0 R >>');
    tambah('<< /Type /Pages /Kids [' + kanak.join(' ') + '] /Count ' + halaman.length + ' >>');
    tambah('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    tambah('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    imejUnik.forEach(function (imej) {
      tambah('<< /Type /XObject /Subtype /Image /Width ' + imej.lebar +
        ' /Height ' + imej.tinggi + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 ' +
        '/Filter /DCTDecode /Length ' + imej.bait.length + ' >>\nstream\n' +
        baitKeRentetan(imej.bait) + '\nendstream');
    });

    halaman.forEach(function (unsur, idx) {
      var nAliran = nPertama + idx * 2 + 1;
      tambah('<< /Type /Page /Parent ' + nPages + ' 0 R ' +
        '/MediaBox [0 0 ' + LEBAR + ' ' + TINGGI + '] ' +
        '/Resources << /Font << /F1 ' + nFon1 + ' 0 R /F2 ' + nFon2 + ' 0 R >>' +
        sumberImej + ' >> ' +
        '/Contents ' + nAliran + ' 0 R >>');
      var isi = aliran(unsur, namaImej);
      tambah('<< /Length ' + isi.length + ' >>\nstream\n' + isi + '\nendstream');
    });

    var kepala = '%PDF-1.4\n%âãÏÓ\n';
    var badan = '';
    var ofset = [];
    objek.forEach(function (isi, i) {
      ofset.push(kepala.length + badan.length);
      badan += (i + 1) + ' 0 obj\n' + isi + '\nendobj\n';
    });

    var mulaXref = kepala.length + badan.length;
    var xref = 'xref\n0 ' + (objek.length + 1) + '\n0000000000 65535 f \n';
    ofset.forEach(function (o) {
      xref += ('0000000000' + o).slice(-10) + ' 00000 n \n';
    });

    var info = '<< /Size ' + (objek.length + 1) + ' /Root ' + nKatalog + ' 0 R >>';
    var ekor = 'trailer\n' + info + '\nstartxref\n' + mulaXref + '\n%%EOF\n';

    var teksPenuh = kepala + badan + xref + ekor;

    /* Ditulis sebagai bait mentah: setiap aksara ialah satu bait, kerana
       seluruh fail hanya mengandungi aksara 0-255. */
    var bait = new Uint8Array(teksPenuh.length);
    for (var j = 0; j < teksPenuh.length; j++) {
      bait[j] = teksPenuh.charCodeAt(j) & 0xff;
    }
    return new Blob([bait], { type: 'application/pdf' });
  }

  function muatTurun(namaFail, blok, meta) {
    var blob = jana(blok, meta);
    var url = URL.createObjectURL(blob);
    var pautan = document.createElement('a');
    pautan.href = url;
    pautan.download = namaFail;
    pautan.style.display = 'none';
    document.body.appendChild(pautan);
    pautan.click();
    setTimeout(function () {
      pautan.remove();
      URL.revokeObjectURL(url);
    }, 4000);
    return blob;
  }

  CT.pdf = {
    LEBAR: LEBAR,
    TINGGI: TINGGI,
    JIDAR: JIDAR,
    lebarTeks: lebarTeks,
    balut: balut,
    muatImej: muatImej,
    susun: susun,
    jana: jana,
    muatTurun: muatTurun
  };
})();
