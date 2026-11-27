// User Manual RoadPulse versi Word (format laporan kampus).
// Pemakaian: node manual_word.js [../USERMANUAL_RoadPulse.docx]
// Gambar diambil dari img_word/ (screenshot web terbaru + ilustrasi HP) dan img/ (screenshot Django Admin).
const fs = require('fs');
const path = require('path');
const sizeOf = require('image-size');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, ImageRun,
  AlignmentType, LevelFormat, BorderStyle, Footer, PageNumber, TableOfContents, PageBreak, NumberFormat, VerticalAlign,
  SectionType,
} = require('docx');

const DIR = __dirname;
const OUT = path.resolve(process.argv[2] || path.join(DIR, '..', 'USERMANUAL_RoadPulse.docx'));
const IMG = (f) => path.join(DIR, f.startsWith('b0') ? 'img' : 'img_word', f);

// Hasil evaluasi model yang dipakai server (377 foto validasi)
const MODEL = { akurasi: '85,1', benar: '321', lubang: '76,5' };

const FONT = 'Times New Roman';
const CM = 567;
const PAGE = { w: 11906, h: 16838, left: 4 * CM, right: 3 * CM, top: 3 * CM, bottom: 3 * CM };
const CONTENT = PAGE.w - PAGE.left - PAGE.right;
const PX = Math.floor(CONTENT / 15);

// ── Penomoran gambar & tabel per bab ────────────────────────
let bab = 0, nGbr = 0, nTbl = 0;
const romawi = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// ── Helper paragraf ─────────────────────────────────────────
const runs = (text, base = {}) => String(text).split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g).filter(Boolean).map((p) => {
  if (p.startsWith('**')) return new TextRun({ text: p.slice(2, -2), bold: true, ...base });
  if (p.startsWith('_') && p.endsWith('_') && p.length > 2) return new TextRun({ text: p.slice(1, -1), italics: true, ...base });
  if (p.startsWith('`')) return new TextRun({ text: p.slice(1, -1), font: 'Courier New', size: 21, ...base });
  return new TextRun({ text: p, ...base });
});
const P = (text, opt = {}) => new Paragraph({
  children: runs(text), alignment: AlignmentType.JUSTIFIED,
  indent: opt.noIndent ? undefined : { firstLine: 720 },
  spacing: { after: 120, line: 360 }, ...opt.p,
});
const P0 = (text, opt = {}) => P(text, { ...opt, noIndent: true });

function BAB(judul) {
  bab += 1; nGbr = 0; nTbl = 0;
  return new Paragraph({
    heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, pageBreakBefore: bab > 1,
    children: [new TextRun(`BAB ${romawi[bab]} ${judul.toUpperCase()}`)],
  });
}
const SUB = (no, judul) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(`${no} ${judul}`)] });
const SUBSUB = (judul) => new Paragraph({ children: [new TextRun({ text: judul, bold: true })], spacing: { before: 160, after: 80, line: 360 }, keepNext: true });

let listId = 0;
const numbering = [{
  reference: 'bullet',
  levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
}];
function LANGKAH(items) {
  const ref = `l${++listId}`;
  numbering.push({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] });
  return items.flatMap((t) => (typeof t === 'object' && t.cmd ? PERINTAH(t.cmd)
    : [new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), alignment: AlignmentType.JUSTIFIED, spacing: { after: 60, line: 360 } })]));
}
function HURUF(items) {
  const ref = `h${++listId}`;
  numbering.push({ reference: ref, levels: [{ level: 0, format: LevelFormat.LOWER_LETTER, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] });
  return items.map((t) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), alignment: AlignmentType.JUSTIFIED, spacing: { after: 60, line: 360 } }));
}
const POIN = (items) => items.map((t) => new Paragraph({ numbering: { reference: 'bullet', level: 0 }, children: runs(t), alignment: AlignmentType.JUSTIFIED, spacing: { after: 60, line: 360 } }));

function PERINTAH(lines) {
  const ls = [].concat(lines);
  return ls.map((l, i) => new Paragraph({
    children: [new TextRun({ text: l, font: 'Courier New', size: 20 })],
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F2F2F2' },
    indent: { left: 720, right: 240 }, keepNext: i < ls.length - 1,
    spacing: { before: i === 0 ? 80 : 0, after: i === ls.length - 1 ? 160 : 0, line: 260 },
  }));
}

function imageRun(file, cm) {
  const data = fs.readFileSync(file);
  const { width, height } = sizeOf(data);
  const w = Math.round(Math.min((cm * CM) / 15, PX));
  return new ImageRun({ type: 'png', data, transformation: { width: w, height: Math.round((w * height) / width) } });
}
const keterangan = (teks) => new Paragraph({
  alignment: AlignmentType.CENTER, spacing: { before: 60, after: 240, line: 276 },
  children: [new TextRun({ text: `Gambar ${bab}.${++nGbr} `, bold: true }), new TextRun(teks)],
});
function GAMBAR(file, teks, cm = 14) {
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 0 }, children: [imageRun(IMG(file), cm)] }),
    keterangan(teks),
  ];
}
// Dua tampilan HP berdampingan
function GAMBAR_HP(pairs) {
  const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const w = Math.floor(CONTENT / pairs.length);
  return [new Table({
    width: { size: CONTENT, type: WidthType.DXA }, columnWidths: pairs.map(() => w),
    borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
    rows: [new TableRow({ cantSplit: true, children: pairs.map(([file, teks]) => new TableCell({
      width: { size: w, type: WidthType.DXA }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE },
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, children: [imageRun(IMG(file), 6.3)] }),
        keterangan(teks),
      ],
    })) })],
  }), new Paragraph({ children: [], spacing: { after: 60 } })];
}

function TABEL(judul, header, rows, ratios) {
  const widths = ratios.map((r) => Math.floor(CONTENT * r));
  widths[widths.length - 1] = CONTENT - widths.slice(0, -1).reduce((a, b) => a + b, 0);
  const b = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
  const cell = (t, i, head) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
    shading: head ? { type: ShadingType.CLEAR, color: 'auto', fill: 'D9D9D9' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: head ? AlignmentType.CENTER : AlignmentType.LEFT, children: runs(t, { size: 22, bold: head || undefined }), spacing: { after: 0, line: 276 } })],
  });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 80, line: 276 },
      children: [new TextRun({ text: `Tabel ${bab}.${++nTbl} `, bold: true }), new TextRun(judul)] }),
    new Table({
      width: { size: CONTENT, type: WidthType.DXA }, columnWidths: widths,
      borders: { top: b, bottom: b, left: b, right: b, insideHorizontal: b, insideVertical: b },
      rows: [new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, i, true)) }),
        ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, i, false)) }))],
    }),
    new Paragraph({ children: [], spacing: { after: 120 } }),
  ];
}

// Masalah dan penyelesaian (Bab VI)
function MASALAH(no, judul, gejala, penyebab, solusi) {
  return [
    SUB(no, judul),
    P0(`**Gejala:** ${gejala}`),
    P0(`**Penyebab:** ${penyebab}`),
    P0('**Cara mengatasi:**'),
    ...(Array.isArray(solusi) ? LANGKAH(solusi) : [P0(solusi)]),
  ];
}

// ════════════════════════════════════════════════════════════
// HALAMAN DEPAN
// ════════════════════════════════════════════════════════════
const C = (text, size = 24, bold = false, after = 0) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after, line: 300 }, children: [new TextRun({ text, size, bold })] });
const sampul = [
  C('USER MANUAL', 32, true, 120),
  C('APLIKASI ROADPULSE', 32, true, 240),
  C('Sistem Klasifikasi Kerusakan Jalan Berbasis Kecerdasan Buatan', 26, false, 0),
  C('di Kota Bandar Lampung', 26, false, 1400),
  C('Disusun untuk memenuhi tugas mata kuliah Pemrograman Internet', 24, false, 1200),
  C('Disusun oleh:', 24, true, 120),
  C('Kelompok 12', 24, false, 80),
  C('Bagas Aryaputra', 24), C('Dito Gilang Permadi', 24), C('Laika Apriyadi', 24), C('M. Davin Rahadian', 24, false, 600),
  C('Dosen Pengampu:', 24, true, 120),
  C('Ir. Nurul Qomariyah, S.Kom., M.Kom.', 24), C('Dian Ayu Afifah, S.Si., M.Sc.', 24, false, 1600),
  C('PROGRAM STUDI TEKNOLOGI REKAYASA INTERNET', 24, true),
  C('JURUSAN TEKNOLOGI INFORMASI', 24, true),
  C('POLITEKNIK NEGERI LAMPUNG', 24, true),
  C('2026', 24, true),
];

