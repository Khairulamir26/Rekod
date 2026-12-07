# e-Dawam — Universiti Islam Selangor

Aplikasi web progresif (PWA) untuk guru UIS: mengurus profil murid, mengambil
kehadiran, merekod hafazan Al-Quran, menulis nota murid, melihat rekod mengikut
tarikh, kalendar dengan cuti umum Malaysia, dan mushaf 30 juz secara luar talian.

Keseluruhan antara muka menggunakan **Bahasa Melayu**, tarikh format Malaysia
(DD/MM/YYYY), masa format 12 jam AM/PM, dan zon waktu **Asia/Kuala_Lumpur**.

---

## 1. Struktur fail

```
.
├── index.html                  Rangka aplikasi + navigasi 9 tab
├── manifest.webmanifest        Tetapan PWA (nama, ikon, warna, pintasan)
├── sw.js                       Service worker (cache luar talian, versi cache)
├── css/
│   └── styles.css              Reka bentuk mudah alih dahulu
├── js/
│   ├── util.js                 Tarikh/masa Malaysia, zon Asia/Kuala_Lumpur
│   ├── store.js                localStorage + IndexedDB + pub/sub
│   ├── cuti.js                 Cuti Persekutuan + KL + Selangor (segerak/sandaran)
│   ├── sukatan.js              Sukatan hafazan: juz -> muka surat, kiraan baki
│   ├── ui.js                   Toast, lapisan, pemilih tarikh, notis cuti
│   ├── app.js                  Navigasi tab, service worker, persediaan awal
│   └── views/
│       ├── utama.js            Logo UIS + butang "Ambil Kehadiran"
│       ├── murid.js            Senarai, carian, profil, tambah murid
│       ├── kehadiran.js        Hadir / Tidak hadir mengikut tarikh
│       ├── kalendar.js         Kalendar bulanan, acara, cuti, penyegerakan
│       ├── rekod.js            Rekod murid mengikut tarikh (juz, muka surat, nota)
│       ├── sukatan.js          Carta bar baki sukatan setiap murid
│       ├── quran.js            30 juz, PDF disimpan dalam IndexedDB
│       ├── nota.js             Nota mengikut kategori, sulit, dikongsi
│       └── pasukan.js          Guru jabatan, peranan, tahap akses
├── assets/
│   ├── BACA-SAYA-LOGO.txt      Cara meletakkan logo rasmi UIS
│   ├── logo-dawam.png          Logo jenama e-Dawam (bar tajuk)
│   ├── ikon-192.png            Ikon aplikasi (simbol "e" daripada logo)
│   ├── ikon-512.png
│   └── ikon-maskable.png
└── tools/
    ├── buat-ikon.mjs           Menjana ikon aplikasi daripada logo jenama
    ├── sedia-logo-jenama.mjs   Menyahkod, memotong dan menyaiz fail logo
    └── buat-satu-fail.mjs      Menjana classtrack-satu-fail.html untuk pratonton
```

## 2. Nama dan jenama

Aplikasi ini dinamakan **e-Dawam**. Logo jenama dipaparkan pada bar tajuk
(`assets/logo-dawam.png`) dan simbol "e" daripada logo itu digunakan sebagai
ikon aplikasi.

Awalan simpanan data kekal `classtrack.v1.` dan nama pangkalan IndexedDB kekal
`classtrack-fail` walaupun aplikasi dinamakan semula — menukarnya akan
menyebabkan data guru yang sedia ada hilang.

## 3. Logo rasmi UIS

Logo rasmi adalah **tetap**. Ia dimuatkan daripada fail yang dihantar bersama
aplikasi sahaja — `assets/logo-uis.png` (atau `.jpg` / `.svg`), atau data yang
dibenamkan dalam binaan satu fail. **Tiada cara untuk pengguna aplikasi
menukar, memuat naik atau memadam logo**; hanya orang yang mempunyai akses
kepada repositori boleh menggantikan fail itu.

Logo dipaparkan pada halaman Utama sahaja, sebagai gambar yang **tidak boleh
ditekan** dan **tidak dipautkan** ke mana-mana laman web, dengan nisbah asal
dikekalkan. Jika fail belum ada, halaman Utama memaparkan nota ringkas
"Logo rasmi tiada" tanpa butang. Aplikasi ini tidak menjana semula logo UIS.

Selepas fail logo diletakkan, `node tools/buat-satu-fail.mjs` membenamkan logo
terus ke dalam `classtrack-satu-fail.html` sebagai data URI, jadi fail tunggal
itu membawa logo bersamanya.