const judulDepan = (t) => new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { after: 360 }, children: [new TextRun({ text: t, bold: true, size: 28 })] });

const kataPengantar = [
  judulDepan('KATA PENGANTAR'),
  P('Puji syukur kami panjatkan ke hadirat Tuhan Yang Maha Esa karena atas rahmat-Nya kami dapat menyelesaikan User Manual Aplikasi RoadPulse ini. Buku panduan ini disusun sebagai bagian dari tugas mata kuliah Pemrograman Internet di Program Studi Teknologi Rekayasa Internet, Politeknik Negeri Lampung.'),
  P('RoadPulse adalah aplikasi yang kami buat untuk membantu memantau kondisi permukaan jalan di Kota Bandar Lampung. Pengguna cukup memotret atau mengunggah foto jalan, lalu sistem akan mengenali apakah jalan tersebut retak, berlubang, mengalami erosi permukaan, atau masih dalam kondisi normal. RoadPulse kini sudah dapat diakses secara daring melalui alamat https://roadpulse.iet-polinela.my.id. Manual ini menjelaskan cara mengakses aplikasi, cara memakai dashboard web dan aplikasi mobile, cara mengelola data sebagai administrator, serta cara mengatasi masalah yang sering muncul.'),
  P('Kami mengucapkan terima kasih kepada Ibu Ir. Nurul Qomariyah, S.Kom., M.Kom. dan Ibu Dian Ayu Afifah, S.Si., M.Sc. selaku dosen pengampu yang telah membimbing kami selama pengerjaan proyek ini, serta kepada semua pihak yang telah membantu.'),
  P('Kami menyadari bahwa aplikasi dan manual ini masih memiliki kekurangan. Oleh karena itu, kritik dan saran yang membangun sangat kami harapkan untuk perbaikan ke depannya. Semoga manual ini bermanfaat bagi siapa pun yang menggunakan RoadPulse.'),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 480, after: 0, line: 360 }, children: [new TextRun('Bandar Lampung, 27 November 2026')] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 960, line: 360 }, children: [new TextRun('Kelompok 12')] }),
];

const daftarIsi = [
  judulDepan('DAFTAR ISI'),
  new TableOfContents('Daftar Isi', { hyperlink: true, headingStyleRange: '1-2' }),
];

// ════════════════════════════════════════════════════════════
// ISI
// ════════════════════════════════════════════════════════════
const isi = [];
const add = (...xs) => xs.flat().forEach((x) => isi.push(x));

// ── BAB I ──
add(
  BAB('Pendahuluan'),
  SUB('1.1', 'Latar Belakang'),
  P('Jalan yang rusak dapat membahayakan pengendara dan memperlambat aktivitas masyarakat. Selama ini pendataan kerusakan jalan umumnya masih dilakukan secara manual, yaitu petugas datang ke lokasi, mencatat jenis kerusakan, lalu merekapnya. Cara ini memakan waktu dan hasilnya sering tidak seragam karena bergantung pada penilaian masing-masing petugas.'),
  P('Berdasarkan masalah tersebut, kami membuat RoadPulse, yaitu aplikasi yang dapat mengenali jenis kerusakan jalan secara otomatis dari sebuah foto. Petugas cukup memotret permukaan jalan, kemudian sistem akan menentukan jenis kerusakannya dan menyimpan hasilnya beserta waktu dan lokasi pengambilan foto. Data yang terkumpul dapat dilihat dalam bentuk statistik, peta, dan riwayat inspeksi.'),
  SUB('1.2', 'Tujuan Penulisan'),
  P('Manual ini disusun dengan tujuan sebagai berikut:'),
  ...HURUF([
    'Menjelaskan cara mengakses aplikasi RoadPulse yang sudah dipasang di server melalui komputer maupun HP.',
    'Memandu pengguna dalam memakai dashboard web dan aplikasi mobile RoadPulse.',
    'Memandu administrator dalam mengelola data inspeksi dan akun pengguna.',
    'Memberikan cara mengatasi masalah yang sering terjadi saat aplikasi digunakan.',
  ]),
  SUB('1.3', 'Gambaran Umum Aplikasi'),
  P('RoadPulse terdiri dari tiga bagian yang saling terhubung. Bagian pertama adalah **server** (backend) yang dibuat dengan Django dan sudah dipasang di server Politeknik Negeri Lampung dengan alamat `https://roadpulse.iet-polinela.my.id`. Server ini menerima foto, menjalankan model kecerdasan buatan, dan menyimpan hasilnya ke database. Bagian kedua adalah **dashboard web** yang dibuka melalui browser di komputer. Bagian ketiga adalah **aplikasi mobile** yang dipasang di HP dan dipakai petugas saat berada di lapangan.'),
  P('Setiap foto yang dikirim akan dikelompokkan ke dalam salah satu dari empat kelas berikut.'),
  ...TABEL('Kelas kerusakan jalan pada RoadPulse', ['Kelas', 'Nama di aplikasi', 'Keterangan'], [
    ['Crack', 'Retakan', 'Permukaan jalan retak memanjang atau bercabang. Perlu perbaikan.'],
    ['Pothole', 'Lubang', 'Terdapat lubang pada permukaan jalan. Perlu perbaikan.'],
    ['Surface Erosion', 'Erosi permukaan', 'Lapisan atas jalan terkikis atau mengelupas. Perlu dipantau.'],
    ['Normal', 'Normal', 'Permukaan jalan dalam kondisi baik.'],
  ], [0.22, 0.25, 0.53]),
  P(`Untuk mengenali kelas tersebut, RoadPulse memakai model MobileNetV2 yang dilatih dengan 1.882 foto jalan. Pada pengujian dengan 377 foto yang tidak dipakai saat pelatihan, model menebak dengan benar ${MODEL.benar} foto atau sekitar ${MODEL.akurasi}%. Karena hasilnya tidak selalu tepat, aplikasi juga menampilkan **tingkat keyakinan** untuk setiap hasil. Jika tingkat keyakinan di bawah 50%, aplikasi akan menyarankan agar foto diambil ulang.`),
  SUB('1.4', 'Pengguna Aplikasi'),
  P('Pengguna RoadPulse dibagi menjadi tiga jenis sesuai hak aksesnya. Seluruh data inspeksi hanya dapat dilihat dan dikirim setelah pengguna masuk dengan akunnya.'),
  ...TABEL('Jenis pengguna RoadPulse', ['Pengguna', 'Hak akses'], [
    ['Pengunjung', 'Siapa saja yang membuka alamat RoadPulse tetapi belum masuk. Hanya dapat membuka halaman masuk, membuat akun melalui menu Daftar, dan membaca Kebijakan Privasi.'],
    ['Pengguna terdaftar', 'Memiliki akun dan dapat masuk ke dashboard web maupun aplikasi mobile untuk mengunggah foto, melihat statistik, peta, riwayat, mencari dan mengekspor laporan, serta mengatur foto profil dan tema. Akun dapat dibuat sendiri melalui menu Daftar dan selalu berperan **Pengguna**.'],
    ['Administrator', 'Memiliki semua hak pengguna terdaftar, ditambah menu **Pengguna** di dashboard, tombol **Kelola**, dan halaman admin untuk mengubah atau menghapus data inspeksi serta mengelola akun.'],
  ], [0.28, 0.72]),
  P('Nama, foto profil, dan peran (role) yang tampil di dashboard maupun aplikasi mobile selalu diambil dari akun yang sedang masuk melalui server. Akun yang baru mendaftar tidak pernah ditampilkan sebagai Administrator, dan menu administrator juga diperiksa oleh server sehingga tidak dapat dibuka oleh akun biasa.'),
);

// ── BAB II ──
add(
  BAB('Cara Mengakses Aplikasi'),
  P('RoadPulse sudah dipasang (_deploy_) di server Politeknik Negeri Lampung sehingga dapat dipakai langsung melalui internet. Pengguna tidak perlu memasang program apa pun dan tidak perlu menyalakan laptop tim pengembang. Cukup buka alamat RoadPulse di browser, buat akun, lalu masuk. Bab ini menjelaskan alamat yang dipakai, perangkat yang dibutuhkan, dan langkah membuka RoadPulse dari komputer maupun HP.'),
  SUB('2.1', 'Alamat Aplikasi'),
  P('Alamat resmi RoadPulse adalah **https://roadpulse.iet-polinela.my.id**. Seluruh bagian aplikasi berada di bawah alamat tersebut seperti pada tabel berikut.'),
  ...TABEL('Alamat halaman RoadPulse', ['Halaman', 'Alamat', 'Dipakai oleh'], [
    ['Dashboard web', '`https://roadpulse.iet-polinela.my.id`', 'Semua pengguna'],
    ['Halaman masuk dan daftar', '`https://roadpulse.iet-polinela.my.id/login.html`', 'Semua pengguna'],
    ['Kebijakan Privasi', '`https://roadpulse.iet-polinela.my.id/privacy/`', 'Semua pengguna'],
    ['Halaman admin', '`https://roadpulse.iet-polinela.my.id/admin/`', 'Administrator'],
    ['Dokumentasi API', '`https://roadpulse.iet-polinela.my.id/api/docs/`', 'Pengembang'],
    ['Cek kesehatan server', '`https://roadpulse.iet-polinela.my.id/healthz/`', 'Pengembang'],
  ], [0.27, 0.5, 0.23]),
  P('Alamat diketik lengkap dengan awalan `https://`. Awalan ini menandakan bahwa koneksi ke RoadPulse terenkripsi, sehingga username, kata sandi, dan foto yang dikirim tidak dapat dibaca pihak lain. Jika alamat diketik tanpa `https://`, browser akan otomatis dialihkan ke versi aman.'),
  SUB('2.2', 'Kebutuhan Perangkat'),
  P('Karena RoadPulse sudah berjalan di server, kebutuhan di sisi pengguna sangat sederhana.'),
  ...TABEL('Kebutuhan perangkat pengguna', ['Perangkat', 'Kebutuhan'], [
    ['Komputer atau laptop', 'Sistem operasi apa pun (Windows, macOS, atau Linux) dengan browser modern, misalnya Google Chrome, Microsoft Edge, Mozilla Firefox, atau Safari.'],
    ['HP', 'HP Android atau iPhone dengan browser Chrome atau Safari. Untuk memotret jalan beserta lokasinya, HP perlu kamera dan GPS yang aktif.'],
    ['Aplikasi mobile', '**Android:** pasang APK RoadPulse 1.0.0 dari tautan resmi (tanpa Expo Go). **iPhone:** aplikasi **Expo Go** versi terbaru (mendukung Expo SDK 58) yang **wajib diunduh** dari App Store (lihat subbab 4.1).'],
    ['Jaringan', 'Koneksi internet (Wi-Fi atau data seluler). Komputer, HP, dan server tidak perlu berada di jaringan yang sama.'],
    ['Akun', 'Akun RoadPulse yang dibuat sendiri melalui menu Daftar (lihat subbab 3.1). Satu akun dapat dipakai di web maupun aplikasi mobile.'],
  ], [0.25, 0.75]),
  SUB('2.3', 'Membuka RoadPulse di Komputer'),
  ...LANGKAH([
    'Buka browser di komputer, misalnya Google Chrome.',
    'Ketik alamat `https://roadpulse.iet-polinela.my.id` pada kolom alamat di bagian atas browser, lalu tekan **Enter**.',
    'Halaman masuk RoadPulse akan tampil. Jika belum memiliki akun, klik tab **Daftar** dan ikuti subbab 3.1. Jika sudah memiliki akun, isi username dan kata sandi lalu klik **Masuk** (subbab 3.2).',
    'Setelah berhasil masuk, dashboard RoadPulse akan tampil dan siap dipakai.',
    'Agar mudah dibuka kembali, simpan alamat tersebut sebagai _bookmark_ dengan menekan **Ctrl + D** (Windows) atau **Cmd + D** (macOS).',
  ]),
  P('Di bawah formulir masuk terdapat kotak **Cara mengakses & memakai RoadPulse**. Klik kotak tersebut untuk menampilkan ringkasan cara akses, alamat resmi beserta tombol **Salin**, dan langkah singkat memakai aplikasi. Kotak ini dapat dibagikan kepada pengguna baru sebagai panduan cepat.'),
  ...GAMBAR('web_akses.png', 'Halaman masuk dengan panduan cara akses', 8),
  SUB('2.4', 'Membuka RoadPulse di HP'),
  P('Ada dua cara memakai RoadPulse di HP. **Cara pertama** cocok untuk semua pengguna dan tidak memerlukan pemasangan aplikasi. **Cara kedua** memakai aplikasi mobile RoadPulse yang saat ini masih dijalankan melalui Expo Go, sehingga lebih cocok untuk tim pengembang atau demo.'),
  SUBSUB('Cara pertama: melalui browser HP (disarankan)'),
  ...LANGKAH([
    'Buka **Chrome** (Android) atau **Safari** (iPhone).',
    'Ketik alamat `https://roadpulse.iet-polinela.my.id`, lalu buka.',
    'Daftar atau masuk dengan akun RoadPulse. Tampilan dashboard otomatis menyesuaikan dengan layar HP.',
    'Agar RoadPulse muncul seperti aplikasi di layar HP, ketuk menu browser (tiga titik pada Chrome atau tombol **Bagikan** pada Safari), lalu pilih **Tambahkan ke Layar Utama** (_Add to Home Screen_).',
    'Saat mengetuk area unggah foto di menu **Deteksi jalan**, kamera belakang HP akan terbuka untuk memotret jalan secara langsung. Izinkan akses kamera dan lokasi saat diminta agar lokasi foto ikut tercatat.',
  ]),
  SUBSUB('Cara kedua: melalui aplikasi mobile RoadPulse'),
  P('Aplikasi mobile RoadPulse sudah terhubung ke server `https://roadpulse.iet-polinela.my.id`, sehingga akun, foto, dan hasil analisis sama dengan yang ada di dashboard web. Saat ini aplikasi belum diterbitkan di Play Store maupun App Store, sehingga pengguna **Android** memasang file **APK** dari tautan resmi, sedangkan pengguna **iPhone** **wajib mengunduh aplikasi Expo Go** dari App Store lalu memindai kode QR yang dibagikan tim pengembang. Langkah lengkapnya dijelaskan pada subbab 4.1. Di halaman masuk aplikasi juga tersedia kotak **Cara memakai RoadPulse** yang berisi alamat versi web dan langkah singkat penggunaan.'),
  SUB('2.5', 'Hal yang Perlu Diperhatikan'),
  ...POIN([
    'Seluruh data inspeksi hanya dapat dilihat setelah masuk dengan akun. Tanpa masuk, pengguna hanya dapat membuka halaman masuk, halaman daftar, dan Kebijakan Privasi.',
    'Data tersimpan di server, bukan di perangkat. Foto yang diunggah dari HP langsung terlihat di dashboard web, begitu juga sebaliknya.',
    'Jangan memberikan kata sandi kepada orang lain. Selalu klik **Keluar** setelah memakai RoadPulse di komputer umum atau komputer milik orang lain.',
    'Jika tampilan terlihat belum berubah setelah ada pembaruan aplikasi, muat ulang halaman dengan menekan **Ctrl + Shift + R** (Windows) atau **Cmd + Shift + R** (macOS).',
    'Setiap akun dibatasi paling banyak 120 unggahan foto per jam agar server tetap lancar dipakai bersama.',
  ]),
  SUB('2.6', 'Informasi Server (Khusus Tim Pengembang)'),
  P('Bagian ini hanya untuk tim pengembang yang merawat server. Pengguna biasa dapat melewati subbab ini. RoadPulse berjalan di server kampus dengan Docker. Data akun dan inspeksi disimpan di database PostgreSQL di dalam server, sedangkan foto disimpan di penyimpanan server. Database tidak dapat dibuka langsung dari internet.'),
  ...TABEL('Komponen RoadPulse di server', ['Komponen', 'Keterangan'], [
    ['Alamat', '`https://roadpulse.iet-polinela.my.id` (HTTPS melalui Cloudflare)'],
    ['Folder aplikasi', '`/home/roadpulse/RoadPulse`, perintah Docker dijalankan dari folder `deploy/`'],
    ['Layanan', '`roadpulse-backend-1` (Django + model AI), `roadpulse-db-1` (PostgreSQL 16), `roadpulse-web-1` (dashboard web). Semuanya menyala otomatis setelah server dinyalakan ulang.'],
    ['Akses server', 'SSH dengan user `roadpulse` memakai SSH key laptop tim. Alamat IP server tercantum di Laporan Deploy RoadPulse.'],
  ], [0.25, 0.75]),
  P('Perintah perawatan yang sering dipakai dijalankan di server, di dalam folder `~/RoadPulse/deploy`.'),
  ...TABEL('Perintah perawatan server', ['Keperluan', 'Perintah'], [
    ['Memasang pembaruan kode', '`cd ~/RoadPulse && git pull && cd deploy && sudo docker compose -f docker-compose.nginx.yml up -d --build`'],
    ['Melihat status layanan', '`sudo docker compose -f docker-compose.nginx.yml ps`'],
    ['Melihat log server', '`sudo docker compose -f docker-compose.nginx.yml logs --tail=100 backend`'],
    ['Backup database', '`sudo docker compose -f docker-compose.nginx.yml exec -T db pg_dump -U roadpulse roadpulse > ~/backup-$(date +%F).sql`'],
  ], [0.3, 0.7]),
  P('**Jangan pernah** menjalankan perintah `docker compose down -v` karena perintah tersebut menghapus seluruh database dan foto. Panduan pemasangan lengkap tersedia di file `deploy/README.md` pada repository.'),
  SUB('2.7', 'Menjalankan Versi Lokal (Khusus Pengembang)'),
  P('Untuk mengembangkan atau menguji fitur baru tanpa mengganggu server, RoadPulse tetap dapat dijalankan di laptop. Versi lokal memakai database terpisah, sehingga data di laptop tidak sama dengan data di server.'),
  ...LANGKAH([
    'Pasang Python 3.11, Node.js versi 20 atau lebih baru, dan PostgreSQL 18. Buat database `Roadpulse_db`, lalu isi pengaturan database di file `backend/.env` (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`).',
    'Pasang paket server dan aplikasi mobile dengan perintah berikut. Langkah ini cukup dilakukan satu kali.',
    { cmd: ['cd ~/RoadPulse/backend', 'python3.11 -m venv venv311', 'venv311/bin/pip install -r requirements.txt', 'venv311/bin/python manage.py migrate', 'cd ../mobile && npm install'] },
    'Jalankan seluruh layanan dengan perintah berikut. Dashboard lokal dapat dibuka di `http://localhost:3000` dan halaman admin lokal di `http://localhost:8000/admin/`.',
    { cmd: ['cd ~/RoadPulse', './start.sh'] },
    'Tekan **Ctrl + C** pada terminal untuk mematikan seluruh layanan lokal.',
  ]),
  P('Perintah `./start.sh` mengubah alamat server aplikasi mobile di file `mobile/.env.local` menjadi alamat IP laptop. Setelah selesai menguji secara lokal, kembalikan isinya menjadi `EXPO_PUBLIC_API_URL=https://roadpulse.iet-polinela.my.id` agar aplikasi mobile kembali memakai server kampus.'),
);