## 4. Sukatan hafazan

Tab **Sukatan** mengira sendiri berapa banyak lagi setiap murid perlu hantar
untuk cukup sukatan semester, berdasarkan halaman terjauh yang direkodkan
dalam tab Rekod. Nombor muka surat yang dimasukkan guru ialah nombor halaman
**mutlak** dalam mushaf 604 halaman (bukan halaman dalam juz).

| Diploma | Juz | Muka surat | Jumlah |
|---|---|---|---|
| Hifz 1 | 1 – 4 | 1 – 81 | 81 |
| Hifz 2 | 5 – 9 | 82 – 181 | 100 |
| Hifz 3 | 10 – 14 | 182 – 281 | 100 |
| Hifz 4 | 15 – 20 | 282 – 401 | 120 |
| Hifz 5 | 21 – 25 | 402 – 501 | 100 |
| Hifz 6 | 26 – 30 | 502 – 604 | 103 |

| Ijazah | Juz | Muka surat | Jumlah |
|---|---|---|---|
| I'adah 1 | 1 – 4 | 1 – 81 | 81 |
| I'adah 2 | 5 – 8 | 82 – 161 | 80 |
| I'adah 3 | 9 – 12 | 162 – 241 | 80 |
| I'adah 4 | 13 – 16 | 242 – 321 | 80 |
| I'adah 5 | 17 – 20 | 322 – 401 | 80 |
| I'adah 6 | 21 – 24 | 402 – 481 | 80 |
| I'adah 7 | 25 – 26 | 482 – 521 | 40 |
| I'adah 8 | 27 – 30 | 522 – 604 | 83 |

Kedua-dua program meliputi kesemua 604 halaman tanpa jurang atau pertindihan.

Status murid ditentukan oleh kadar yang diperlukan bagi baki hari semester:
**Ikut jadual** (1 halaman sehari atau kurang) dan **Perlu dikejar** (lebih
daripada itu). Hari terakhir
semester boleh ditukar dalam tab Sukatan; nilai lalai ialah 25/09/2026.

Program murid (Diploma atau Ijazah) ditetapkan dalam profil murid. Tahap
Hifz/I'adah kekal pilihan 1 hingga 8; Diploma hanya mempunyai sukatan sehingga
Hifz 6, dan murid di luar julat itu disenaraikan sebagai "tiada sukatan".

## 5. Cara membuka aplikasi pada komputer

Semua ciri (kecuali service worker) berfungsi dengan hanya membuka
`index.html` melalui pelayar. Untuk pengalaman PWA penuh, jalankan pelayan
tempatan:

```bash
# Pilihan A — Node.js
npx http-server -p 8080 -c-1 .

# Pilihan B — Python
python3 -m http.server 8080
```

Kemudian buka `http://localhost:8080/index.html`.
Service worker hanya berdaftar pada `http://localhost` atau `https://`,
bukan pada `file://`.

## 6. Cara memasang pada telefon

1. Hoskan folder ini pada mana-mana pelayan **HTTPS** (contoh: GitHub Pages,
   Netlify, Vercel, atau pelayan universiti).
2. Buka pautan tersebut pada telefon.
3. **Android (Chrome):** menu ⋮ → *Add to Home screen* / *Install app*.
4. **iPhone (Safari):** butang Kongsi → *Add to Home Screen*.
5. Aplikasi akan dibuka skrin penuh dan boleh digunakan tanpa internet
   selepas kali pertama dimuatkan.

Untuk ujian pantas dalam rangkaian Wi-Fi yang sama, jalankan pelayan tempatan
seperti di atas dan buka `http://<alamat-IP-komputer>:8080` pada telefon.
(Pemasangan PWA memerlukan HTTPS; `http://` hanya sesuai untuk ujian paparan.)

## 7. Penyimpanan data

| Data | Tempat simpan | Kunci |
|---|---|---|
| Murid, kehadiran, rekod, nota, acara, pasukan, tetapan | `localStorage` (awalan `classtrack.v1.`) | tarikh `YYYY-MM-DD` untuk kehadiran & rekod |
| Markah Ujian Hafazan | `localStorage` | `ujian` → murid → minggu 1-14 |
| Titik undur reset / pemulihan | `localStorage` | `pulihBalik` |
| Cache cuti umum | `localStorage` | `classtrack.v1.cuti.<tahun>` |
| PDF juz Al-Quran | `IndexedDB` (`classtrack-fail`) | `juz-1` … `juz-30` |