// ── BAB III ──
add(
  BAB('Panduan Dashboard Web'),
  P('Dashboard web dipakai untuk mengunggah foto dan memantau seluruh data inspeksi. Dashboard dibuka melalui alamat `https://roadpulse.iet-polinela.my.id` dari browser komputer maupun HP. Bab ini menjelaskan setiap fitur dashboard secara berurutan.'),
  SUB('3.1', 'Membuat Akun'),
  P('Pengguna yang belum memiliki akun dapat mendaftar sendiri dengan langkah berikut.'),
  ...LANGKAH([
    'Buka alamat `https://roadpulse.iet-polinela.my.id` di browser. Halaman masuk akan tampil secara otomatis.',
    'Klik tab **Daftar** di bagian atas formulir.',
    'Isi **Username** dengan 3 sampai 30 karakter. Username hanya boleh berisi huruf, angka, titik, dan garis bawah.',
    'Isi **Kata sandi** minimal 8 karakter. Sebaiknya gabungkan huruf besar, huruf kecil, dan angka. Kata sandi yang terlalu umum atau hanya berisi angka akan ditolak.',
    'Ketik ulang kata sandi pada kolom **Ulangi kata sandi** sampai muncul tulisan "Kata sandi cocok".',
    'Klik tombol **Daftar & masuk**. Jika berhasil, akun langsung dibuat dan halaman berpindah ke dashboard.',
  ]),
  ...GAMBAR('web_daftar.png', 'Formulir daftar akun baru', 9),
  P('Jika username sudah dipakai orang lain, akan muncul pesan "Username sudah dipakai. Coba yang lain." di bawah kolom username. Pendaftaran juga dibatasi paling banyak 5 kali dalam satu jam dari perangkat yang sama untuk mencegah pembuatan akun palsu secara massal.'),
  SUB('3.2', 'Masuk ke Dashboard'),
  ...LANGKAH([
    'Buka alamat `https://roadpulse.iet-polinela.my.id` di browser. Halaman masuk akan tampil secara otomatis.',
    'Isi **Username** dan **Kata sandi**. Klik ikon mata untuk menampilkan atau menyembunyikan kata sandi.',
    'Klik tombol **Masuk**. Selama proses berlangsung, tombol berubah menjadi "Memproses...".',
    'Jika berhasil, halaman akan berpindah ke dashboard.',
  ]),
  ...GAMBAR('web_masuk.png', 'Halaman masuk dashboard web'),
  P('Jika username atau kata sandi salah, akan muncul pesan "Username atau kata sandi salah". Setelah 10 kali gagal dalam satu menit, server akan menolak percobaan berikutnya untuk sementara dengan pesan "Terlalu banyak percobaan. Coba lagi dalam ... detik."'),
  SUB('3.3', 'Tampilan Dashboard'),
  P('Setelah masuk, dashboard tampil dalam sebuah bingkai besar dengan **sidebar** hijau tua di sebelah kiri. Sidebar berisi ikon menu **Ringkasan**, **Deteksi Jalan**, **Peta**, **Riwayat**, **Manajemen Laporan**, dan **Pengaturan**. Arahkan kursor ke ikon untuk melihat nama menunya. Menu **Pengguna** hanya muncul untuk akun administrator. Di bagian bawah sidebar terdapat foto profil atau inisial nama, peran akun, dan tombol **Keluar**.'),
  P('Di bagian atas setiap halaman terdapat judul besar beserta penjelasan singkat, penanda status server, tombol tema (matahari, bulan, dan monitor), tombol pengaturan, serta tombol **+ Buat Laporan**. Di bawah judul terdapat deretan tombol membulat (_navigation pills_) untuk berpindah sub-halaman atau menyaring data.'),
  ...GAMBAR('web_beranda.png', 'Halaman Ringkasan dashboard web'),
  P('Penanda "API terhubung" berarti dashboard berhasil terhubung ke server. Jika yang muncul adalah "API tidak terhubung", berarti perangkat tidak dapat menjangkau server, misalnya karena internet terputus. Penyelesaiannya dapat dilihat pada Bab VI.'),
  SUB('3.4', 'Mengunggah dan Menganalisis Foto'),
  ...LANGKAH([
    'Klik menu **Deteksi Jalan**, tombol **+ Buat Laporan**, atau tombol **Mulai deteksi** pada kartu Road Intelligence.',
    'Klik area unggah untuk memilih foto, atau seret foto ke area tersebut. Foto harus berformat JPEG atau PNG dengan ukuran paling besar 10 MB.',
    'Setelah foto dipilih, pratinjau foto akan tampil bersama **Waktu foto** dan **Lokasi foto**. Waktu dan lokasi dibaca dari data foto jika tersedia.',
    'Jika lokasi belum terbaca, klik tombol **Ambil lokasi GPS**. Izinkan browser mengakses lokasi saat diminta. Nama jalan akan dicari otomatis.',
    'Klik tombol **Analisis foto** dan tunggu beberapa saat sampai proses selesai.',
  ]),
  ...GAMBAR('web_unggah.png', 'Foto jalan yang siap dianalisis beserta lokasinya'),
  SUB('3.5', 'Membaca Hasil Analisis'),
  P('Setelah analisis selesai, hasil akan tampil pada kartu **Hasil Klasifikasi** di sebelah kanan. Kartu ini berisi nama kelas kerusakan, tingkat keyakinan, waktu foto, waktu analisis, dan lokasi foto. Klik **Lihat peta** untuk membuka lokasi foto di OpenStreetMap.'),
  ...GAMBAR('web_hasil.png', 'Contoh hasil klasifikasi foto berlubang'),
  P('Tingkat keyakinan menunjukkan seberapa yakin sistem terhadap hasil tebakannya. Jika nilainya di bawah 50%, akan muncul peringatan "Hasil kurang yakin, sebaiknya foto ulang". Dalam kondisi ini, ambil foto lebih dekat ke permukaan jalan, pastikan cahaya cukup terang, foto tidak buram, dan bagian yang rusak berada di tengah foto. Setiap hasil analisis otomatis tersimpan dan langsung masuk ke statistik, peta, dan riwayat.'),
  SUB('3.6', 'Melihat Ringkasan dan Statistik'),
  P('Halaman **Ringkasan** bagian **Overview** menampilkan kartu **Road Intelligence** yang berisi sapaan, jumlah laporan yang memiliki lokasi GPS, rata-rata keyakinan AI, dan jumlah laporan tujuh hari terakhir. Di sebelahnya terdapat kartu **Total Laporan**, **Jalan Berlubang**, **Retakan Jalan**, dan **Erosi Permukaan**. Setiap kartu menunjukkan jumlah laporan, perubahan dibandingkan minggu lalu, dan porsinya dari seluruh laporan.'),
  P('Di sisi kanan terdapat kartu akses cepat **Laporan Terbaru**, **Lokasi Kerusakan**, **Perlu Dicek Ulang**, **Aktivitas Terbaru**, dan **Kualitas Data**. Klik salah satu kartu untuk langsung membuka halaman yang dimaksud. Kartu **Perlu Dicek Ulang** membuka daftar laporan yang tingkat keyakinannya di bawah 50%.'),
  P('Di bagian bawah terdapat grafik **Statistik Pemantauan Jalan**. Pilih **Per tanggal** untuk melihat jumlah laporan rusak dan normal setiap hari, atau **Per kategori** untuk membandingkan jumlah setiap jenis kerusakan. Periode grafik dapat diubah menjadi 7, 14, 30, atau 90 hari. Arahkan kursor ke batang grafik untuk melihat angkanya.'),
  ...GAMBAR('web_statistik.png', 'Grafik Statistik Pemantauan Jalan'),
  P('Tombol **Kerusakan Jalan**, **Lokasi**, **Aktivitas**, dan **Kualitas Data** di bawah judul menampilkan rincian lain, yaitu komposisi kerusakan dalam bentuk diagram donat, lokasi dengan laporan terbanyak, sepuluh laporan terakhir, dan kelengkapan data GPS. Status penanganan laporan (sudah diverifikasi atau sudah diperbaiki) belum dicatat oleh sistem sehingga belum ditampilkan.'),
  ...GAMBAR('web_kerusakan.png', 'Komposisi dan rincian kerusakan jalan per kategori'),
  SUB('3.7', 'Melihat Peta Lokasi'),
  P('Menu **Peta** menampilkan titik-titik lokasi foto yang memiliki data GPS. Warna titik menunjukkan jenis kerusakan, yaitu oranye untuk lubang, merah untuk retakan, ungu untuk erosi permukaan, dan hijau untuk jalan normal. Gunakan tombol di bawah judul untuk menampilkan satu jenis kerusakan saja. Klik salah satu titik untuk melihat kelas, lokasi, waktu foto, serta tautan **Lihat detail** dan **Buka peta**.'),
  ...GAMBAR('web_peta.png', 'Peta lokasi foto inspeksi'),
  SUB('3.8', 'Melihat Riwayat'),
  P('Menu **Riwayat** menampilkan laporan dalam bentuk galeri foto, sepuluh laporan per halaman. Setiap kartu berisi foto, jenis kerusakan, tingkat keyakinan, lokasi, dan waktu analisis. Tingkat keyakinan di bawah 50% ditandai dengan warna kuning. Gunakan tombol di bawah judul untuk menyaring jenis kerusakan, dan tombol **Sebelumnya** serta **Berikutnya** untuk berpindah halaman. Klik salah satu kartu untuk membuka detail laporan.'),
  ...GAMBAR('web_riwayat.png', 'Galeri riwayat laporan'),
  SUB('3.9', 'Manajemen Laporan dan Mengunduh CSV'),
  P('Menu **Manajemen Laporan** menampilkan seluruh laporan dalam bentuk tabel dan dipakai untuk mencari serta mengekspor data.'),
  ...LANGKAH([
    'Ketik nama jalan atau daerah pada kotak pencarian.',
    'Isi tanggal **Dari** dan **Sampai** untuk membatasi waktu analisis, dan pilih **Keyakinan AI** bila hanya ingin melihat laporan yang perlu dicek ulang.',
    'Gunakan tombol jenis kerusakan di bawah judul untuk menyaring kategori. Klik **Atur ulang** untuk menghapus semua filter.',
    'Klik **Detail** pada salah satu baris untuk melihat laporan secara lengkap.',
    'Klik **Unduh CSV** untuk mengunduh file `roadpulse-laporan.csv`. File ini berisi semua laporan yang sesuai dengan filter yang sedang aktif dan dapat dibuka menggunakan Microsoft Excel.',
  ]),
  ...GAMBAR('web_laporan.png', 'Manajemen Laporan dengan filter jalan berlubang'),
  SUB('3.10', 'Pengaturan dan Foto Profil'),
  P('Klik menu **Pengaturan** atau foto profil di bagian bawah sidebar. Halaman ini menampilkan foto profil, nama, username, peran akun, tanggal pendaftaran, daftar hak akses akun, preferensi tampilan, dan alamat server.'),
  ...LANGKAH([
    'Untuk memasang foto profil, klik ikon kamera pada foto atau tulisan **Ganti foto**, lalu pilih foto berformat JPEG atau PNG dengan ukuran paling besar 5 MB.',
    'Foto akan dipotong menjadi persegi dan langsung tampil di sidebar. Data lokasi yang tersimpan di dalam foto otomatis dihapus oleh server.',
    'Untuk menghapus foto, klik **Hapus foto** lalu konfirmasi. Avatar akan kembali menampilkan inisial nama.',
  ]),
  ...GAMBAR('web_pengaturan.png', 'Halaman Pengaturan akun'),
  SUB('3.11', 'Tema Gelap dan Latar Bergerak'),
  P('RoadPulse menyediakan tiga pilihan tema, yaitu **Terang**, **Gelap**, dan **Sistem**. Pilihan Sistem mengikuti pengaturan tema perangkat. Tema dapat dipilih melalui tombol matahari, bulan, dan monitor di bagian atas halaman, di halaman masuk, atau di Pengaturan. Pilihan tema tetap tersimpan setelah halaman dimuat ulang maupun setelah keluar dan masuk kembali.'),
  ...GAMBAR('web_gelap.png', 'Dashboard dengan tema Gelap'),
  P('Pada bagian **Preferensi Tampilan** di halaman Pengaturan juga terdapat pilihan **Latar bergerak**. Pilihan **Video jalan** menampilkan video lalu lintas kota di belakang dashboard, **Gradien** menampilkan warna hijau yang bergerak perlahan, dan **Diam** menampilkan latar tanpa gerakan. Jika koneksi internet lambat, sebaiknya pilih Gradien atau Diam.'),
  SUB('3.12', 'Keluar'),
  P('Klik ikon **Keluar** di bagian bawah sidebar atau tombol **Keluar dari akun** di halaman Pengaturan. Sesi login dicabut di server dan halaman kembali ke halaman masuk. Jika sesi berakhir, misalnya karena akun keluar dari perangkat lain, dashboard juga otomatis kembali ke halaman masuk.'),
);

// ── BAB IV ──
add(
  BAB('Panduan Aplikasi Mobile'),
  P('Aplikasi mobile dipakai petugas di lapangan untuk memotret jalan secara langsung. Aplikasi ini terhubung ke server `https://roadpulse.iet-polinela.my.id`, sehingga hasil foto dari HP tersimpan di server yang sama dan langsung terlihat juga di dashboard web. Pengguna yang hanya ingin memakai RoadPulse di HP tanpa memasang aplikasi dapat membuka versi web melalui browser HP (subbab 2.4). Gambar pada bab ini adalah tangkapan layar asli aplikasi yang diambil dengan data dan akun demo, sehingga nama akun dan jumlah laporan dapat berbeda dengan server kampus.'),
  SUB('4.1', 'Memasang Aplikasi (APK Android / Expo Go iPhone)'),
  P('Aplikasi mobile RoadPulse belum diterbitkan di Play Store maupun App Store. Pengguna **Android** cukup memasang file **APK** dari tautan resmi, tanpa Expo Go dan tanpa laptop tim pengembang. Pengguna **iPhone** tidak dapat memasang APK, sehingga **wajib mengunduh Expo Go** terlebih dahulu.'),
  SUBSUB('a. Android: mengunduh dan memasang APK'),
  ...GAMBAR('qr_apk.png', 'QR unduhan APK RoadPulse untuk Android', 5),
  P('Tautan APK: `https://expo.dev/accounts/oraqle10/projects/roadpulse/builds/06480517-dcd4-4136-a189-c8cb87bbb075` (versi 1.0.0, Expo SDK 58, dibuat 27 November 2026).'),
  ...LANGKAH([
    'Di HP Android, pindai QR di atas dengan kamera atau buka tautannya di Chrome. Halaman expo.dev menampilkan **Android internal distribution build**.',
    'Ketuk **Install**, lalu unduh file APK.',
    'Buka file APK dari notifikasi unduhan. Jika muncul peringatan, buka **Setelan** dan aktifkan **Izinkan dari sumber ini** (_Instal aplikasi tidak dikenal_) untuk Chrome atau pengelola file, lalu kembali dan ketuk **Instal**.',
    'Jika Google Play Protect menampilkan peringatan, pilih **Tetap instal**. APK ini dibuat oleh tim pengembang dan belum terdaftar di Play Store.',
    'Buka **RoadPulse** dari layar utama, pastikan penanda kanan atas menunjukkan **Online**, lalu masuk atau daftar (subbab 4.2).',
  ]),
  P('Bagian b sampai d berikut khusus untuk pengguna **iPhone** yang memakai **Expo Go**. Expo Go gratis, tidak perlu membuat akun Expo, dan tidak memerlukan izin pemasangan dari sumber tidak dikenal. Kode aplikasi dimuat dari laptop tim pengembang, sedangkan data, akun, dan proses analisis foto tetap diambil dari server kampus.'),
  SUBSUB('b. iPhone: mengunduh dan memasang Expo Go'),
  ...TABEL('Tempat mengunduh Expo Go', ['HP', 'Toko aplikasi', 'Cara menemukan'], [
    ['Android', 'Google Play Store', 'Cari **Expo Go** atau buka `play.google.com/store/apps/details?id=host.exp.exponent`'],
    ['iPhone/iPad', 'App Store', 'Cari **Expo Go** atau buka `apps.apple.com/app/expo-go/id982107779`'],
  ], [0.2, 0.25, 0.55]),
  ...LANGKAH([
    'Buka **Play Store** (Android) atau **App Store** (iPhone), cari **Expo Go**, pastikan pengembangnya **650 Industries, Inc.** (Expo), lalu ketuk **Instal** atau **Dapatkan**.',
    'Jika Expo Go sudah pernah terpasang, ketuk **Perbarui** (_Update_). Aplikasi RoadPulse memakai Expo SDK 58, sehingga Expo Go versi lama akan menampilkan pesan "Project is incompatible with this version of Expo Go".',
    'Buka Expo Go satu kali sampai halaman utamanya tampil. Jika muncul ajakan **Log in** atau **Sign up**, lewati saja karena akun Expo tidak diperlukan.',
  ]),
  SUBSUB('c. iPhone: membuka RoadPulse melalui Expo Go'),
  ...LANGKAH([
    'Ikuti sesi uji aplikasi mobile yang dijadwalkan bersama tim pengembang. Pada sesi ini tim pengembang membagikan **kode QR** atau tautan berawalan `exp://` melalui grup WA atau layar presentasi. Di luar sesi tersebut, kode QR tidak aktif, sehingga RoadPulse dipakai melalui browser HP.',
    'Pada **Android**, buka Expo Go lalu ketuk **Scan QR code** dan arahkan kamera ke kode QR. Pada **iPhone**, buka aplikasi **Kamera** bawaan, arahkan ke kode QR, lalu ketuk tulisan **Open in Expo Go** yang muncul.',
    'Jika kode QR tidak dapat dipindai, salin tautan `exp://...` dari tim pengembang, buka Expo Go, tempelkan pada kolom **Enter URL manually**, lalu ketuk **Connect**.',
    'Tunggu proses memuat aplikasi selesai. Pada pemakaian pertama, proses ini dapat memakan waktu sekitar satu menit.',
    'Pastikan penanda di pojok kanan atas halaman masuk menunjukkan **Online**. Artinya aplikasi sudah terhubung ke server kampus.',
    'Saat fitur dipakai, HP meminta izin **Kamera** (wajib untuk memotret), **Foto/Galeri** (untuk memilih foto), dan **Lokasi** (opsional, untuk titik peta). Pilih **Izinkan** atau **Saat aplikasi digunakan**.',
    'Untuk membuka kembali pada sesi yang sama, buka Expo Go lalu ketuk **RoadPulse** pada daftar **Recently opened**.',
  ]),
  SUBSUB('d. Menyiapkan kode QR Expo Go (khusus tim pengembang)'),
  ...LANGKAH([
    'Di laptop tim pengembang, pastikan file `mobile/.env.local` berisi alamat server kampus berikut.',
    { cmd: 'EXPO_PUBLIC_API_URL=https://roadpulse.iet-polinela.my.id' },
    'Jalankan perintah berikut di laptop. Pilihan `--tunnel` membuat HP dapat membuka aplikasi walaupun tidak berada di jaringan Wi-Fi yang sama dengan laptop.',
    { cmd: ['cd ~/RoadPulse/mobile', 'npx expo start --tunnel'] },
    'Tunggu sampai kode QR muncul di terminal, lalu bagikan kode QR tersebut atau tautan `exp://` di bawahnya kepada tester. Biarkan laptop tetap menyala selama sesi uji berlangsung.',
  ]),
  P('Jika HP dan laptop berada di jaringan Wi-Fi yang sama, perintah `npx expo start` tanpa `--tunnel` juga dapat dipakai dan biasanya lebih cepat. Pengguna Android tidak memerlukan langkah ini karena sudah memakai APK (bagian a).'),
  SUB('4.2', 'Daftar dan Masuk'),
  P('Saat pertama kali dibuka, aplikasi menampilkan halaman **Masuk**. Di pojok kanan atas terdapat penanda status server (Online atau Offline) dan tombol pengaturan.'),
  ...LANGKAH([
    'Jika sudah memiliki akun, isi **Username** dan **Kata sandi**, lalu ketuk **Masuk**.',
    'Jika belum memiliki akun, ketuk tab **Daftar**. Akun yang sudah dibuat di dashboard web juga dapat langsung dipakai. Isi username, kata sandi, dan ulangi kata sandi, lalu ketuk **Daftar & masuk**. Aturan pengisiannya sama dengan pendaftaran di web (subbab 3.1).',
    'Setelah berhasil masuk, aplikasi menampilkan halaman Beranda dan akan mengingat akun tersebut.',
  ]),
  ...GAMBAR_HP([['hp_0.png', 'Halaman masuk'], ['hp_1.png', 'Halaman daftar akun']]),
  SUB('4.3', 'Beranda dan Navigasi'),
  P('Di bagian bawah layar terdapat menu **Beranda**, **Ringkasan**, **Foto**, **Riwayat**, dan **Profil**. Tombol **Foto** berbentuk bulat di tengah dan dipakai untuk mendeteksi jalan. Halaman Beranda menampilkan sapaan dengan nama pengguna, peta interaktif yang berisi titik laporan berwarna sesuai jenis kerusakan, beserta jumlah setiap jenis kerusakan. Ketuk salah satu titik untuk melihat detail laporan.'),
  P('Di bawah peta terdapat kartu **Lokasi Anda** yang menampilkan nama tempat, status GPS, dan jumlah laporan dalam radius 1 km. Jika halaman digulir ke bawah, akan terlihat tombol **Deteksi kerusakan jalan**, ringkasan singkat, dan tiga laporan terbaru. Tarik layar ke bawah untuk memperbarui data.'),
  ...GAMBAR_HP([['hp_2.png', 'Beranda dengan peta'], ['hp_3.png', 'Beranda bagian bawah']]),
  SUB('4.4', 'Mendeteksi Jalan'),
  ...LANGKAH([
    'Ketuk tombol **Foto** di tengah menu bawah. Akan muncul dua pilihan, yaitu **Ambil foto dengan kamera** dan **Pilih dari galeri**.',
    'Jika memilih kamera, izinkan akses kamera dan lokasi, arahkan kamera ke permukaan jalan sampai penanda di pojok kanan atas menunjukkan **GPS terkunci**, lalu ketuk tombol bulat untuk memotret. Foto langsung dianalisis.',
    'Jika memilih galeri, pilih foto jalan dari HP. Pratinjau foto akan tampil. Lokasi dan waktu dibaca dari data foto jika tersedia. Ketuk **Analisis foto** untuk memulai.',
    'Tunggu tulisan "AI sedang menganalisis..." sampai hasil muncul.',
  ]),
  ...GAMBAR_HP([['hp_8.png', 'Pilihan kamera atau galeri'], ['hp_4.png', 'Pratinjau foto dari galeri']]),
  SUB('4.5', 'Hasil Deteksi'),
  P('Halaman Hasil deteksi menampilkan jenis kerusakan, tingkat keparahan (perlu perbaikan, perlu dipantau, atau kondisi baik), _confidence score_ (tingkat keyakinan), nomor laporan yang tersimpan, lokasi, koordinat, dan waktu foto. Jika tingkat keyakinan di bawah 50%, akan muncul saran untuk memotret ulang. Ketuk **Riwayat** untuk melihat seluruh laporan, atau **Foto lagi** dan **Pilih foto lain** untuk mendeteksi foto berikutnya.'),
  ...GAMBAR_HP([['hp_5.png', 'Hasil deteksi'], ['hp_11.png', 'Detail laporan dari riwayat']]),
  SUB('4.6', 'Ringkasan dan Riwayat'),
  P('Menu **Ringkasan** menampilkan total laporan, jumlah jalan rusak dan normal, kartu setiap jenis kerusakan, diagram donat komposisi, grafik batang per kategori, grafik perkembangan laporan 14 hari terakhir, dan kualitas data. Ketuk bagian diagram atau kolom grafik untuk melihat angkanya.'),
  P('Menu **Riwayat** menampilkan daftar seluruh laporan. Ketik nama jalan atau daerah pada kotak pencarian, ketuk jenis kerusakan untuk menyaring, atau ketuk tombol filter untuk memilih tanggal analisis (hari ini, 7 hari, atau 30 hari) dan status hasil AI. Pencarian dan filter dilakukan pada seluruh data di server. Ketuk **Muat lebih banyak** untuk menampilkan data berikutnya, dan ketuk salah satu laporan untuk melihat detailnya.'),
  ...GAMBAR_HP([['hp_6.png', 'Menu Ringkasan'], ['hp_7.png', 'Menu Riwayat dengan filter']]),
  SUB('4.7', 'Profil dan Pengaturan'),
  P('Ketuk menu **Profil** atau foto profil di pojok kanan atas untuk membuka halaman Profil. Halaman ini berisi beberapa bagian berikut.'),
  ...POIN([
    '**Foto profil**, ketuk foto untuk memilih dari galeri, mengambil foto baru, atau menghapus foto. Foto yang sama juga tampil di dashboard web.',
    '**Akun**, menampilkan username, email jika ada, peran akun dari server, dan tanggal pendaftaran.',
    '**Pengaturan aplikasi**, untuk memilih tema Sistem, Terang, atau Gelap, melihat status dan mengubah alamat server melalui **Server & koneksi**, membuka versi web, dan membaca Kebijakan Privasi.',
    '**Keluar dari akun**, untuk keluar setelah mengonfirmasi pertanyaan "Keluar dari akun?".',
  ]),
  P('Alamat server resmi adalah `https://roadpulse.iet-polinela.my.id` dan biasanya tidak perlu diubah. Jika alamat pernah diganti, buka **Server & koneksi**, ketuk **Pakai server resmi**, lalu **Simpan & hubungkan**.'),
  ...GAMBAR_HP([['hp_9.png', 'Halaman Profil'], ['hp_10.png', 'Beranda dengan tema Gelap']]),
);