Logo rasmi **tidak** disimpan sebagai data pengguna — ia sebahagian daripada
fail aplikasi, jadi ia sama bagi semua guru dan tidak boleh diubah dari dalam
aplikasi.

Setiap tarikh disimpan berasingan — mengemas kini rekod satu tarikh tidak
menyentuh tarikh lain. Data kekal selepas halaman dimuat semula dan tidak
dipadam semasa kod dikemas kini.

## 8. Sandaran dan eksport ke Google Sheet

### 8.1 Sandaran fail (`js/sandaran.js`)

Semua data guru tinggal dalam pelayar perantinya sahaja. Sandaran ialah
satu-satunya salinan yang boleh dibawa keluar. Dibuka melalui baris versi di
kaki tab Utama → **Tentang & Sandaran**.

- **Muat turun JSON** `e-dawam-sandaran-YYYY-MM-DD.json` — lapan kunci data
  penuh, boleh dipulihkan semula.
- **Kongsi fail** melalui helaian perkongsian telefon, **salin teks**, dan
  **eksport CSV** (ringkasan semester, murid, kehadiran, rekod bacaan).
- **Pulih** menunjukkan perbandingan fail lawan peranti dahulu. Dua mod:
  *Pulih penuh* (ganti, perlu dua tekan) dan *Gabung* (tambah yang tiada
  sahaja, tidak pernah menimpa). Gabung memadankan murid ikut nombor matrik
  atau nama, lalu memetakan semula id dalam kehadiran, rekod dan nota.
- Setiap pemulihan menyimpan **titik undur** (kunci `pulihBalik`) dahulu.
- Peringatan sandaran boleh ditetapkan 7 / 14 / 30 hari atau dimatikan.

### 8.2 Eksport ke spreadsheet laporan (`js/sheet.js` + `tools/apps-script-edawam.gs`)

e-Dawam ialah aplikasi statik tanpa pelayan, jadi ia tidak boleh menulis ke
Google Sheet secara terus. Satu skrip Apps Script dipasang pada spreadsheet
laporan dan diterbitkan sebagai Web App; aplikasi menghantar JSON kepada
pautan itu.

Sebab pendekatan ini dipilih:

- Tiada kunci API atau kata kunci dalam kod aplikasi. Pautan Web App
  dimasukkan oleh guru dan disimpan dalam `tetapan.sheetUrl` pada perantinya.
- Skrip berjalan sebagai pemilik spreadsheet, jadi setiap guru tidak perlu
  memberi kebenaran Google.
- Permintaan menggunakan `Content-Type: text/plain` dengan sengaja — ini
  mengelakkan permintaan preflight CORS yang Apps Script tidak jawab.

**Pemetaan data → helaian**

| Lajur helaian | Sumber e-Dawam |
|---|---|
| Helaian (tab) | `program` + `kumpulan` → `DIPLOMA/DEGREE` + `BANIN/BANAT` |
| Blok halaqah | medan `halaqah` murid (mesti sama ejaannya dengan helaian) |
| `NO MATRIK` | `matrik` — kunci padanan baris, dibandingkan tanpa ruang/sengkang |
| `NAMA`, `DIP/DEG`, `NO TELEFON`, `HIFZQ` | profil murid, **hanya diisi bila sel kosong** |
| `CATATAN` | nota e-Dawam terbaharu dalam tempoh itu (nota sulit dikecualikan) |
| `M1`..`M14` | **Diploma:** julat bacaan minggu itu, contoh `3-10` (muka surat paling awal dimulakan hingga paling jauh dihabiskan; satu muka surat ditulis sebagai satu nombor). **Ijazah:** markah Ujian Hafazan minggu itu |

Minggu 1 bermula pada hari pertama semester (`CT.sukatan.tarikhMula()`),
bukan minggu kalendar. Minggu di luar M1–M14 dilangkau.

**Jaminan skrip**

Skrip tidak pernah menambah, membuang atau menyusun semula baris, lajur atau
helaian; sel berformula sentiasa dilangkau; baris dicari melalui nombor matrik
jadi hantaran berulang mengemas kini baris yang sama dan tidak menghasilkan
pendua; hanya minggu yang benar-benar ada rekod ditulis. Murid yang tidak dapat
diletakkan dilaporkan balik kepada guru, bukan diletakkan secara teka.

**Cara memasang (sekali sahaja)**

1. Buka spreadsheet laporan → **Extensions → Apps Script**.
2. Padam kod contoh, tampal `tools/apps-script-edawam.gs`, Save.
3. **Deploy → New deployment → Web app**, dengan
   *Execute as* = **Me** dan *Who has access* = **Anyone with the link**.
4. Salin pautan yang berakhir dengan `/exec`, tampal ke dalam e-Dawam:
   tab Kehadiran → **Eksport ke Sheet** → **Pautan spreadsheet**.
5. Tekan **Uji sambungan** — ia memulangkan senarai nama helaian.

Dua tetapan di kepala fail `.gs` boleh diubah: `TULIS_CATATAN` dan
`TULIS_PROFIL_JIKA_KOSONG`.

**Peringatan Jumaat** — tab Kehadiran memaparkan satu notis pada hari Jumaat
jika data minggu itu belum dieksport. Ia hilang sebaik eksport dibuat dan
boleh ditutup untuk hari itu.

## 9. Ujian Hafazan (pelajar Ijazah)

Pelajar Ijazah mengikuti sukatan I'adah yang sama seperti sebelum ini, tetapi
dinilai dengan markah, bukan dengan muka surat dihantar. Borang dalam aplikasi
mengikut "Borang Ujian Hafazan I'adah Hifz Al-Quran":

- 14 minggu (M01–M14), dua soalan setiap minggu.
- **2.5 markah** setiap soalan → **5 markah** seminggu → **70 markah** semester.
- Setiap minggu: tarikh, juzuk, dan bagi setiap soalan — surah, ayat, markah.
- Surah dipilih daripada senarai penuh 114 surah (`js/surah.js`), bukan ditaip,
  supaya ejaan kekal sama. Bilangan ayat setiap surah disimpan bersama, jadi
  nombor ayat yang mustahil (contoh ayat 999 dalam Yasin) ditolak sebelum
  disimpan. Teks bukan nombor seperti "akhir surah" tetap diterima.
- Lajur MAQRA dalam borang kertas sengaja ditinggalkan: ia dibulatkan dengan
  tangan dan tidak digunakan dalam pengiraan markah.
- Juz dalam sukatan I'adah pelajar ditanda "· sukatan" dalam pemilih juzuk.

**Di mana:**

- Tab **Sukatan** → tapisan **Ijazah**. Tapisan ini menunjukkan Ujian Hafazan
  sahaja — carta baki sukatan tidak dipaparkan untuk Ijazah kerana ia bukan
  ukuran sebenar bagi program itu.
- Tab **Rekod** → kad pelajar Ijazah mempunyai butang **Ujian Hafazan**, dan
  borang **Kemas Kini** mempunyai kad Ujian Hafazan di atas sekali dengan
  butang *Simpan & buka Ujian Hafazan* (rekod disimpan dahulu, kerana lapisan
  hanya satu).

Tekan nama pelajar untuk membuka borang 14 minggunya. Satu minggu terbuka pada
satu masa.

**Muka surat hafazan bagi Ijazah** kekal boleh direkod, tetapi ia catatan
sampingan sahaja. Dalam borang Kemas Kini, medannya tersembunyi di sebalik
butang *Rekod muka surat (pilihan)*. Markah sebenar datang daripada ujian
mingguan.

**Simpanan:** kunci `ujian`, berbentuk
`{ muridId: { "1": { tarikh, juzuk, s1:{surah,ayat,markah}, s2:{...} } } }`.
Minggu yang kosong sepenuhnya tidak disimpan, jadi kiraan "minggu diisi"
sentiasa benar. Markah ini termasuk dalam fail sandaran dan dalam eksport CSV
**Markah ujian**.

## 10. Mula Semester Baharu

Satu-satunya tempat dalam aplikasi yang membuang data berkelompok. Tab Sukatan
→ **Mula Semester Baharu**. Tiga langkah dalam satu skrin:

1. **Sandaran** — muat turun fail sandaran, atau akui yang sudah ada. Butang
   reset kekal mati sehingga langkah ini selesai.
2. **Tarikh** — hari pertama dan hari terakhir semester baharu, dengan panjang
   semester dikira terus (contoh: 10/11/2026 – 12/02/2027 = 14 minggu, 95 hari).
3. **Apa yang dibuang** — kehadiran, rekod bacaan, markah ujian dan nota harian
   ditanda secara lalai; nota lain dan acara kalendar tidak. Setiap pilihan
   menunjukkan berapa banyak yang akan dibuang.

Perlindungan:

- **Senarai murid tidak pernah disentuh** di sini — nama, matrik, halaqah,
  program dan tahap semuanya kekal.