// ── BAB V ──
add(
  BAB('Panduan Administrator'),
  P('Administrator mengelola data melalui halaman admin bawaan Django. Halaman ini hanya dapat dibuka oleh akun yang memiliki status staff atau superuser. Akun biasa yang dibuat melalui menu Daftar tidak dapat masuk ke halaman ini.'),
  SUB('5.1', 'Membuat Akun Administrator'),
  P('Akun administrator dibuat oleh tim pengembang langsung di server kampus. Masuk ke server melalui SSH, lalu jalankan perintah berikut. Isi username, email (boleh dikosongkan), dan kata sandi saat diminta.'),
  ...PERINTAH(['ssh roadpulse@IP-SERVER', 'cd ~/RoadPulse/deploy', 'sudo docker compose -f docker-compose.nginx.yml exec backend python manage.py createsuperuser']),
  P('Ganti `IP-SERVER` dengan alamat IP server kampus yang tercantum di Laporan Deploy RoadPulse. Cara lain yang lebih mudah, administrator yang sudah ada dapat memberikan status admin kepada akun lain melalui menu **Users** (subbab 5.4).'),
  SUB('5.2', 'Masuk ke Halaman Admin'),
  ...LANGKAH([
    'Buka alamat `https://roadpulse.iet-polinela.my.id/admin/`, atau pada dashboard web klik **Buka panel admin** di halaman Pengaturan.',
    'Isi username dan kata sandi akun administrator, lalu klik **Log in**.',
    'Halaman utama admin akan menampilkan menu **Inspection records** untuk data inspeksi, **Tokens** untuk token login, serta **Users** dan **Groups** untuk akun pengguna.',
  ]),
  ...GAMBAR('b05_admin_index.png', 'Halaman utama admin', 12),
  SUB('5.3', 'Mengubah atau Menghapus Data Inspeksi'),
  P('Halaman admin merupakan satu-satunya tempat untuk mengoreksi hasil analisis yang salah. Langkah-langkahnya sebagai berikut.'),
  ...LANGKAH([
    'Klik menu **Inspection records**. Daftar seluruh inspeksi akan tampil.',
    'Klik data yang ingin diubah.',
    'Ubah isian yang diperlukan, misalnya **Class label** jika jenis kerusakan yang ditebak sistem tidak sesuai.',
    'Klik **Save** untuk menyimpan perubahan, atau klik **Delete** untuk menghapus data tersebut.',
  ]),
  ...GAMBAR('b06_admin_records.png', 'Daftar data inspeksi pada halaman admin', 14),
  ...GAMBAR('b07_admin_edit.png', 'Formulir ubah data inspeksi', 14),
  SUB('5.4', 'Mengelola Akun Pengguna'),
  P('Melalui menu **Users**, administrator dapat melihat daftar akun, mengganti kata sandi pengguna yang lupa, menonaktifkan akun, atau memberikan status staff kepada pengguna lain. Untuk memberikan akses admin, buka akun yang dimaksud, centang pilihan **Staff status**, lalu klik **Save**.'),
  SUB('5.5', 'Menu Pengguna di Dashboard'),
  P('Akun administrator memiliki menu tambahan **Pengguna** di sidebar dashboard web. Halaman ini menampilkan daftar akun beserta peran, email, tanggal daftar, dan status akun. Gunakan tombol **Semua**, **Administrator**, atau **Pengguna** untuk menyaring daftar. Tombol **Kelola** membuka akun tersebut di halaman admin.'),
  ...GAMBAR('web_pengguna.png', 'Menu Pengguna khusus administrator'),
  P('Di halaman **Manajemen Laporan** dan jendela detail laporan, administrator juga melihat tombol **Kelola** untuk langsung membuka formulir ubah data inspeksi di halaman admin. Akun biasa tidak dapat membuka menu Pengguna. Jika alamat menu tersebut dibuka secara manual, server menolak permintaan dan halaman menampilkan pesan "Akses khusus administrator".'),
);