- **Titik undur disimpan sebelum apa-apa dibuang.** Jika titik undur itu gagal
  ditulis, reset dibatalkan sepenuhnya. Reset boleh dibatalkan melalui
  Tentang & Sandaran → *Batalkan pemulihan terakhir*.
- Butang reset memerlukan dua tekan, dan pengesahan itu luput selepas 5 saat.
- Peringatan eksport mingguan dimulakan semula supaya ia tidak mengira minggu
  semester lepas.

Tarikh lalai semester berada dalam `js/semester.js` (`LALAI_MULA`,
`LALAI_AKHIR`) dan `js/sukatan.js` (`TARIKH_MULA_LALAI`, `TARIKH_AKHIR_LALAI`).
Nilai lalai hanya digunakan pada peranti yang belum pernah menetapkan tarikh.

## 11. Amaran bar ketidakhadiran dan surat PDF

Peraturan program: pelajar yang tidak hadir **tanpa makluman** melebihi had
layak dikenakan tindakan penghalangan (bar). Had berada dalam `js/bar.js`:

| Program | Had |
|---|---|
| Diploma | 4 kali |
| Ijazah | 3 kali |

**Apa yang dikira.** Hanya ketidakhadiran yang guru tanda **"Tidak dimaklum"**.
Ketidakhadiran yang sebabnya belum ditanda langsung TIDAK dikira — medan yang
belum diisi bukan bukti bahawa murid tidak memaklumkan. Bilangan yang belum
ditanda itu ditunjukkan berasingan dalam kad amaran supaya guru boleh
menyemaknya dahulu.

**Di mana.** Tab **Murid**: lencana merah *"Layak dibar · N"* muncul pada kad
murid hanya apabila had sudah dilepasi, dan kad **Amaran ketidakhadiran**
muncul dalam profilnya dengan senarai tarikh dan butang
**Muat turun surat amaran (PDF)**. Di bawah had, kedua-duanya tidak wujud.

**Surat.** Satu format untuk semua pelajar; hanya nama penuh, nombor matrik,
tahap Hifz/I'adah, halaqah dan senarai tarikh yang berubah. Surat rasmi satu
muka surat, dengan ruang tandatangan guru halaqah.

Kepala surat ialah **logo rasmi UIS** (`assets/logo-uis.png`), bukan nama
universiti yang ditaip semula — logo itu sendiri sudah membawa nama dalam tiga
bahasa. Ia dibenamkan sebagai imej JPEG di tengah, diikuti satu garis mendatar.
Jika logo tidak dapat dimuat (fail tiada, atau kanvas tersekat kerana fail
dibuka terus dari cakera melalui `file:`), surat tetap dijana dengan kepala
teks sebagai ganti. Binaan satu fail membenamkan logo sebagai data URI, jadi
kepala logo berfungsi dalam kedua-dua binaan.

Jarak susun atur ditala supaya surat kekal **satu muka surat** sehingga lapan
tarikh ketidakhadiran.

**PDF.** `js/pdf.js` menulis fail PDF 1.4 terus, tanpa pustaka luar, supaya
penjanaan surat berfungsi sepenuhnya di luar talian. Ia menggunakan fon asas
Helvetica dan Helvetica-Bold yang wajib ada pada setiap pembaca PDF, jadi tiada
fon dibenamkan dan failnya kecil. Lebar setiap huruf diambil daripada jadual
metrik Helvetica rasmi, jadi pembalutan baris dan penengahan teks tepat.
Penjajaran dua lajur (contoh `Nama pelajar : Ali`) menggunakan jenis blok
`{ label, nilai }` yang melukis label dan nilai pada kedudukan x tetap — ruang
berganda tidak boleh digunakan kerana pembalut baris memisahkan teks pada
ruang putih.

Imej disokong melalui `CT.pdf.muatImej(sumber, lebarPiksel)`: imej dilukis
pada kanvas di atas latar putih, ditukar kepada JPEG, dan dibenamkan sebagai
XObject `/DCTDecode`. PDF menerima JPEG terus, jadi tiada pemampatan perlu
ditulis sendiri. Imej yang sama pada beberapa halaman hanya dibenamkan sekali.
Oleh kerana imej perlu dimuat dahulu, `CT.bar.muatTurun()` memulangkan Promise.

Hadnya: teks dan imej JPEG sahaja, huruf Latin sahaja, tiada jadual.

## 12. Reset kehadiran semester