// ── BAB VI ──
add(
  BAB('Masalah yang Sering Terjadi'),
  P('Bab ini berisi beberapa masalah yang mungkin ditemui saat memakai RoadPulse, beserta cara mengatasinya.'),
  ...MASALAH('6.1', 'Halaman RoadPulse Tidak Dapat Dibuka',
    'Browser menampilkan pesan "This site can\'t be reached", "Situs tidak dapat dijangkau", atau halaman terus memuat tanpa hasil.',
    'Perangkat tidak terhubung ke internet, alamat salah ketik, atau server sedang dalam perawatan.',
    [
      'Pastikan perangkat terhubung ke internet, misalnya dengan membuka situs lain.',
      'Periksa penulisan alamat. Alamat yang benar adalah `https://roadpulse.iet-polinela.my.id`.',
      'Buka `https://roadpulse.iet-polinela.my.id/healthz/`. Jika muncul tulisan `"status": "ok"`, server berjalan normal dan masalah ada pada koneksi atau browser.',
      'Jika halaman cek kesehatan juga tidak terbuka, kemungkinan server sedang dirawat. Coba lagi beberapa saat kemudian atau hubungi tim pengembang.',
    ]),
  ...MASALAH('6.2', 'Status "API tidak terhubung" atau "Offline"',
    'Dashboard web menampilkan "API tidak terhubung", atau aplikasi mobile menampilkan status Offline di pojok kanan atas.',
    'Koneksi internet terputus, atau aplikasi mobile memakai alamat server yang salah.',
    [
      'Periksa koneksi internet, lalu muat ulang halaman atau tarik layar aplikasi ke bawah.',
      'Pada aplikasi mobile, buka **Pengaturan**, ketuk **Pakai server resmi**, lalu **Simpan & hubungkan**. Pastikan alamatnya `https://roadpulse.iet-polinela.my.id`.',
      'Jangan memakai alamat IP laptop (misalnya `http://192.168.x.x:8000`) kecuali sedang menguji versi lokal.',
    ]),
  ...MASALAH('6.3', 'Tampilan Belum Berubah setelah Pembaruan',
    'Fitur atau perbaikan baru belum terlihat, padahal tim pengembang sudah memperbarui aplikasi.',
    'Browser atau Cloudflare masih menyimpan tampilan lama (cache).',
    'Muat ulang halaman dengan menekan **Ctrl + Shift + R** (Windows) atau **Cmd + Shift + R** (macOS). Di HP, tutup tab browser lalu buka kembali alamat RoadPulse.'),
  ...MASALAH('6.4', 'Tidak Bisa Masuk',
    'Muncul pesan "Username atau kata sandi salah" atau "Terlalu banyak percobaan. Coba lagi dalam ... detik."',
    'Username atau kata sandi tidak sesuai, atau sudah terlalu sering gagal masuk dalam waktu singkat.',
    'Periksa kembali penulisan username dan kata sandi, termasuk huruf besar dan kecil. Jika muncul pesan terlalu banyak percobaan, tunggu sesuai waktu yang disebutkan. Jika lupa kata sandi, minta administrator menggantinya melalui halaman admin.'),
  ...MASALAH('6.5', 'Foto Ditolak',
    'Muncul pesan "Pilih file gambar JPEG atau PNG.", "Ukuran foto maksimal 10 MB.", atau pesan bahwa batas unggahan tercapai.',
    'Format atau ukuran foto tidak sesuai ketentuan, atau akun sudah mengunggah lebih dari 120 foto dalam satu jam.',
    'Gunakan foto berformat JPEG atau PNG dengan ukuran tidak lebih dari 10 MB. Foto dengan ukuran terlalu besar dapat diperkecil terlebih dahulu. Jika batas unggahan tercapai, tunggu beberapa saat lalu coba lagi.'),
  ...MASALAH('6.6', 'Peta atau Lokasi Tidak Muncul',
    'Peta kosong, muncul tulisan "Access blocked", atau lokasi foto tertulis "GPS belum tersedia".',
    'Perangkat tidak terhubung ke internet, browser masih memakai tampilan lama, atau izin lokasi tidak diberikan.',
    'Pastikan perangkat terhubung ke internet karena peta diambil dari OpenStreetMap. Muat ulang halaman dengan **Ctrl + Shift + R**. Izinkan akses lokasi pada browser atau HP. Foto tetap dapat dianalisis tanpa lokasi, tetapi tidak akan muncul di peta.'),
  ...MASALAH('6.7', 'Expo Go Menampilkan "Could not connect to development server"',
    'Layar merah muncul di HP dengan tulisan "Could not connect to development server".',
    'Expo di laptop tim pengembang sedang mati, atau HP dan laptop tidak berada di jaringan yang sama saat memakai `npx expo start` tanpa `--tunnel`.',
    [
      'Jalankan kembali `npx expo start --tunnel` di laptop (subbab 4.1).',
      'Tutup Expo Go sepenuhnya di HP, lalu buka kembali dan pindai ulang kode QR.',
      'Tester: hubungi tim pengembang di grup WA untuk meminta kode QR baru, karena kode QR hanya aktif selama sesi uji.',
      'Sambil menunggu, RoadPulse tetap dapat dipakai melalui browser HP di alamat `https://roadpulse.iet-polinela.my.id`.',
    ]),
  ...MASALAH('6.8', 'Expo Go Menampilkan "Project is incompatible with this version of Expo Go"',
    'Setelah memindai kode QR, Expo Go menampilkan pesan bahwa proyek tidak cocok dengan versi Expo Go.',
    'Expo Go yang terpasang di HP adalah versi lama yang belum mendukung Expo SDK 58.',
    [
      'Buka Play Store atau App Store, cari **Expo Go**, lalu ketuk **Perbarui**.',
      'Buka kembali Expo Go dan pindai ulang kode QR.',
    ]),
  ...MASALAH('6.9', 'Peran Akun Tertulis "Tidak terbaca"',
    'Halaman Pengaturan atau Profil menampilkan "Data akun belum terbaca" dan peran "Tidak terbaca".',
    'Server belum diperbarui ke versi terbaru, atau server belum siap saat aplikasi dibuka.',
    [
      'Ketuk **Coba lagi** pada aplikasi mobile, atau muat ulang halaman web.',
      'Pada aplikasi mobile, pastikan **Server & koneksi** memakai `https://roadpulse.iet-polinela.my.id`.',
      'Jika pesan menyebutkan server belum diperbarui, minta tim pengembang memasang pembaruan terbaru di server (subbab 2.6).',
    ]),
  ...MASALAH('6.10', 'Dashboard Terasa Berat atau Video Latar Tidak Muncul',
    'Dashboard terasa lambat saat dibuka, atau latar video tidak tampil.',
    'Video latar berukuran cukup besar sehingga membutuhkan waktu untuk diunduh pada koneksi lambat, atau perangkat meminta animasi minimal.',
    'Buka **Pengaturan**, lalu pada bagian **Latar bergerak** pilih **Gradien** atau **Diam**. Pilihan ini tersimpan di browser dan dashboard tetap dapat dipakai seperti biasa.'),
  ...MASALAH('6.11', 'Server Bermasalah (Khusus Tim Pengembang)',
    'Halaman `/healthz/` tidak terbuka atau menampilkan `"database": false`, atau analisis foto selalu gagal.',
    'Salah satu layanan Docker di server berhenti, database belum siap, atau file model AI tidak ditemukan.',
    [
      'Masuk ke server melalui SSH, lalu buka folder `~/RoadPulse/deploy`.',
      'Periksa status layanan dengan `sudo docker compose -f docker-compose.nginx.yml ps`. Semua layanan harus berstatus Up atau healthy.',
      'Lihat penyebabnya dengan `sudo docker compose -f docker-compose.nginx.yml logs --tail=100 backend`.',
      'Nyalakan ulang layanan dengan `sudo docker compose -f docker-compose.nginx.yml up -d`. Jangan memakai `down -v`.',
    ]),
);

// ── BAB VII ──
add(
  BAB('Penutup'),
  SUB('7.1', 'Kesimpulan'),
  P('RoadPulse dapat membantu pendataan kondisi jalan di Kota Bandar Lampung dengan cara yang lebih cepat. Aplikasi sudah dipasang di server kampus dan dapat diakses siapa saja melalui alamat `https://roadpulse.iet-polinela.my.id` dari komputer maupun HP. Pengguna cukup memotret atau mengunggah foto jalan, kemudian sistem akan mengenali jenis kerusakannya dan menyimpan hasilnya beserta waktu dan lokasi. Data yang terkumpul dapat dipantau melalui statistik, grafik, peta, riwayat, dan file CSV, baik dari dashboard web maupun dari aplikasi mobile. Tampilan baru dengan menu samping, pilihan tema terang dan gelap, foto profil, serta pencarian laporan membuat aplikasi lebih mudah dipakai, sedangkan peran setiap akun selalu ditentukan oleh server.'),
  SUB('7.2', 'Saran'),
  P('Beberapa hal yang dapat dikembangkan pada RoadPulse ke depannya adalah sebagai berikut.'),
  ...HURUF([
    'Menambah jumlah foto jalan berlubang dalam berbagai kondisi, seperti saat basah, berlumpur, atau malam hari, agar ketepatan model meningkat.',
    'APK Android sudah dibuat dengan EAS Build (27 November 2026). Langkah berikutnya adalah membuat build AAB (`eas build -p android --profile production`) untuk diterbitkan di Play Store, serta build iOS agar pengguna iPhone tidak lagi memerlukan Expo Go.',
    'Menambahkan status tindak lanjut laporan, misalnya baru, sudah diperiksa, dan sudah diperbaiki, serta mencatat akun pelapor pada setiap laporan.',
    'Menguji aplikasi mobile secara langsung di lapangan dengan beberapa jenis HP.',
  ]),
);

// ════════════════════════════════════════════════════════════
const footer = (fmt) => new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT] })] })] });
const pageProps = (fmt, start) => ({
  page: {
    size: { width: PAGE.w, height: PAGE.h },
    margin: { top: PAGE.top, bottom: PAGE.bottom, left: PAGE.left, right: PAGE.right },
    pageNumbers: { start, formatType: fmt },
  },
});

const doc = new Document({
  creator: 'Kelompok 12', title: 'User Manual Aplikasi RoadPulse',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 360 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 28, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 240, after: 120, line: 360 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: numbering },
  sections: [
    { properties: { ...pageProps(NumberFormat.LOWER_ROMAN, 1), titlePage: true }, footers: { default: footer(), first: new Footer({ children: [] }) },
      children: [...sampul, ...kataPengantar, ...daftarIsi] },
    { properties: { ...pageProps(NumberFormat.DECIMAL, 1), type: SectionType.NEXT_PAGE }, footers: { default: footer() }, children: isi },
  ],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log('DOCX:', OUT); });