Selain **Mula Semester Baharu** (seksyen 10) yang membuang beberapa jenis data
sekali gus, ada satu reset yang lebih sempit: tab **Kehadiran** →
*Jumlah tidak hadir sepanjang semester* → di bawah sekali,
**Reset kehadiran semester**.

Ia membuang `kehadiran` dan `hadirButiran` sahaja; rekod bacaan, markah ujian,
nota dan senarai murid tidak disentuh. Ia diletakkan di situ kerana di sinilah
guru melihat bahawa angka semester lepas masih tercampur. Rupanya sengaja
kabur (`.reset-kabur`, opacity 0.62) — ia bukan tindakan harian, dan butang
yang terang di hujung senarai menjemput tekanan yang tidak disengajakan.
Seperti reset yang lain, titik undur disimpan dahulu; jika ia gagal ditulis,
tiada apa yang dibuang.

## 13. Bahagian yang masih menggunakan data prototaip

- **Pasukan / jabatan** — senarai guru, peranan dan tahap akses disimpan pada
  peranti ini sahaja. "Guru aktif" menggantikan log masuk sebenar.
- **Perkongsian nota** — tanda "Dikongsi dengan jabatan" direkodkan tetapi
  tidak dihantar ke mana-mana pelayan.
- **Jemputan guru** — direkodkan sebagai status "Jemputan belum diterima";
  tiada e-mel dihantar.
- **Cuti umum** — senarai sandaran dalam `js/cuti.js` digunakan apabila
  penyegerakan gagal. Tarikh berasaskan kalendar Hijrah/Cina/Tamil ditanda
  *anggaran* sehingga disegerakkan, kerana ia tertakluk kepada pengumuman
  rasmi kerajaan.
- **Mushaf** — tiada kandungan Al-Quran disertakan. Guru memasukkan sendiri
  fail PDF setiap juz.
- **Murid contoh** — butang "Muat 5 murid contoh" hanya muncul apabila senarai
  murid kosong.

## 14. Langkah ke arah aplikasi sebenar (akaun + pangkalan data awan)

1. **Log masuk guru** — sambungkan pembekal identiti universiti (SSO/Google
   Workspace) atau e-mel + kata laluan. Ganti pemilih "Guru aktif" dalam tab
   Pasukan dengan sesi pengguna sebenar. Simpan rahsia melalui pemboleh ubah
   persekitaran, bukan dalam kod.
2. **Pangkalan data awan** — cadangan jadual:
   `guru`, `jabatan`, `murid`, `kehadiran(tarikh, murid_id, status)`,
   `rekod(tarikh, murid_id, juz, muka_mula, muka_habis)`,
   `nota(murid_id, tarikh, kategori, sulit, kongsi, penulis_id)`,
   `acara(tarikh, tajuk, jenis, masa)`.
   Kunci `(tarikh, murid_id)` sudah sama dengan struktur tempatan sekarang.
3. **Penyegerakan antara peranti** — kekalkan `js/store.js` sebagai satu-satunya
   lapisan data, tambah baris gilir "tulis luar talian" dan segerak apabila
   dalam talian (last-write-wins berdasarkan cap masa `dikemaskini`).
4. **Kawalan akses jabatan** — kuatkuasakan "Akses penuh / Boleh sunting /
   Boleh lihat" di pihak pelayan; nota sulit hanya boleh dibaca oleh penulis.
5. **Rekod audit** — log siapa mengubah rekod mana dan bila (guru_id, tindakan,
   tarikh rekod, cap masa).
6. **Eksport laporan** — jana CSV/PDF kehadiran bulanan dan kemajuan hafazan
   setiap murid.
7. **Perlindungan data murid** — HTTPS wajib, penyulitan semasa rehat, dasar
   simpanan data, dan kebenaran penjaga selaras PDPA Malaysia.

## 15. Nota penyelenggaraan

- Setiap kali fail aplikasi diubah, naikkan `VERSI` dalam `sw.js`
  (contoh: `classtrack-v1.0.0` → `classtrack-v1.0.1`) supaya cache lama
  digantikan pada peranti guru. Data guru tidak disentuh.
- Ikon aplikasi boleh dijana semula: `node tools/buat-ikon.mjs`.
- Fail pratonton satu fail dijana semula: `node tools/buat-satu-fail.mjs`.
- Penyegerakan cuti menggunakan API awam `date.nager.at` dan menapis cuti
  Persekutuan, Kuala Lumpur dan Selangor sahaja. Jika penyegerakan gagal,
  aplikasi terus menggunakan data luar talian.
