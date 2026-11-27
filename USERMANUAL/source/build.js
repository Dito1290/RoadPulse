// Membangun manual.html untuk User Manual RoadPulse. Jalankan: node build.js [toc.json]
const fs = require('fs');
const path = require('path');
const D = require('./diagrams');

const tocPages = fs.existsSync(process.argv[2] || '') ? JSON.parse(fs.readFileSync(process.argv[2])) : {};
let fig = 0, tab = 0;
const toc = [];

const h1 = (id, t) => { toc.push([1, id, t]); return `<h1 id="${id}"><span class="h-mark">${t.split(' ')[0]}</span> ${t.split(' ').slice(1).join(' ')}</h1>`; };
const h2 = (id, t) => { toc.push([2, id, t]); return `<h2 id="${id}">${t}</h2>`; };
const figure = (src, cap, { w = '100%', cls = '' } = {}) => `<figure class="${cls}"><img src="img_print/${src.replace(/\.png$/, '.jpg')}" style="width:${w}"><figcaption><b>Gambar ${++fig}.</b> ${cap}</figcaption></figure>`;
const diagram = (svg, cap, { cls = '' } = {}) => `<figure class="diagram ${cls}">${svg}<figcaption><b>Gambar ${++fig}.</b> ${cap}</figcaption></figure>`;
const table = (cap, head, rows, { cls = '', widths } = {}) => `<table class="${cls}"><caption><b>Tabel ${++tab}.</b> ${cap}</caption>
  ${widths ? `<colgroup>${widths.map((w) => `<col style="width:${w}">`).join('')}</colgroup>` : ''}
  <thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const kv = (cap, rows) => table(cap, ['Komponen', 'Informasi'], rows, { cls: 'kv', widths: ['26%', '74%'] });
const steps = (arr) => `<ol class="steps">${arr.map((s) => `<li>${s}</li>`).join('')}</ol>`;
const note = (t, kind = 'info') => `<div class="note ${kind}">${t}</div>`;
const code = (t) => `<code>${t}</code>`;
const badge = (t, k) => `<span class="badge ${k}">${t}</span>`;

// ── Happy path card (10 komponen wajib) ──
function happy(id, name, o) {
  toc.push([2, id, `${o.code} · ${name}`]);
  return `<section class="hp" id="${id}"><h2>${o.code} · ${name}</h2>
  <table class="kv hp-table"><colgroup><col style="width:22%"><col style="width:78%"></colgroup><tbody>
  <tr><td>1. Nama fitur</td><td>${name}</td></tr>
  <tr><td>2. Tujuan</td><td>${o.goal}</td></tr>
  <tr><td>3. Pra-syarat</td><td>${o.pre}</td></tr>
  <tr><td>4. Aktor</td><td>${o.actor}</td></tr>
  <tr><td>5. Langkah</td><td>${steps(o.steps)}</td></tr>
  <tr><td>6. Input</td><td>${o.input}</td></tr>
  <tr><td>7. Proses sistem</td><td>${o.process}</td></tr>
  <tr><td>8. Output</td><td>${o.output}</td></tr>
  <tr><td>9. Kondisi berhasil</td><td>${o.success}</td></tr>
  <tr><td>10. Bukti</td><td>${o.proof}</td></tr>
  </tbody></table></section>`;
}

// ── Unhappy path card (6 komponen wajib) ──
function unhappy(code, title, o) {
  return `<div class="uh"><div class="uh-title">${code} · ${title}</div>
  <table class="kv uh-table"><colgroup><col style="width:22%"><col style="width:78%"></colgroup><tbody>
  <tr><td>Kondisi pemicu</td><td>${o.trigger}</td></tr>
  <tr><td>Penyebab</td><td>${o.cause}</td></tr>
  <tr><td>Validasi</td><td>${o.check}</td></tr>
  <tr><td>Respons sistem</td><td>${o.response}</td></tr>
  <tr><td>Pesan error</td><td>${o.message}</td></tr>
  <tr><td>Solusi pengguna</td><td>${o.fix}</td></tr></tbody></table></div>`;
}

// ── Tester note row ──
const tn = (feat, status, proof, impact, notes, scen) => [`<b>${feat}</b>`, status, proof, impact, notes, scen];
const tnTable = (cap, rows) => table(cap, ['Fitur', 'Status', 'Bukti teknis', 'Dampak bagi pengguna', 'Catatan tester', 'Skenario uji'], rows, { cls: 'tn', widths: ['13%', '9%', '22%', '17%', '20%', '19%'] });

const S = {
  ok: badge('Complete', 'ok'), part: badge('Partial', 'warn'), no: badge('Not implemented', 'no'),
  pend: badge('Integration pending', 'pend'), issue: badge('Known issue', 'no'),
};

const body = [];

// ═══════════ COVER ═══════════
body.push(`<section class="cover">
  <div class="cover-grid"></div>
  <div class="cover-top"><div class="rp">RP</div><div><div class="cover-brand">RoadPulse</div><div class="cover-city">BANDAR LAMPUNG · SMART ROAD MONITORING</div></div></div>
  <div class="cover-main">
    <div class="cover-kicker">Dokumentasi Pengguna</div>
    <div class="cover-title">USER MANUAL</div>
    <div class="cover-sub">Sistem Klasifikasi Kerusakan Jalan Berbasis Artificial Intelligence</div>
    <p class="cover-desc">RoadPulse menerima foto permukaan jalan dari dashboard web atau aplikasi mobile, mengklasifikasikannya ke dalam empat kelas (<i>Crack, Pothole, Surface Erosion, Normal</i>) dengan model MobileNetV2, lalu menyimpan hasil beserta lokasi GPS untuk ditampilkan sebagai statistik, peta, dan riwayat inspeksi.</p>
  </div>
  <div class="cover-meta">
    <div><div class="cm-h">Disusun oleh · Kelompok 12</div>Bagas Aryaputra<br>Dito Gilang Permadi<br>Laika Apriyadi<br>M. Davin Rahadian</div>
    <div><div class="cm-h">Dosen pengampu</div>Ir. Nurul Qomariyah, S.Kom., M.Kom.<br>Dian Ayu Afifah, S.Si., M.Sc.<div class="cm-h" style="margin-top:10px">Mata kuliah</div>Pemrograman Internet</div>
    <div><div class="cm-h">Institusi</div>Teknologi Rekayasa Internet<br>Jurusan Teknologi Informasi<br>Politeknik Negeri Lampung<div class="cm-h" style="margin-top:10px">Dokumen</div>Versi 1.5 · 27 November 2026<div class="cm-h" style="margin-top:10px">Alamat aplikasi</div>roadpulse.iet-polinela.my.id</div>
  </div>
</section>`);

// ═══════════ INFORMASI DOKUMEN ═══════════
body.push(`<section class="page">${h1('info', 'Informasi Dokumen')}
${table('Identitas dokumen', ['Atribut', 'Keterangan'], [
  ['Nama aplikasi', 'RoadPulse – Sistem Klasifikasi Kerusakan Jalan Berbasis AI'],
  ['Jenis dokumen', 'User Manual (panduan pengguna, alur sistem, penanganan error, catatan pengujian)'],
  ['Versi dokumen', '<b>1.5 — 27 November 2026</b> (APK Android hasil EAS Build beserta QR unduhan; panduan tester untuk <b>mengunduh dan memasang Expo Go</b> di iPhone dan membuka aplikasi mobile lewat QR dari Developer, penanganan masalah Expo Go, status pembaruan v1.4 yang sudah online di server kampus). Versi 1.4 — 16 November 2026 (tampilan baru dashboard web: sidebar, navigation pills, bento grid, grafik per periode, Manajemen Laporan, menu Pengguna khusus admin, Pengaturan dengan foto profil, mode Terang/Gelap/Sistem, latar video bergerak; identitas & role dari server; aplikasi mobile baru dengan tombol Foto di tengah navigasi, upload dari galeri, filter riwayat di server, halaman Profil dan foto profil; semua tangkapan layar diambil ulang). Versi 1.3 — 13 November 2026 (RoadPulse sudah online di <code>https://roadpulse.iet-polinela.my.id</code>: bab cara akses, alamat produksi, panduan cara akses di halaman login web dan aplikasi mobile, penanganan masalah versi online). Versi 1.2 — 3 November 2026 (layar Masuk/Daftar dan bagian Akun di aplikasi mobile, endpoint pendaftaran, cara menjalankan dengan <code>./start.sh</code>). Versi 1.1 — 3 November 2026 (desain baru aplikasi mobile). Versi 1.0 — 30 Oktober 2026.'],
  ['Versi aplikasi', `Tidak ada nomor rilis resmi. ${code('mobile/app.json')} dan ${code('mobile/package.json')} mencatat <b>1.0.0</b>; API Swagger mencatat <b>1.0.0</b>. Backend & web tidak memiliki nomor versi tersendiri.`],
  ['Basis kode yang diaudit', `Repository lokal <b>Dito1290/RoadPulse</b>, commit <b>397c370</b> ("Vidio Demo Web Road Pulse", 25 Okt 2026) <b>ditambah perubahan lokal yang belum di-commit</b> (lihat catatan di bawah).`],
  ['Tujuan dokumen', 'Menjelaskan cara memakai RoadPulse sesuai implementasi yang benar-benar ada: aktor dan hak akses, alur utama, pesan error, serta status fitur untuk penguji.'],
  ['Target pembaca', 'Petugas/surveyor lapangan, operator dashboard, administrator sistem, dosen penilai, dan tester.'],
  ['Sumber bukti', 'Kode sumber (backend, frontend, mobile), respons API nyata, 37 automated test, dan tangkapan layar asli web &amp; mobile yang diambil ulang pada 16 November 2026 dari aplikasi yang dijalankan secara lokal dengan database demo terpisah. Alamat produksi diperiksa pada 13 November 2026 (<code>/healthz/</code>, <code>/login.html</code>, <code>/api/v1/</code>, <code>/admin/</code>, <code>/privacy/</code>, <code>/api/docs/</code>: semua HTTP 200).'],
  ['Alamat aplikasi', '<b>https://roadpulse.iet-polinela.my.id</b> (server Politeknik Negeri Lampung, HTTPS)'],
], { widths: ['24%', '76%'] })}
${note(`<b>Kondisi kode yang didokumentasikan.</b> Dokumen ini mengacu pada kode per 16 November 2026, termasuk pembaruan dashboard web, aplikasi mobile, dan backend (endpoint <code>/auth/me/</code>, <code>/auth/me/avatar/</code>, <code>/users/</code>, filter riwayat, dan statistik per periode). <b>Pembaruan ini sudah online</b> di server kampus: pada 27 November 2026 <code>/api/v1/auth/me/</code> dan <code>/api/v1/users/</code> tanpa token membalas HTTP 401 (endpoint tersedia), bukan 404. Tester tidak perlu menunggu deploy lagi.`)}
<h3>Konvensi penulisan</h3>
${table('Konvensi', ['Penanda', 'Arti'], [
  [code('teks monospace'), 'Nama file, endpoint, perintah, atau nilai yang diketik persis.'],
  ['<b>Tombol</b>', 'Label tombol/menu sebagaimana tertulis di aplikasi.'],
  ['"Pesan"', 'Pesan error/sukses yang dikutip langsung dari kode atau respons server.'],
  ['Gambar berlabel <i>Ilustrasi</i>', 'Diagram/flowchart buatan berdasarkan kode. Semua tampilan aplikasi (web &amp; mobile) pada versi ini adalah <b>tangkapan layar asli</b>.'],
  ['Data demo', 'Tangkapan layar memakai database demo terpisah: 24 laporan dari data tim ditambah foto dari folder <code>dataset/</code> yang diklasifikasi langsung oleh model AI saat pengambilan gambar. Akun demo <code>petugas_kedaton</code> (pengguna) dan <code>admin_roadpulse</code> (administrator) hanya ada di database demo.'],
], { widths: ['28%', '72%'] })}
</section>`);

// ═══════════ DAFTAR ISI (diisi build) ═══════════
body.push('<section class="page" id="toc-page"><h1 class="toc-title">Daftar Isi</h1><div id="toc-list">__TOC__</div></section>');

// ═══════════ BAB 1 PENGENALAN ═══════════
body.push(`<section class="page">${h1('bab1', '1. Pengenalan Aplikasi')}
<p>RoadPulse adalah sistem pemantauan kondisi permukaan jalan untuk wilayah Bandar Lampung. Petugas memotret jalan, sistem mengklasifikasikan foto dengan model <i>deep learning</i>, lalu hasilnya tersimpan bersama waktu dan lokasi sehingga dapat direkap pada dashboard.</p>
${h2('b1-tujuan', '1.1 Tujuan')}
<p>Laporan kelompok menyebut masalah utama: pemetaan kerusakan jalan masih manual, lambat, dan tidak konsisten antarsurveyor. RoadPulse menjawabnya dengan identifikasi otomatis jenis kerusakan dari foto lapangan dan rekap statistik dalam satu dashboard.</p>
${h2('b1-fungsi', '1.2 Fungsi utama yang terbukti di kode')}
${table('Fungsi utama dan lokasi implementasinya', ['Fungsi', 'Kanal', 'Bukti di kode'], [
  ['Klasifikasi foto ke 4 kelas: <i>Crack, Pothole, Surface Erosion, Normal</i>', 'Web, mobile (kamera &amp; galeri), API', `${code('POST /api/v1/classify/')} → ${code('api/views.py: ClassifyView')} → ${code('ai_model/model_loader.py')}`],
  ['Penyimpanan hasil + foto + GPS + waktu foto', 'Backend', `${code('api/models.py: InspectionRecord')}, file ke ${code('media/uploads/')}`],
  ['Statistik per kelas, tren harian 7/14/30/90 hari (rusak vs normal &amp; per kategori), perubahan 7 hari, kualitas data', 'Web, mobile', `${code('GET /api/v1/dashboard/stats/?days=N')}`],
  ['Riwayat 10 per halaman dengan pencarian lokasi, filter kategori, tanggal, dan keyakinan AI (di server)', 'Web (galeri &amp; Manajemen Laporan), mobile', `${code('GET /api/v1/dashboard/history/?page=&amp;q=&amp;class_label=&amp;date_from=&amp;date_to=&amp;confidence=')}`],
  ['Peta titik inspeksi ber-GPS (maks. 1000) dengan filter kategori', 'Web, mobile', `${code('GET /api/v1/dashboard/map/')} + Leaflet/OpenStreetMap`],
  ['Ekspor laporan ke CSV sesuai filter aktif', 'Web', `${code('frontend/js/dashboard.js: downloadReport()')}`],
  ['Login, daftar akun, logout berbasis token', 'Web, mobile', `${code('/api/v1/auth/login/')}, ${code('/auth/register/')}, ${code('/auth/logout/')} (DRF Token)`],
  ['Identitas &amp; role akun dari server (Administrator/Pengguna), foto profil', 'Web, mobile', `${code('GET /api/v1/auth/me/')}, ${code('POST/DELETE /api/v1/auth/me/avatar/')}`],
  ['Daftar pengguna (khusus administrator, diperiksa server)', 'Web (menu Pengguna)', `${code('GET /api/v1/users/')} → ${code('UserListView')} (${code('IsAdminUser')})`],
  ['Tema Terang/Gelap/Sistem, latar bergerak (video jalan/gradien/diam)', 'Web, mobile (tema)', `${code('frontend/css/tokens.css')}, ${code('frontend/js/theme.js')}, ${code('mobile/theme/')}`],
  ['Pengelolaan data (ubah/hapus record, akun, token)', 'Django Admin', `${code('api/admin.py')} mendaftarkan semua model`],
  ['Dokumentasi API interaktif', 'Browser', `${code('/api/docs/')} (Swagger), ${code('/api/redoc/')}, ${code('/api/schema/')}`],
], { widths: ['36%', '18%', '46%'] })}
${h2('b1-arsitektur', '1.3 Gambaran arsitektur')}
${diagram(D.architecture(), 'Arsitektur RoadPulse. Client web dan mobile memanggil API melalui proxy Node.js di port 8000, yang meneruskan ke Django di port 8001. Django menyimpan data, file foto, dan menjalankan model AI.')}
${table('Komponen dan port', ['Komponen', 'Teknologi (sesuai file proyek)', 'Alamat']
, [
  ['Backend API', 'Python 3.11, Django 4.2.7, Django REST Framework 3.14.0, drf-spectacular 0.28.0', `${code('127.0.0.1:8001')}`],
  ['Proxy API', 'Node.js, modul bawaan <code>http</code> (tanpa dependency)', `${code('0.0.0.0:8000')}`],
  ['Model AI', 'PyTorch 2.2.2, torchvision 0.17.2, MobileNetV2, file <code>mobilenetv2_road_damage.pt</code>', 'dimuat oleh Django'],
  ['Database', 'PostgreSQL (default) atau SQLite (<code>DB_ENGINE=sqlite</code>)', `${code('127.0.0.1:5432')} / file`],
  ['Dashboard web', 'HTML/CSS/JS (design token terang/gelap), Chart.js 4.4.0, Leaflet 1.9.4, exifr 7.1.3', `${code('https://roadpulse.iet-polinela.my.id')} (lokal: ${code('http://localhost:3000')})`],
  ['Aplikasi mobile', 'Expo SDK 58, React Native 0.88, React 19.3.0, expo-camera, expo-image-picker (galeri &amp; foto profil), expo-location, react-native-svg 15.16 (ikon &amp; grafik), react-native-webview 14.0.1 (peta Leaflet), AsyncStorage 2.2.0 (sesi &amp; tema)', 'Expo Go, port Metro 8081'],
], { widths: ['18%', '56%', '26%'] })}
${note('<b>Versi produksi (sejak 11 November 2026).</b> Di server kampus, alur permintaannya: pengguna → Cloudflare (HTTPS) → nginx server → Caddy (dashboard web, foto <code>/media/</code>) → Django + Gunicorn + model AI → PostgreSQL 16. Semua komponen berjalan di Docker (<code>deploy/docker-compose.nginx.yml</code>) dan berada di bawah satu domain, sehingga tidak ada port 3000/8000/8001 yang perlu diingat pengguna. Tabel port di atas berlaku untuk versi lokal (<code>./start.sh</code>).')}
</section>`)

// ═══════════ BAB 2 PERSYARATAN ═══════════
body.push(`<section class="page">${h1('bab2', '2. Cara Akses dan Persyaratan')}
${h2('b2-akses', '2.1 Mengakses RoadPulse yang sudah online')}
<p>RoadPulse sudah dipasang di server Politeknik Negeri Lampung dan dapat dipakai siapa saja melalui internet, tanpa memasang program dan tanpa menyalakan laptop tim. Semua halaman berada di bawah satu alamat:</p>
${table('Alamat RoadPulse (produksi)', ['Halaman', 'Alamat', 'Untuk'], [
  ['Dashboard web', '<code>https://roadpulse.iet-polinela.my.id</code>', 'Semua pengguna'],
  ['Masuk / Daftar', '<code>https://roadpulse.iet-polinela.my.id/login.html</code>', 'Semua pengguna'],
  ['Kebijakan Privasi', '<code>https://roadpulse.iet-polinela.my.id/privacy/</code>', 'Semua pengguna'],
  ['Django Admin', '<code>https://roadpulse.iet-polinela.my.id/admin/</code>', 'Administrator'],
  ['Dokumentasi API', '<code>https://roadpulse.iet-polinela.my.id/api/docs/</code>, <code>/api/redoc/</code>', 'Pengembang'],
  ['Cek kesehatan', '<code>https://roadpulse.iet-polinela.my.id/healthz/</code> → <code>{"status": "ok", "database": true}</code>', 'Pengembang'],
], { widths: ['22%', '58%', '20%'] })}
<h3>Dari komputer</h3>
${steps(['Buka browser (Chrome, Edge, Firefox, atau Safari) dan ketik <code>https://roadpulse.iet-polinela.my.id</code>, lalu tekan <b>Enter</b>. Alamat tanpa <code>https://</code> otomatis dialihkan ke versi aman (HTTP 301).', 'Halaman <b>Masuk</b> tampil. Belum punya akun? Klik tab <b>Daftar</b> (bagian 4.1a). Sudah punya akun? Isi username dan kata sandi lalu klik <b>Masuk</b> (bagian 4.1).', 'Dashboard terbuka. Simpan alamat sebagai <i>bookmark</i> (<b>Ctrl+D</b> / <b>Cmd+D</b>) agar mudah dibuka lagi.'])}
<h3>Dari HP</h3>
${steps(['<b>Cara yang disarankan (semua HP, termasuk iPhone):</b> buka alamat yang sama di Chrome/Safari, lalu masuk. Dashboard menyesuaikan layar HP (bagian 4.8). Area unggah foto langsung membuka kamera belakang (<code>capture="environment"</code>). Pilih menu browser → <b>Tambahkan ke Layar Utama</b> agar RoadPulse tampil seperti aplikasi.', '<b>Aplikasi mobile RoadPulse:</b> belum terbit di Play Store/App Store. <b>Android</b>: pasang file <b>APK</b> dari tautan resmi. <b>iPhone</b>: <b>wajib mengunduh Expo Go</b> dari App Store, lalu memindai QR yang dibagikan Developer saat sesi uji mobile (langkah lengkap di bagian 5.1). Aplikasi sudah diarahkan ke server produksi, sehingga akun dan data sama dengan versi web.'])}
${figure('w18_akses.png', 'Halaman login produksi dengan kotak <b>Cara mengakses &amp; memakai RoadPulse</b> (terbuka): alamat resmi + tombol <b>Salin</b>, langkah daftar/masuk/unggah, dan tips untuk HP.', { w: '52%' })}
${note('<b>Panduan cara akses di dalam aplikasi.</b> Halaman login web memuat kotak lipat <b>Cara mengakses &amp; memakai RoadPulse</b> (gambar di atas). Layar Masuk aplikasi mobile memuat kotak <b>Cara memakai RoadPulse</b> berisi alamat versi web dan 4 langkah singkat, dan sheet <b>Pengaturan</b> memiliki bagian <b>Cara akses</b> serta tombol <b>Pakai server resmi</b>.')}
${h2('b2-syarat', '2.2 Persyaratan per peran')}
${table('Persyaratan per peran', ['Kebutuhan', 'Pengguna web', 'Pengguna mobile', 'Penyelenggara server'], [
  ['Perangkat', 'Komputer/laptop atau ponsel', 'Ponsel Android/iOS dengan kamera & GPS', 'Komputer (dokumentasi ditulis untuk macOS)'],
  ['Platform', 'Browser modern yang mendukung <code>fetch</code>, <code>FileReader</code>, Geolocation (diuji dengan Google Chrome)', 'Browser HP, <b>APK RoadPulse</b> (Android), atau <b>Expo Go versi terbaru</b> (mendukung Expo SDK 58) dari App Store (iPhone)', 'Produksi: server Ubuntu + Docker (sudah berjalan). Lokal: Python 3.11, Node.js ≥ 20, PostgreSQL atau SQLite'],
  ['Jaringan', '<b>Internet</b> (Wi-Fi atau data seluler) untuk membuka <code>https://roadpulse.iet-polinela.my.id</code>, CDN Chart.js/Leaflet/exifr, peta OpenStreetMap, dan Nominatim', '<b>Internet</b>; tidak perlu satu Wi-Fi dengan server maupun dengan Developer. APK Android tidak bergantung pada laptop Developer. Khusus Expo Go (iPhone): Developer harus sedang menjalankan <code>npx expo start --tunnel</code> (hanya saat sesi uji mobile)', 'Produksi: HTTPS 443 lewat Cloudflare + nginx. Lokal: port 8000 dapat dijangkau dari LAN'],
  ['Izin perangkat', 'Izin lokasi browser (opsional, untuk GPS)', 'Izin kamera (wajib) dan lokasi (opsional)', '—'],
  ['Akun', '<b>Wajib</b>. Buat sendiri lewat tab <b>Daftar</b>; tanpa login data tidak dapat dibuka (HTTP 401)', '<b>Wajib</b>. Akun yang sama dengan web, atau buat akun lewat tab <b>Daftar</b>', 'Akun <b>staff/superuser</b> untuk Django Admin; akses SSH user <code>roadpulse</code> ke server'],
], { widths: ['15%', '28%', '28%', '29%'] })}
${note('<b>Registrasi mandiri</b> tersedia di aplikasi mobile dan di halaman login web (tab <b>Daftar</b>), keduanya memakai <code>POST /api/v1/auth/register/</code>. Akun yang dibuat selalu akun biasa (bukan staff) dan dapat dipakai di web maupun mobile. Akun admin dibuat dengan <code>python manage.py createsuperuser</code>. Untuk mencegah spam dan tebak kata sandi, server membatasi <b>10 percobaan login per menit</b> dan <b>5 pendaftaran per jam</b> untuk setiap alamat IP.')}
${h2('b2-server', '2.3 Perawatan server produksi (tim pengembang)')}
${table('Server produksi', ['Item', 'Nilai'], [
  ['Folder aplikasi', '<code>/home/roadpulse/RoadPulse</code>; perintah Docker dijalankan dari <code>deploy/</code>'],
  ['Container', '<code>roadpulse-backend-1</code> (Django + AI), <code>roadpulse-db-1</code> (PostgreSQL 16), <code>roadpulse-web-1</code> (Caddy); restart otomatis setelah reboot'],
  ['Pembaruan kode', '<code>cd ~/RoadPulse &amp;&amp; git pull &amp;&amp; cd deploy &amp;&amp; sudo docker compose -f docker-compose.nginx.yml up -d --build</code>. Perubahan yang hanya di <code>frontend/</code> cukup <code>git pull</code>.'],
  ['Status &amp; log', '<code>sudo docker compose -f docker-compose.nginx.yml ps</code> · <code>... logs --tail=100 backend</code>'],
  ['Backup database', '<code>sudo docker compose -f docker-compose.nginx.yml exec -T db pg_dump -U roadpulse roadpulse &gt; ~/backup-$(date +%F).sql</code>'],
  ['Membuat admin', '<code>sudo docker compose -f docker-compose.nginx.yml exec backend python manage.py createsuperuser</code>'],
], { widths: ['22%', '78%'] })}
${note('<b>Jangan pernah</b> menjalankan <code>docker compose down -v</code> (menghapus database dan foto). File JS/CSS di-cache Cloudflare ±4 jam; naikkan nomor versi (<code>?v=</code>) di HTML setiap kali file berubah. Panduan lengkap: <code>deploy/README.md</code>.', 'warn')}
${h2('b2-jalankan', '2.4 Menjalankan versi lokal (khusus pengembang)')}
<p>Untuk pengembangan dan pengujian tanpa mengganggu server, seluruh layanan lokal (Django, proxy, dashboard web, dan Expo) dijalankan dengan <b>satu perintah</b> dari folder proyek. Data versi lokal terpisah dari data server.</p>
<pre>
cd RoadPulse
./start.sh                 # pindai QR yang muncul dengan Expo Go
</pre>
<p>Skrip ${code('start.sh')} otomatis: (1) menghentikan sisa layanan lama di port 8000/8001/3000 sehingga tidak muncul error <code>EADDRINUSE</code>, (2) menjalankan Django ${code('127.0.0.1:8001')} memakai PostgreSQL, proxy ${code('0.0.0.0:8000')}, dan dashboard web ${code(':3000')} di latar belakang, (3) menunggu sampai API benar-benar menjawab, (4) menulis IP Wi-Fi komputer saat ini ke ${code('mobile/.env.local')}, lalu (5) menjalankan ${code('npx expo start --clear')}. Tekan <b>Ctrl+C</b> sekali untuk mematikan semuanya.</p>
${table('Variasi perintah', ['Perintah', 'Kegunaan'], [
  ['<code>./start.sh</code>', 'Semua layanan + Expo (pemakaian normal)'],
  ['<code>./start.sh --no-mobile</code>', 'Hanya backend, proxy, dan dashboard web (tanpa Expo)'],
  ['<code>DB_ENGINE=sqlite ./start.sh</code>', 'Memakai SQLite (<code>backend/db.sqlite3</code>) sebagai cadangan, bukan PostgreSQL'],
  ['<code>tail -f .logs/django.log</code>', 'Melihat log Django; tersedia juga <code>.logs/proxy.log</code> dan <code>.logs/frontend.log</code>'],
], { widths: ['40%', '60%'] })}
${note('<b>Persiapan sekali saja</b> (sebelum <code>./start.sh</code> pertama kali): pasang PostgreSQL 18 (installer EDB), buat database dengan <code>/Library/PostgreSQL/18/bin/createdb -U postgres -h localhost Roadpulse_db</code>, pastikan <code>backend/.env</code> berisi <code>DB_NAME=Roadpulse_db</code>, <code>DB_USER=postgres</code>, <code>DB_PASSWORD=roadpulse</code>, <code>DB_HOST=127.0.0.1</code>, <code>DB_PORT=5432</code>, lalu <code>cd backend &amp;&amp; python3.11 -m venv venv311 &amp;&amp; venv311/bin/pip install -r requirements.txt &amp;&amp; venv311/bin/python manage.py migrate</code> dan <code>cd ../mobile &amp;&amp; npm install</code>. Bila skrip menulis "✗ API tidak merespons", isi log Django dan proxy langsung ditampilkan.')}
${table('Akses database PostgreSQL', ['Isian', 'Nilai'], [
  ['Host / Port', '<code>localhost</code> / <code>5432</code>'],
  ['Username / Kata sandi', '<code>postgres</code> / <code>roadpulse</code>'],
  ['Database', '<code>Roadpulse_db</code>'],
  ['pgAdmin 4', 'Cmd+Spasi → <b>pgAdmin 4</b> → Servers → PostgreSQL 18 (kata sandi <code>roadpulse</code>) → Databases → Roadpulse_db → Schemas → public → Tables → klik kanan tabel → View/Edit Data → All Rows'],
  ['Terminal (psql)', '<code>/Library/PostgreSQL/18/bin/psql -U postgres -h localhost -d Roadpulse_db</code>, lalu <code>\\dt</code> (daftar tabel), <code>select * from api_inspectionrecord limit 5;</code>, <code>\\q</code> (keluar)'],
], { widths: ['28%', '72%'] })}
${note('Kata sandi <code>roadpulse</code> hanya untuk pemakaian lokal. Bila log Django menampilkan <code>password authentication failed for user "postgres"</code>, samakan <code>DB_PASSWORD</code> di <code>backend/.env</code> dengan kata sandi PostgreSQL, atau jalankan sementara dengan <code>DB_ENGINE=sqlite ./start.sh</code>.', 'warn')}
${note('<b>Jangan memakai port 8001 di aplikasi mobile atau dashboard.</b> Django sengaja hanya mendengarkan <code>127.0.0.1</code>. Bila log Expo menampilkan <code>Backend connection error (http://&lt;IP&gt;:8000): Gagal terhubung ke server.</code>, pastikan <code>./start.sh</code> masih berjalan dan ponsel satu Wi-Fi dengan komputer, lalu tekan <b>r</b> di terminal Expo untuk memuat ulang aplikasi.', 'warn')}
${table('Alamat versi lokal', ['Halaman', 'URL'], [
  ['Dashboard web', '<code>http://localhost:3000</code> (dari perangkat lain: <code>http://&lt;IP-LAN&gt;:3000</code>)'],
  ['Halaman login web', '<code>http://localhost:3000/login.html</code>'],
  ['Portal API & dokumentasi', '<code>http://localhost:8000/</code>, <code>/api/docs/</code>, <code>/api/redoc/</code>'],
  ['Django Admin', '<code>http://localhost:8000/admin/</code> (atau <code>http://127.0.0.1:8001/admin/</code>)'],
], { widths: ['30%', '70%'] })}
${note('Bila <code>EXPO_PUBLIC_API_URL</code> di <code>mobile/.env.local</code> berisi alamat <code>https://</code> (server produksi), aplikasi mobile memakainya lebih dulu. <code>./start.sh</code> menimpa file tersebut dengan IP laptop, jadi setelah uji lokal kembalikan ke <code>EXPO_PUBLIC_API_URL=https://roadpulse.iet-polinela.my.id</code>. Alamat juga dapat diganti dari aplikasi melalui <b>Pengaturan</b> → <b>Server backend</b>.')}
</section>`);

// ═══════════ BAB 3 AKTOR ═══════════
body.push(`<section class="page">${h1('bab3', '3. Peta Interaksi dan Aktor')}
<p>Audit dilakukan pada ${code('settings.py')} (REST_FRAMEWORK), ${code('api/views.py')}, ${code('api/admin.py')}, ${code('frontend/js/*.js')}, dan kode mobile (${code('mobile/App.js')}, ${code('mobile/screens/*')}). Hasilnya: <b>tidak ada sistem role khusus aplikasi</b>. Pembedaan akses berasal dari mekanisme bawaan Django: pengguna anonim, akun biasa, dan akun <i>staff/superuser</i>. Sejak versi 1.4 server mengirim role akun (<code>admin</code> bila <code>is_staff</code>/<code>is_superuser</code>, selain itu <code>user</code>) melalui <code>GET /api/v1/auth/me/</code>; dashboard dan aplikasi mobile menampilkan nama, role, dan menu administrator <b>hanya</b> dari data tersebut. Akun hasil pendaftaran selalu berperan Pengguna.</p>
${diagram(D.actors(), 'Diagram aktor dan hak akses. Garis menunjukkan fitur yang dapat digunakan setiap aktor. Kotak merah berisi role/fitur yang dicari tetapi tidak ditemukan dalam implementasi.')}
${table('Bukti implementasi otorisasi', ['Temuan', 'Bukti'], [
  ['Data inspeksi wajib login', `${code("DEFAULT_PERMISSION_CLASSES = ['rest_framework.permissions.IsAuthenticated']")}; ${code('IsAuthenticated')} pada ClassifyView, DashboardStatsView, InspectionHistoryView, InspectionMapView, LogoutView. Hanya LoginView, RegisterView, ${code('/api/v1/')}, ${code('/privacy/')}, dan ${code('/healthz/')} yang publik (diuji: tanpa token → 401).`],
  ['Role dari server, menu admin diperiksa server', `${code('MeView')} mengirim <code>role</code> &amp; <code>is_staff</code>; ${code('UserListView')} memakai ${code('IsAdminUser')} sehingga akun biasa mendapat HTTP 403 walaupun memanggil API langsung (diuji). Pendaftaran mengabaikan field <code>is_staff</code>/<code>role</code> yang disisipkan (diuji).`],
  ['Dashboard web mewajibkan login', `Semua request data memakai ${code('authFetch()')} (${code('frontend/js/config.js')}) yang mengirim ${code('Authorization: Token')}; tanpa token atau saat 401, halaman kembali ke ${code('login.html')}.`],
  ['Token dipakai web & mobile', `Token di ${code("localStorage['rp_token']")} (web) dan AsyncStorage ${code('roadpulse:session')} (mobile) dikirim pada setiap request data dan upload. Logout memanggil ${code('POST /api/v1/auth/logout/')} sehingga token dicabut di server.`],
  ['Admin dibatasi akun staff', `Django Admin menolak akun non-staff: "Please enter the correct username and password for a staff account…" (diuji).`],
  ['Tidak ada field status/role', `${code('InspectionRecord')} hanya memiliki image, class_label, confidence_score, latitude, longitude, location_name, captured_at, created_at.`],
], { widths: ['30%', '70%'] })}
</section>
<section class="page">
${h2('b3-detail', '3.1 Rincian setiap aktor')}
${table('Profil aktor', ['Aspek', 'Pengguna umum', 'Pengguna terdaftar', 'Administrator'], [
  ['Identitas & fungsi', 'Petugas lapangan/operator yang memotret atau mengunggah foto jalan dan melihat rekap', 'Pemilik akun Django biasa (is_staff = false)', 'Pemilik akun Django dengan is_staff/is_superuser'],
  ['Cara akses', 'Hanya dapat membuka halaman login/daftar dan Kebijakan Privasi; data inspeksi tidak dapat dilihat', 'Web: login di <code>login.html</code>. Mobile: layar <b>Masuk</b>, atau buat akun di tab <b>Daftar</b>', 'Login di <code>http://127.0.0.1:8001/admin/</code>'],
  ['Hak akses', 'Klasifikasi foto, statistik, peta, riwayat, unduh CSV (web)', 'Sama dengan pengguna umum; token tersimpan di browser/perangkat', 'Semua hak pengguna + CRUD record inspeksi, akun, grup, token'],
  ['Fitur', 'Web: upload, GPS, hasil, statistik, peta, riwayat, CSV', 'Login/logout web; aplikasi mobile lengkap (kamera, hasil, ringkasan, peta, riwayat, pengaturan, keluar), daftar akun', 'Django Admin, Swagger/ReDoc, portal API'],
  ['Batasan', 'Tidak dapat mengubah/menghapus data; tidak ada akses admin', 'Tidak dapat masuk Django Admin; token tidak memberi hak tambahan', '—'],
  ['Tidak diperbolehkan', 'Mengunggah file selain JPEG/PNG atau &gt; 10 MB (ditolak)', 'Mengakses Django Admin', '— (tidak ada pembatasan tambahan di kode)'],
  ['Hubungan dengan sistem', 'Sumber data inspeksi', 'Pengguna dashboard yang teridentifikasi di browser', 'Pengelola dan pengoreksi data'],
], { widths: ['16%', '28%', '28%', '28%'] })}
${table('Matriks hak akses fitur', ['Fitur', 'Umum', 'Terdaftar', 'Admin'], [
  ['Klasifikasi foto (web & mobile)', '✓', '✓', '✓'], ['Statistik, peta, riwayat', '✓', '✓', '✓'], ['Unduh CSV', '✓', '✓', '✓'],
  ['Login/logout web', '—', '✓', '✓'], ['Aplikasi mobile (perlu login)', '—', '✓', '✓'], ['Daftar akun mandiri (web &amp; mobile)', '✓', '—', '—'], ['Manajemen Laporan: cari, saring, ekspor CSV', '—', '✓', '✓'], ['Foto profil &amp; tema', '—', '✓', '✓'], ['Menu Pengguna (daftar akun)', '✗', '✗', '✓'], ['Tombol <b>Kelola</b> (membuka Django Admin)', '✗', '✗', '✓'], ['Django Admin: ubah/hapus record', '✗', '✗', '✓'], ['Kelola akun & token', '✗', '✗', '✓'],
], { cls: 'matrix', widths: ['55%', '15%', '15%', '15%'] })}
${note('<b>Role yang belum dapat diverifikasi:</b> pelapor terpisah, verifikator laporan, dan petugas dinas. Tidak ada model, permission, grup, atau UI yang mendukungnya, sehingga tidak didokumentasikan sebagai aktor.', 'warn')}
</section>`);

// ═══════════ BAB 4 WEB ═══════════
body.push(`<section class="page">${h1('bab4', '4. Panduan Dashboard Web')}
${h2('b4-login', '4.1 Masuk ke aplikasi')}
<p>Buka ${code('https://roadpulse.iet-polinela.my.id')}. Login <b>wajib</b>: membuka dashboard tanpa token langsung dialihkan ke halaman login. Di bawah formulir tersedia kotak <b>Cara mengakses &amp; memakai RoadPulse</b> (bagian 2.1).</p>
${figure('w01_login.png', 'Halaman login web (tangkapan layar asli).')}
${steps(['Isi <b>Username</b> dan <b>Kata sandi</b>. Ikon mata menampilkan/menyembunyikan kata sandi. Belum punya akun? Klik tab <b>Daftar</b> atau tautan <b>Daftar sekarang</b> (bagian 4.1a).', 'Klik <b>Masuk</b>. Tombol berubah menjadi "Memproses..." selama permintaan berlangsung.', 'Jika berhasil, token disimpan di browser dan halaman berpindah ke dashboard. Jika token sudah ada, halaman login langsung mengarahkan ke dashboard.'])}
<div class="two">${figure('w02_login_kosong.png', 'Validasi form kosong: pesan tampil di bawah setiap kolom.')}${figure('w03_login_salah.png', 'Kredensial salah (HTTP 401).')}</div>
${h2('b4-daftar', '4.1a Membuat akun baru (web)')}
${steps(['Pada halaman login, klik tab <b>Daftar</b> (atau buka <code>login.html#daftar</code>).', 'Isi <b>Username</b> (3–30 karakter: huruf, angka, titik, garis bawah), <b>Kata sandi</b> (minimal 8 karakter, tidak boleh terlalu umum, seluruhnya angka, atau mirip username), dan <b>Ulangi kata sandi</b> sampai muncul "✓ Kata sandi cocok".', 'Klik <b>Daftar &amp; masuk</b>. Akun dibuat sebagai pengguna biasa dan dashboard langsung terbuka. Kesalahan dari server (mis. "Username sudah dipakai. Coba yang lain.") tampil di bawah kolom terkait.'])}
<div class="two">${figure('w16_daftar.png', 'Form daftar akun baru di web.')}${figure('w17_daftar_error.png', 'Validasi: kata sandi tidak sama.')}</div>
</section>
<section class="page">
${h2('b4-navigasi', '4.2 Tata letak dan navigasi dashboard')}
<p>Dashboard memakai tata letak <i>enterprise SaaS</i>: container besar membulat di atas latar sage, <b>sidebar gelap</b> berisi ikon menu di kiri, <b>judul halaman besar</b> beserta deskripsi, <b>navigation pills</b> di bawah judul, lalu isi halaman. Nama, foto profil, dan role di sidebar diambil dari akun yang sedang masuk.</p>
${figure('w04_dashboard_hero.png', 'Halaman Ringkasan setelah login sebagai <b>Petugas Kedaton</b> (akun demo, role Pengguna). Menu Pengguna tidak tampil karena akun ini bukan administrator.')}
${table('Elemen tata letak', ['Elemen', 'Fungsi'], [
  ['Sidebar: <b>Ringkasan · Deteksi Jalan · Peta · Riwayat · Manajemen Laporan · Pengguna · Pengaturan</b>', 'Berpindah halaman. Arahkan kursor ke ikon untuk melihat namanya; tombol di bawah logo melebarkan sidebar agar label tampil (pilihan disimpan). Menu <b>Pengguna</b> hanya tampil untuk administrator.'],
  ['Avatar &amp; nama di bawah sidebar', 'Foto profil (atau inisial) dan role akun; klik untuk membuka Pengaturan. Ikon panah keluar = <b>Keluar</b>.'],
  ['Status <b>API terhubung / API tidak terhubung</b>', 'Hasil pemanggilan data saat halaman dimuat.'],
  ['Pengalih tema (matahari · bulan · monitor)', 'Terang, Gelap, atau ikuti Sistem perangkat (bagian 4.9).'],
  ['Ikon roda gigi', 'Membuka Pengaturan.'],
  ['<b>+ Buat Laporan</b>', 'Membuka halaman Deteksi Jalan.'],
  ['Navigation pills', 'Sub-halaman atau filter halaman aktif, misalnya <b>Overview · Semua Laporan · Kerusakan Jalan · Lokasi · Aktivitas · Kualitas Data</b> di Ringkasan, atau filter kategori di Peta/Riwayat/Manajemen Laporan. Angka di pill adalah jumlah laporan dari server.'],
], { widths: ['38%', '62%'] })}
</section>
<section class="page">
${h2('b4-upload', '4.3 Mengunggah dan mengklasifikasikan foto')}
${steps(['Buka menu <b>Deteksi Jalan</b>, atau klik <b>+ Buat Laporan</b> / <b>Mulai deteksi</b>.', 'Klik area unggah atau seret foto ke dalamnya. Pemilih file dibatasi <code>image/jpeg, image/png</code> (maks. 10 MB). Di HP area ini langsung membuka kamera belakang.', 'Pratinjau muncul bersama <b>Waktu foto</b> (EXIF <i>DateTimeOriginal/CreateDate</i>, atau waktu modifikasi file) dan <b>Lokasi foto</b> (GPS EXIF bila ada).', 'Opsional: klik <b>Ambil lokasi GPS</b>; nama jalan dicari melalui Nominatim (OpenStreetMap).', 'Klik <b>Analisis foto</b>. Bila GPS belum ada, sistem mencoba mengambilnya; bila gagal, analisis tetap berjalan tanpa titik peta.', 'Hasil tampil pada kartu <b>Hasil Klasifikasi</b> dengan garis warna kategori. Keyakinan &lt; 50 % memunculkan "Hasil kurang yakin, sebaiknya foto ulang". Statistik, peta, dan riwayat diperbarui otomatis.'])}
<div class="two">${figure('w08_upload_preview.png', 'Pratinjau foto di halaman Deteksi Jalan.')}${figure('w09_upload_gps.png', 'Setelah <b>Ambil lokasi GPS</b>: lokasi dan nama jalan terisi.')}</div>
<div class="two">${figure('w10_proses.png', 'Saat AI menganalisis foto.')}${figure('w11_hasil.png', 'Hasil klasifikasi model AI asli: kelas, keyakinan, waktu, lokasi, dan tautan <b>Lihat peta</b>.')}</div>
</section>
<section class="page">
${h2('b4-statistik', '4.4 Ringkasan, kartu statistik, dan grafik')}
<p>Tab <b>Overview</b> berbentuk <i>bento grid</i>: kartu <b>Road Intelligence</b> (foto Tugu Adipura, sapaan nama akun, jumlah laporan ber-GPS, rata-rata keyakinan AI, laporan 7 hari terakhir), empat kartu statistik (<b>Total Laporan</b>, <b>Jalan Berlubang</b>, <b>Retakan Jalan</b>, <b>Erosi Permukaan</b>) dengan indikator perubahan dibanding 7 hari sebelumnya dan porsi dari total, serta lima kartu akses cepat di kanan.</p>
${table('Kartu akses cepat', ['Kartu', 'Membuka'], [
  ['<b>Laporan Terbaru</b>', 'Riwayat (galeri)'], ['<b>Lokasi Kerusakan</b>', 'Peta'], ['<b>Perlu Dicek Ulang</b>', 'Manajemen Laporan dengan filter keyakinan AI &lt; 50 %'],
  ['<b>Aktivitas Terbaru</b>', 'Pill Aktivitas (10 laporan terakhir)'], ['<b>Kualitas Data</b>', 'Pill Kualitas Data (cakupan GPS, rata-rata keyakinan, jumlah perlu dicek ulang)'],
], { widths: ['35%', '65%'] })}
${figure('w05_statistik.png', 'Grafik <b>Statistik Pemantauan Jalan</b>: mode <b>Per tanggal</b> (batang bertumpuk Rusak vs Normal) atau <b>Per kategori</b>, periode 7/14/30/90 hari (gambar: 90 hari). Arahkan kursor ke batang untuk melihat angkanya.')}
<div class="two">${figure('w20_kerusakan.png', 'Pill <b>Kerusakan Jalan</b>: donut komposisi dan rincian per kategori (klik untuk membuka laporan kategori itu).')}${figure('w23_kualitas.png', 'Pill <b>Kualitas Data</b>.')}</div>
<div class="two">${figure('w21_lokasi.png', 'Pill <b>Lokasi</b>: lokasi dengan laporan terbanyak dan cakupan GPS.')}${figure('w22_aktivitas.png', 'Pill <b>Aktivitas</b>: 10 laporan terakhir; klik untuk detail.')}</div>
${note('Status verifikasi dan penanganan laporan <b>belum dicatat</b> oleh sistem (tidak ada field status di database), sehingga tidak ditampilkan. Kartu "Perlu Dicek Ulang" memakai data nyata: laporan dengan keyakinan AI di bawah 50 %.', 'warn')}
</section>
<section class="page">
${h2('b4-peta', '4.5 Peta lokasi')}
<p>Setiap laporan yang memiliki latitude dan longitude tampil sebagai titik berwarna sesuai kategori: <span class="dot" style="background:#d99a2b"></span> Lubang, <span class="dot r"></span> Retakan, <span class="dot" style="background:#6b4c9a"></span> Erosi, <span class="dot g"></span> Normal. Pill di atas peta menyaring kategori. Klik titik untuk melihat kelas, lokasi, waktu, serta tautan <b>Lihat detail</b> dan <b>Buka peta</b>.</p>
${figure('w06_peta.png', 'Peta laporan ber-GPS dengan popup titik terbuka.')}
${h2('b4-riwayat', '4.6 Riwayat (galeri) dan detail laporan')}
${figure('w07_riwayat.png', 'Riwayat berupa galeri foto 10 per halaman; pill menyaring kategori di server.')}
<p>Setiap kartu menampilkan foto, kategori, keyakinan (kuning bila &lt; 50 %), lokasi, dan waktu analisis. Klik kartu untuk membuka <b>Detail laporan</b>: foto, kategori, keyakinan, waktu foto &amp; analisis, lokasi, status penanganan ("Belum dicatat sistem"), ID, serta tautan OpenStreetMap dan foto penuh. Administrator juga melihat tombol <b>Kelola di Django Admin</b>.</p>
${figure('w24_detail.png', 'Jendela Detail laporan.', { w: '60%' })}
</section>
<section class="page">
${h2('b4-laporan', '4.7 Manajemen Laporan dan ekspor CSV')}
${figure('w25_laporan.png', 'Manajemen Laporan dengan pill <b>Lubang</b> aktif.')}
${steps(['Buka menu <b>Manajemen Laporan</b>.', 'Saring dengan pill kategori atau <b>Perlu dicek ulang</b>, kotak <b>Cari nama jalan atau daerah</b>, tanggal <b>Dari</b>/<b>Sampai</b>, dan <b>Keyakinan AI</b>. Semua filter dijalankan di server sehingga berlaku untuk seluruh data, dan tersimpan di alamat halaman (dapat dibagikan).', 'Gunakan <b>Sebelumnya</b>/<b>Berikutnya</b> untuk berpindah halaman; klik <b>Detail</b> pada baris untuk membuka detail laporan.', 'Klik <b>Unduh CSV</b> untuk mengunduh <code>roadpulse-laporan.csv</code> berisi <b>semua laporan yang cocok dengan filter aktif</b>, berkolom <code>id, kelas, confidence, waktu_foto, waktu_analisis, lokasi_jalan, latitude, longitude, image_url</code> (UTF-8 dengan BOM, terbaca di Excel).', 'Administrator melihat tombol <b>Kelola</b> pada setiap baris untuk mengubah atau menghapus laporan di Django Admin.'])}
${h2('b4-pengaturan', '4.8 Pengaturan dan foto profil')}
<div class="two">${figure('w27_pengaturan.png', 'Halaman Pengaturan akun.')}${figure('w28_preferensi.png', 'Preferensi: tema, latar bergerak, dan label sidebar.')}</div>
${steps(['Buka menu <b>Pengaturan</b> atau klik avatar di bawah sidebar.', '<b>Foto profil:</b> klik ikon kamera atau <b>Ganti foto</b>, pilih JPEG/PNG maks. 5 MB. Server memotongnya persegi 512 px dan <b>membuang metadata EXIF</b> (termasuk lokasi GPS foto). Foto langsung tampil di sidebar dan halaman ini. <b>Hapus foto</b> meminta konfirmasi lalu kembali ke inisial nama.', '<b>Hak Akses Akun</b> menampilkan apa yang boleh dilakukan akun ini menurut server. Administrator juga melihat tombol <b>Buka panel admin</b>.', '<b>Preferensi Tampilan</b>: tema, <b>Latar bergerak</b> (bagian 4.9), dan <b>Tampilkan label menu sidebar</b>. Semua pilihan disimpan di browser.', '<b>Tentang &amp; Koneksi</b>: alamat server API, tautan Kebijakan Privasi, dan Dokumentasi API.'])}
</section>
<section class="page">
${h2('b4-tema', '4.9 Tema gelap dan latar bergerak')}
${figure('w29_gelap.png', 'Mode Gelap (akun administrator demo): hijau tua dan charcoal; grafik, peta, tabel, dan jendela detail ikut menyesuaikan.')}
<p>Pilih tema lewat pengalih di header, drawer menu (HP), Pengaturan, atau pojok halaman login: <b>Terang</b>, <b>Gelap</b>, atau <b>Sistem</b> (mengikuti pengaturan perangkat, berubah otomatis bila perangkat berganti mode). Pilihan tetap tersimpan setelah refresh, logout, dan login ulang. Peta pada mode gelap memakai tile OpenStreetMap yang sama, hanya digelapkan.</p>
${table('Pilihan latar bergerak', ['Pilihan', 'Keterangan'], [
  ['<b>Video jalan</b> (bawaan)', 'Video lalu lintas kota di belakang dashboard dengan lapisan warna RoadPulse. Laptop memakai video 1080p (±13,5 MB, diunduh sekali lalu disimpan browser), HP memakai versi ringan ±2,4 MB. Video baru diputar setelah data tampil agar dashboard tidak tersendat.'],
  ['<b>Gradien</b>', 'Gradasi hijau-mint bergerak pelan tanpa video; cocok untuk koneksi lambat (otomatis dipilih bila browser meminta hemat data).'],
  ['<b>Diam</b>', 'Latar tanpa gerakan. Otomatis berlaku bila perangkat meminta animasi minimal (<i>reduce motion</i>).'],
], { widths: ['24%', '76%'] })}
${h2('b4-logout', '4.10 Keluar (logout)')}
<p>Klik ikon <b>Keluar</b> di bawah sidebar atau tombol <b>Keluar dari akun</b> di Pengaturan. Token dicabut di server (<code>POST /api/v1/auth/logout/</code>), data sesi dihapus dari browser, lalu halaman berpindah ke login. Login dengan akun lain tidak menampilkan sisa data akun sebelumnya (diuji). Pilihan tema tetap tersimpan.</p>
${h2('b4-ponsel', '4.11 Tampilan pada layar kecil')}
<div class="two">${figure('w15_web_ponsel.png', 'Dashboard web pada lebar 390 px.', { w: '62%' })}${figure('w32_web_ponsel_menu.png', 'Menu (drawer) di HP, lengkap dengan pengalih tema.', { w: '62%' })}</div>
${note('Pada layar sempit sidebar berubah menjadi drawer (tombol ☰), bento grid menjadi satu kolom, dan tabel berubah menjadi kartu. Inilah cara termudah memakai RoadPulse di HP: buka <code>https://roadpulse.iet-polinela.my.id</code> di Chrome/Safari. Aplikasi mobile terpisah dijelaskan pada Bab 5.')}
</section>`);

// ═══════════ BAB 5 MOBILE ═══════════
body.push(`<section class="page">${h1('bab5', '5. Panduan Aplikasi Mobile')}
${note('<b>Tangkapan layar asli.</b> Gambar pada bab ini diambil dari aplikasi mobile yang dijalankan lewat Expo (render web, layar 390 × 844) dengan database demo. Kode yang sama di-<i>bundle</i> untuk Android &amp; iOS (<code>npx expo export</code>, 16 November 2026). Layar kamera tidak dapat dipotret di lingkungan uji, sehingga hanya dijelaskan dengan teks; pengujian langsung di HP tetap disarankan.')}
<p>Aplikasi memakai identitas yang sama dengan dashboard web: hijau tua, teal, dan mint di atas latar off-white, dengan logo mahkota <b>Siger</b>. Navigasi bawah berisi <b>Beranda · Ringkasan · (Foto) · Riwayat · Profil</b>; tombol <b>Foto</b> bulat di tengah membuka pilihan kamera atau galeri.</p>
<div class="two">${figure('m_hp_0.png', 'Layar Masuk.', { w: '100%' })}${figure('m_hp_1.png', 'Tab Daftar akun baru.', { w: '100%' })}</div>
</section>
<section class="page">
${h2('b5-langkah', '5.1 Memasang aplikasi (APK Android / Expo Go iPhone) dan langkah penggunaan')}
${note('<b>Wajib sebelum menguji aplikasi mobile.</b> Aplikasi mobile RoadPulse belum ada di Play Store/App Store. <b>Android:</b> pasang file <b>APK</b> dari tautan resmi (bagian A), tidak perlu Expo Go maupun laptop Developer. <b>iPhone:</b> APK tidak dapat dipasang, jadi tester iPhone <b>wajib mengunduh Expo Go</b> (bagian B dan C). Keduanya terhubung ke server produksi yang sama.', 'warn')}
<h3>A. Android: unduh dan pasang APK</h3>
<div class="two">${figure('qr_apk.png', 'QR unduhan APK RoadPulse (Android).', { w: '70%' })}<div>${kv('Informasi APK', [
  ['Tautan', '<code>https://expo.dev/accounts/oraqle10/projects/roadpulse/builds/06480517-dcd4-4136-a189-c8cb87bbb075</code>'],
  ['Versi', '1.0.0 (versionCode 1), Expo SDK 58'],
  ['Build', 'EAS Build profil <code>preview</code>, 27 November 2026'],
  ['Server', '<code>https://roadpulse.iet-polinela.my.id</code>'],
])}</div></div>
${steps([
  'Di HP Android, pindai QR di atas dengan kamera atau buka tautannya di Chrome. Halaman expo.dev menampilkan <b>Android internal distribution build</b>.',
  'Ketuk <b>Install</b>, lalu unduh file APK.',
  'Buka file APK dari notifikasi unduhan. Jika muncul peringatan, buka <b>Setelan</b> lalu aktifkan <b>Izinkan dari sumber ini</b> (<i>Instal aplikasi tidak dikenal</i>) untuk Chrome atau pengelola file, kemudian kembali dan ketuk <b>Instal</b>.',
  'Jika Google Play Protect menampilkan peringatan aplikasi tidak dikenal, pilih <b>Instal saja</b>/<b>Tetap instal</b>. APK ini dibuat sendiri oleh tim pengembang dan belum terdaftar di Play Store.',
  'Buka <b>RoadPulse</b> dari layar utama. Pastikan chip kanan atas bertuliskan <b>Online</b>, lalu masuk atau daftar (lanjut ke bagian D).',
])}
<h3>B. iPhone: unduh dan pasang Expo Go</h3>
${table('Tempat mengunduh Expo Go', ['HP', 'Toko aplikasi', 'Kata kunci / tautan', 'Pengembang aplikasi'], [
  ['Android', 'Google Play Store', 'Cari <b>Expo Go</b> atau buka <code>play.google.com/store/apps/details?id=host.exp.exponent</code>', 'Expo (650 Industries, Inc.)'],
  ['iPhone / iPad', 'App Store', 'Cari <b>Expo Go</b> atau buka <code>apps.apple.com/app/expo-go/id982107779</code>', 'Expo (650 Industries, Inc.)'],
], { widths: ['14%', '18%', '48%', '20%'] })}
${steps([
  'Buka <b>Play Store</b> (Android) atau <b>App Store</b> (iPhone), cari <b>Expo Go</b>, pastikan ikonnya bertuliskan Expo dan pengembangnya 650 Industries, lalu ketuk <b>Instal</b>/<b>Dapatkan</b>.',
  'Jika Expo Go <b>sudah pernah terpasang</b>, ketuk <b>Perbarui</b>/<b>Update</b>. Aplikasi RoadPulse memakai <b>Expo SDK 58</b>; Expo Go versi lama menampilkan error <i>“Project is incompatible with this version of Expo Go”</i>.',
  'Buka Expo Go satu kali sampai halaman utamanya tampil. Jika muncul ajakan <b>Log in</b>/<b>Sign up</b>, lewati saja: akun Expo tidak diperlukan.',
])}
<h3>C. iPhone: membuka RoadPulse di Expo Go</h3>
${steps([
  'Ikuti <b>sesi uji mobile</b> yang dijadwalkan bersama PIC Developer. Pada sesi ini Developer menjalankan aplikasi dan membagikan <b>kode QR</b> atau <b>tautan</b> berawalan <code>exp://</code> lewat WA atau layar presentasi. Di luar sesi, QR tidak aktif; pakai versi web di browser HP.',
  '<b>Android:</b> buka Expo Go → ketuk <b>Scan QR code</b> → arahkan kamera ke QR. <b>iPhone:</b> buka aplikasi <b>Kamera</b> bawaan → arahkan ke QR → ketuk tulisan <b>Open in Expo Go</b> yang muncul.',
  'Jika QR tidak bisa dipindai (misalnya QR dikirim sebagai gambar di HP yang sama), salin tautan <code>exp://…</code> dari Developer, buka Expo Go, lalu tempel tautan pada kolom <b>Enter URL manually</b> dan ketuk <b>Connect</b>.',
  'Tunggu proses memuat (“Downloading JavaScript bundle”). Pemakaian pertama bisa memakan waktu sekitar satu menit tergantung internet.',
  'Layar <b>Masuk</b> RoadPulse tampil. Pastikan chip kanan atas bertuliskan <b>Online</b>, artinya aplikasi sudah terhubung ke <code>https://roadpulse.iet-polinela.my.id</code>.',
  'Saat fitur dipakai, HP meminta izin: <b>Kamera</b> (wajib untuk memotret), <b>Foto/Galeri</b> (untuk memilih foto), dan <b>Lokasi</b> (opsional, untuk titik peta). Pilih <b>Izinkan</b>/<b>Saat aplikasi digunakan</b>.',
  'Untuk membuka lagi pada sesi yang sama, buka Expo Go lalu ketuk <b>RoadPulse</b> pada daftar <b>Recently opened</b>.',
])}
${note('<b>Untuk Developer (yang membagikan QR).</b> Pastikan <code>mobile/.env.local</code> berisi <code>EXPO_PUBLIC_API_URL=https://roadpulse.iet-polinela.my.id</code>, lalu jalankan <code>cd mobile &amp;&amp; npx expo start --tunnel</code> dan biarkan laptop menyala selama sesi. Mode <code>--tunnel</code> membuat tester bisa membuka aplikasi dari jaringan mana pun (Wi-Fi lain atau data seluler). Bagikan QR yang muncul di terminal, atau tautan <code>exp://</code> di bawahnya.')}
<h3>D. Langkah penggunaan (Android &amp; iPhone)</h3>
${steps([
  '<b>Masuk</b>: chip kanan atas menunjukkan status server (<b>Online</b>/<b>Offline</b>). Isi username dan kata sandi lalu ketuk <b>Masuk</b>. Belum punya akun? Ketuk tab <b>Daftar</b> (aturan sama dengan web). Sesi disimpan di perangkat.',
  '<b>Beranda</b>: sapaan dengan nama akun, <b>peta interaktif</b> (Leaflet + OpenStreetMap) dengan titik berwarna per kategori dan legenda berisi jumlah, kartu <b>Lokasi Anda</b> (nama tempat, status GPS, jumlah laporan dalam radius 1 km dan yang terdekat), tombol <b>Deteksi kerusakan jalan</b>, ringkasan singkat, dan 3 laporan terbaru. Tarik layar ke bawah untuk menyegarkan.',
  '<b>Mendeteksi jalan</b>: ketuk tombol <b>Foto</b> di tengah navigasi lalu pilih <b>Ambil foto dengan kamera</b> atau <b>Pilih dari galeri</b>. Kamera: arahkan ke permukaan jalan (penanda <b>GPS terkunci</b>/<b>Mencari GPS</b>) lalu ketuk tombol rana; foto langsung dianalisis. Galeri: foto dipratinjau dulu, lokasi &amp; waktu dibaca dari EXIF bila ada, lalu ketuk <b>Analisis foto</b>.',
  '<b>Hasil deteksi</b>: kategori, tingkat keparahan, <b>confidence score</b>, keterangan "Laporan #N tersimpan ke riwayat", lokasi, koordinat, dan waktu. Keyakinan &lt; 50 % memunculkan saran foto ulang. Tombol bawah: <b>Riwayat</b> dan <b>Foto lagi</b>/<b>Pilih foto lain</b>.',
  '<b>Ringkasan</b>: kartu total (rusak/normal/tingkat rusak), empat kartu kategori, donut komposisi (ketuk segmen), bar per kategori, grafik perkembangan 14 hari (ketuk kolom), dan kualitas data.',
  '<b>Riwayat</b>: kotak pencarian lokasi, chip kategori, tombol filter berisi <b>Tanggal analisis</b> (hari ini/7/30 hari) dan <b>Status hasil AI</b> (perlu dicek ulang/keyakinan ≥ 50 %). Filter dijalankan di server. Ketuk laporan untuk membuka detail; <b>Muat lebih banyak</b> untuk halaman berikutnya.',
  '<b>Profil</b> (tab Profil atau avatar kanan atas): foto profil (ketuk untuk memilih dari galeri, mengambil foto, atau menghapus), nama, username, email (bila ada), role dari server, tema Terang/Gelap/Sistem, <b>Server &amp; koneksi</b>, versi web, Kebijakan Privasi, dan <b>Keluar dari akun</b> (dengan konfirmasi). Ikon roda gigi di Beranda membuka pengaturan alamat server dan tema.',
])}
</section>
<section class="page">
<div class="three">${figure('m_hp_2.png', 'Beranda: peta &amp; legenda.', { w: '100%' })}${figure('m_hp_3.png', 'Beranda bagian bawah.', { w: '100%' })}${figure('m_hp_8.png', 'Pilihan kamera atau galeri.', { w: '100%' })}</div>
<div class="three">${figure('m_hp_4.png', 'Pratinjau foto dari galeri.', { w: '100%' })}${figure('m_hp_5.png', 'Hasil deteksi model AI asli.', { w: '100%' })}${figure('m_hp_6.png', 'Ringkasan.', { w: '100%' })}</div>
</section>
<section class="page">
<div class="three">${figure('m_hp_12.png', 'Ringkasan: grafik &amp; kualitas data.', { w: '100%' })}${figure('m_hp_7.png', 'Riwayat dengan panel filter.', { w: '100%' })}${figure('m_hp_11.png', 'Detail laporan.', { w: '100%' })}</div>
<div class="three">${figure('m_hp_9.png', 'Profil.', { w: '100%' })}${figure('m_hp_10.png', 'Beranda tema Gelap.', { w: '100%' })}<div></div></div>
${table('Pemetaan label kelas di aplikasi mobile', ['Kelas API', 'Label mobile', 'Tingkat keparahan', 'Warna penanda'], [
  ['Pothole', 'Lubang / Jalan berlubang', 'Perlu perbaikan', 'Oranye'], ['Crack', 'Retakan / Retakan jalan', 'Perlu perbaikan', 'Merah'],
  ['Surface Erosion', 'Erosi permukaan', 'Perlu dipantau', 'Ungu'], ['Normal', 'Normal / Jalan normal', 'Kondisi baik', 'Hijau'],
], { widths: ['22%', '30%', '24%', '24%'] })}
${note('Warna kategori sama di web dan mobile dan selalu disertai label teks. Bila server belum diperbarui (endpoint <code>/auth/me/</code> belum ada), halaman Profil menampilkan username dari sesi login, role "Tidak terbaca", dan pesan penyebabnya—tidak pernah menebak role Administrator.')}
</section>`);

// ═══════════ BAB 6 ADMIN ═══════════
body.push(`<section class="page">${h1('bab6', '6. Panduan Administrator')}
${h2('b6-portal', '6.1 Portal API dan dokumentasi')}
<div class="two">${figure('b01_portal_api.png', 'Portal API (<code>/</code>) berisi tautan Swagger, ReDoc, API JSON, Admin, dan daftar endpoint.')}${figure('b02_swagger.png', 'Swagger UI (<code>/api/docs/</code>) untuk mencoba setiap endpoint.')}</div>
${h2('b6-admin', '6.2 Masuk Django Admin')}
${steps(['Buka <code>https://roadpulse.iet-polinela.my.id/admin/</code>, atau pada dashboard klik <b>Buka panel admin</b> (Pengaturan) / <b>Kelola di Django Admin</b> (menu Pengguna) (versi lokal: <code>http://localhost:8000/admin/</code>). Akun admin produksi dibuat di server dengan <code>createsuperuser</code> (bagian 2.3).', 'Masuk dengan akun <i>staff/superuser</i>. Akun biasa ditolak.', 'Halaman utama menampilkan grup <b>Api › Inspection records</b>, <b>Auth Token › Tokens</b>, dan <b>Authentication and Authorization › Groups, Users</b>.'])}
<div class="two">${figure('b04_admin_nonstaff.png', 'Akun non-staff ditolak.')}${figure('b05_admin_index.png', 'Halaman utama Django Admin.')}</div>
</section>
<section class="page">
${h2('b6-record', '6.3 Mengelola record inspeksi')}
${figure('b06_admin_records.png', 'Daftar <b>Inspection records</b> (data uji).')}
${figure('b07_admin_edit.png', 'Form ubah record: Image, Class label (Crack/Pothole/Surface Erosion/Normal), Confidence score, Latitude, Longitude, Location name, Captured at. Tombol Save, Save and add another, Save and continue editing, Delete.', { w: '92%' })}
${h2('b6-pengguna', '6.4 Menu Pengguna dan tombol Kelola di dashboard')}
${figure('w30_pengguna.png', 'Menu <b>Pengguna</b> (hanya administrator) pada mode Gelap: daftar akun, role, email, tanggal daftar, status, dan tombol <b>Kelola</b>.')}
<p>Menu <b>Pengguna</b> muncul di sidebar hanya untuk akun administrator. Pill <b>Semua · Administrator · Pengguna</b> menyaring daftar. Tombol <b>Kelola</b> membuka akun tersebut di Django Admin (ganti kata sandi, nonaktifkan, atau beri status staff). Di <b>Manajemen Laporan</b> dan jendela detail laporan, administrator juga mendapat tombol <b>Kelola</b> menuju form ubah laporan.</p>
${figure('w26_pengguna_ditolak.png', 'Akun biasa yang membuka alamat <code>#pengguna</code> secara manual: server menolak (HTTP 403) dan halaman menampilkan "Akses khusus administrator".', { w: '80%' })}
${note('Mengubah <b>Class label</b> di admin adalah satu-satunya cara mengoreksi hasil AI. Ini bukan fitur verifikasi: tidak ada status laporan, dan model tidak mencatat siapa yang mengoreksi. Riwayat perubahan hanya tersedia dari log bawaan Django Admin.', 'warn')}
</section>`);

// ═══════════ BAB 7 HAPPY PATH ═══════════
body.push(`<section class="page">${h1('bab7', '7. Skenario Jalur Utama (Happy Path)')}
<p>Setiap skenario di bawah dijalankan pada instans lokal terpisah (database dan folder media sementara), memakai kode yang sama dengan aplikasi.</p>
${diagram(D.reportFlow(), 'Flowchart alur laporan kerusakan (klasifikasi foto) dari pengguna hingga hasil tersimpan, berlaku untuk web dan mobile.')}
</section>
<section class="page">
${happy('hp1', 'Login dashboard web', {
  code: 'HP-01', goal: 'Mendapatkan token API dan membuka dashboard sebagai pengguna terdaftar.',
  pre: 'Django dan proxy berjalan; akun dibuat oleh admin; frontend dibuka di <code>login.html</code>.', actor: 'Pengguna terdaftar, Administrator',
  steps: ['Isi username dan kata sandi.', 'Klik <b>Masuk</b>.', 'Tunggu pengalihan ke dashboard.'],
  input: 'Username (teks), kata sandi (teks tersembunyi).',
  process: `Browser mengirim ${code('POST /api/v1/auth/login/')} (JSON). <code>LoginView</code> memanggil <code>authenticate()</code>, lalu <code>Token.objects.get_or_create()</code>.`,
  output: `HTTP 200 ${code('{"token": "…", "username": "…"}')}; token disimpan sebagai <code>rp_token</code>.`,
  success: 'Halaman berpindah ke <code>index.html</code> dan status "API terhubung" (diuji).', proof: 'Bagian 4.1 (tangkapan layar asli) dan flowchart login di bawah.',
})}
${diagram(D.loginFlow(), 'Flowchart login web sesuai <code>frontend/js/login.js</code> dan <code>LoginView</code>.', { cls: 'half' })}
</section>
<section class="page">
${happy('hp2', 'Klasifikasi foto jalan melalui web', {
  code: 'HP-02', goal: 'Mengetahui kelas kerusakan jalan dari sebuah foto dan menyimpannya beserta lokasi.',
  pre: 'Backend & proxy berjalan, file model <code>mobilenetv2_road_damage.pt</code> tersedia, foto JPEG/PNG ≤ 10 MB.', actor: 'Pengguna terdaftar (sudah login)',
  steps: ['Klik <b>Mulai deteksi</b> atau menu <b>Deteksi jalan</b>.', 'Pilih/seret foto.', 'Klik <b>Ambil lokasi GPS</b> (opsional).', 'Klik <b>Analisis foto</b>.'],
  input: 'File foto; opsional latitude, longitude, nama lokasi, waktu foto (otomatis dari EXIF/GPS).',
  process: 'Validasi serializer → validasi ukuran/ekstensi/isi gambar → simpan record & file → koreksi orientasi EXIF, resize 224×224, normalisasi → MobileNetV2 + softmax → simpan kelas & keyakinan.',
  output: 'HTTP 201 berisi id, class_label, confidence_score, image_url, latitude, longitude, location_name, captured_at, created_at.',
  success: 'Pesan "Analisis selesai dan hasil tersimpan." dan kartu hasil tampil. Diuji: <code>Pothole/106.jpg</code> → Pothole 79,7 %, lokasi "Jalan Dokter Susilo, Bandar Lampung".',
  proof: 'Bagian 4.3 (tangkapan layar asli).',
})}
${happy('hp3', 'Melihat statistik, peta, dan riwayat', {
  code: 'HP-03', goal: 'Memantau rekap seluruh inspeksi.', pre: 'Backend berjalan; koneksi internet untuk grafik dan peta.', actor: 'Semua aktor',
  steps: ['Buka <b>Ringkasan</b>; pindah pill Overview/Kerusakan Jalan/Lokasi/Aktivitas/Kualitas Data.', 'Ubah mode dan periode grafik.', 'Buka <b>Peta</b> dan <b>Riwayat</b>; pakai pill kategori serta <b>Sebelumnya/Berikutnya</b>.'],
  input: 'Pilihan pill, periode grafik, nomor halaman.', process: '<code>/dashboard/stats/?days=N</code>, <code>/dashboard/map/</code>, <code>/dashboard/history/?page=&amp;class_label=</code>.',
  output: 'Kartu statistik dengan perubahan 7 hari, grafik, titik peta per kategori, galeri 10 laporan.', success: 'Diuji 16 Nov 2026: pill Kerusakan (4 kategori + donut), filter peta Lubang 12 → 4 titik, galeri "31 laporan · Halaman 1 dari 4", tanpa error console.', proof: 'Bagian 4.4–4.6.',
})}
</section>
<section class="page">
${happy('hp4', 'Mengunduh riwayat CSV', {
  code: 'HP-04', goal: 'Mengambil seluruh data inspeksi untuk diolah di spreadsheet.', pre: 'Minimal satu record tersimpan.', actor: 'Semua aktor',
  steps: ['Buka <b>Manajemen Laporan</b>.', 'Atur filter (opsional).', 'Klik <b>Unduh CSV</b>.'], input: 'Filter aktif.', process: 'Mengambil halaman 1 hingga <code>total_pages</code> dengan filter yang sama, menyusun CSV di browser.',
  output: '<code>roadpulse-laporan.csv</code>.', success: 'Jumlah baris = jumlah laporan yang cocok dengan filter (diuji: Lubang + perlu dicek ulang + "Hajimena" → 1 laporan).', proof: 'Bagian 4.7.',
})}
${happy('hp5', 'Deteksi jalan dari aplikasi mobile', {
  code: 'HP-05', goal: 'Memotret jalan di lapangan dan langsung memperoleh klasifikasi.', pre: 'Aplikasi terpasang: APK di Android atau Expo Go + QR Developer di iPhone (bagian 5.1), terhubung ke server produksi (status Online), internet aktif, izin kamera (dan lokasi).', actor: 'Pengguna terdaftar (sudah login di aplikasi)',
  steps: ['Ketuk tombol <b>Foto</b> di tengah navigasi.', 'Pilih <b>Ambil foto dengan kamera</b> (ketuk rana) atau <b>Pilih dari galeri</b> (lalu <b>Analisis foto</b>).', 'Tunggu "AI sedang menganalisis…".', 'Baca hasil; ketuk <b>Riwayat</b> atau <b>Foto lagi/Pilih foto lain</b>.'],
  input: 'Foto kamera/galeri (JPEG/PNG, kualitas 0,7), GPS perangkat atau EXIF foto galeri.', process: 'Sama dengan HP-02 (endpoint yang sama), dikirim via XMLHttpRequest dengan batas waktu 35 detik.',
  output: 'Layar Hasil deteksi; ringkasan, peta, &amp; riwayat dimuat ulang.', success: 'Diuji 16 Nov 2026 (render web): foto galeri → "Jalan berlubang 84,3 %", "Laporan #28 tersimpan ke riwayat".',
  proof: 'Gambar Bab 5. Alur kamera belum diverifikasi di HP fisik dalam audit ini.',
})}
${happy('hp6', 'Koreksi data oleh administrator', {
  code: 'HP-06', goal: 'Memperbaiki atau menghapus record inspeksi yang salah.', pre: 'Akun staff/superuser.', actor: 'Administrator',
  steps: ['Login di <code>https://roadpulse.iet-polinela.my.id/admin/</code>.', 'Buka <b>Inspection records</b> → pilih record.', 'Ubah field lalu <b>Save</b>, atau <b>Delete</b>.'],
  input: 'Nilai field record.', process: 'Form Django Admin memvalidasi dan menyimpan model <code>InspectionRecord</code>.', output: 'Pesan sukses Django Admin; data dashboard ikut berubah.',
  success: 'Halaman daftar & form ubah terbuka (diuji). Penyimpanan perubahan tidak dijalankan agar data uji tetap konsisten.', proof: 'Bagian 6.2–6.3 dan flowchart koreksi data pada akhir bab ini.',
})}
</section>
<section class="page">
${happy('hp7', 'Logout', {
  code: 'HP-07', goal: 'Mengakhiri sesi di browser.', pre: 'Sudah login.', actor: 'Pengguna terdaftar, Administrator',
  steps: ['Klik ikon <b>Keluar</b> di sidebar atau <b>Keluar dari akun</b> di Pengaturan.'], input: '—', process: '<code>POST /api/v1/auth/logout/</code>, hapus <code>rp_token</code> &amp; <code>rp_username</code>, pindah ke <code>login.html</code>.',
  output: 'Halaman login.', success: 'Diuji: URL menjadi <code>/login.html</code>, token kosong, akun berikutnya tidak melihat data akun sebelumnya.', proof: 'Bagian 4.10.',
})}
${happy('hp8', 'Mengganti foto profil', {
  code: 'HP-08', goal: 'Menampilkan foto pengguna di dashboard dan aplikasi mobile.', pre: 'Sudah login; foto JPEG/PNG ≤ 5 MB.', actor: 'Pengguna terdaftar, Administrator',
  steps: ['Buka <b>Pengaturan</b> (web) atau <b>Profil</b> (mobile).', 'Klik ikon kamera / <b>Ganti foto</b>, pilih foto.', 'Untuk menghapus: <b>Hapus foto</b> → konfirmasi.'],
  input: 'File foto.', process: '<code>POST /api/v1/auth/me/avatar/</code>: validasi gambar, potong persegi 512 px, simpan ulang JPEG tanpa EXIF; foto lama dihapus. <code>DELETE</code> menghapus foto.',
  output: 'Data <code>/auth/me/</code> terbaru dengan <code>avatar_url</code>.', success: 'Diuji: foto tampil di sidebar, header, dan Pengaturan; file bukan gambar ditolak; akun lain tidak melihat foto tersebut.', proof: 'Bagian 4.8, Gambar Bab 5 (Profil).',
})}
${happy('hp9', 'Mengganti tema dan latar', {
  code: 'HP-09', goal: 'Menyesuaikan tampilan dengan kenyamanan pengguna.', pre: 'Halaman login atau dashboard terbuka.', actor: 'Semua aktor',
  steps: ['Klik ikon matahari (Terang), bulan (Gelap), atau monitor (Sistem).', 'Di Pengaturan → <b>Latar bergerak</b>, pilih Video jalan, Gradien, atau Diam.'],
  input: 'Pilihan tema &amp; latar.', process: 'Disimpan di <code>localStorage</code> (<code>rp_theme</code>, <code>rp_bg</code>); token warna terpusat di <code>css/tokens.css</code>.',
  output: 'Seluruh halaman, grafik, dan peta berganti tema tanpa memuat ulang.', success: 'Diuji: tema tetap setelah refresh/logout/login ulang; mode Sistem mengikuti perubahan tema perangkat; tidak ada elemen putih mencolok di mode Gelap.', proof: 'Bagian 4.9.',
})}
${diagram(D.adminFlow(), 'Flowchart koreksi data oleh administrator. Verifikasi laporan tidak tersedia di aplikasi.', { cls: 'half' })}
</section>`);

// ═══════════ BAB 8 UNHAPPY ═══════════
body.push(`<section class="page">${h1('bab8', '8. Penanganan Error (Unhappy Path)')}
${table('Batas validasi yang ditemukan di kode', ['Aturan', 'Nilai', 'Lokasi'], [
  ['Ukuran file maksimum', '<b>10 MB</b> (10 × 1024 × 1024 byte)', '<code>preprocessor.py: validate_image(max_size_mb=10)</code>; web: <code>app.js</code> <code>10 * 1024 * 1024</code>'],
  ['Ekstensi diizinkan (server)', '<code>.jpg</code>, <code>.jpeg</code>, <code>.png</code>', '<code>validate_image()</code>'],
  ['MIME di pemilih file web', '<code>image/jpeg, image/png</code>; validasi JS hanya <code>image.*</code>', '<code>index.html</code>, <code>app.js</code>'],
  ['Isi gambar', 'Harus dapat dibuka Pillow (<code>ImageField</code> + <code>img.verify()</code>)', 'serializer & <code>validate_image()</code>'],
  ['Field wajib API', '<code>image</code>; opsional: latitude, longitude (angka), location_name (≤ 255), captured_at (ISO 8601)', '<code>ClassifyRequestSerializer</code>'],
  ['Batas waktu mobile', 'Data dashboard & peta 6 s, upload 35 s, uji alamat 3 s, nama lokasi 3 s, pemuatan peta 15 s', '<code>mobile/App.js</code>, <code>services/api.js</code>, <code>components/RoadMap.js</code>'],
], { widths: ['24%', '38%', '38%'] })}
${diagram(D.errorFlow(), 'Flowchart penanganan error saat mengirim foto, dari validasi browser hingga model AI.')}
</section>
<section class="page">
${h2('b8-form', '8.1 Form dan autentikasi')}
${unhappy('UH-01', 'Form login kosong', { trigger: 'Klik <b>Masuk</b> dengan username atau kata sandi kosong.', cause: 'Field wajib tidak diisi.', check: '<code>login.js</code>: <code>if (!username || !password)</code>', response: 'Request tidak dikirim; kotak error tampil.', message: '"Username dan kata sandi wajib diisi."', fix: 'Isi kedua field.' })}
${unhappy('UH-02', 'Username atau kata sandi salah', { trigger: 'Kredensial tidak cocok.', cause: '<code>authenticate()</code> mengembalikan <code>None</code>.', check: '<code>LoginView.post</code>', response: 'HTTP 401.', message: '"Username atau kata sandi salah"', fix: 'Periksa huruf besar/kecil; minta admin mengatur ulang kata sandi lewat Django Admin.' })}
${unhappy('UH-02b', 'Terlalu banyak percobaan login/daftar', { trigger: 'Lebih dari 10 login per menit atau 5 pendaftaran per jam dari IP yang sama.', cause: 'DRF <code>ScopedRateThrottle</code> (scope <code>login</code>/<code>register</code>).', check: '<code>LoginView</code>/<code>RegisterView</code>, <code>api/exceptions.py</code>', response: 'HTTP 429 + header <code>Retry-After</code>.', message: '"Terlalu banyak percobaan. Coba lagi dalam N detik."', fix: 'Tunggu sesuai waktu yang disebutkan. Batas dapat diubah lewat <code>THROTTLE_LOGIN</code>/<code>THROTTLE_REGISTER</code> di <code>.env</code>.' })}
${unhappy('UH-03', 'Server tidak terjangkau saat login', { trigger: 'Backend/proxy mati atau alamat salah.', cause: '<code>fetch</code> gagal (network error).', check: '<code>login.js</code> blok <code>catch</code>', response: 'Tombol aktif kembali, pesan tampil.', message: '"Tidak bisa terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi beberapa saat lagi."', fix: 'Periksa internet dan buka <code>/healthz/</code>. Produksi: periksa container di server (bagian 2.3). Lokal: jalankan <code>./start.sh</code>.' })}
${unhappy('UH-04', 'Akses Django Admin tanpa hak', { trigger: 'Login admin dengan akun non-staff.', cause: 'Akun tidak memiliki <code>is_staff</code>.', check: 'Form login bawaan Django Admin', response: 'Tetap di halaman login.', message: '"Please enter the correct username and password for a staff account. Note that both fields may be case-sensitive."', fix: 'Minta admin mengaktifkan status staff.' })}
${unhappy('UH-05', 'Header token tidak valid', { trigger: 'Request API membawa <code>Authorization: Token &lt;salah&gt;</code>.', cause: 'Token salah, kedaluwarsa, atau sudah dicabut lewat logout.', check: 'DRF <code>TokenAuthentication</code>', response: 'HTTP 401; web kembali ke <code>login.html</code>, mobile kembali ke layar Masuk.', message: '<code>{"error":"Invalid token."}</code>', fix: 'Login ulang.' })}
</section>
<section class="page">
${h2('b8-upload', '8.2 Validasi unggahan')}
${unhappy('UH-06', 'File bukan gambar (web)', { trigger: 'Memilih/menyeret file non-gambar.', cause: 'MIME tidak cocok <code>image.*</code>.', check: '<code>app.js: handleFileSelect()</code>', response: 'Pesan di bawah tombol <b>Analisis foto</b>; file tidak dipakai.', message: '"Pilih file gambar JPEG atau PNG."', fix: 'Pilih foto JPEG atau PNG.' })}
${unhappy('UH-07', 'File lebih dari 10 MB (web)', { trigger: 'Memilih foto &gt; 10 MB.', cause: 'Batas ukuran klien.', check: '<code>file.size &gt; 10 * 1024 * 1024</code>', response: 'Pesan di bawah tombol <b>Analisis foto</b>.', message: '"Ukuran foto maksimal 10 MB."', fix: 'Kompres atau perkecil foto.' })}
${unhappy('UH-08', 'Format GIF/WebP (lolos browser, ditolak server)', { trigger: 'Mengunggah gambar selain JPEG/PNG.', cause: 'Filter browser hanya <code>image.*</code>; server membatasi ekstensi.', check: '<code>validate_image()</code>', response: 'HTTP 400; pesan tampil di bawah tombol.', message: '"Only JPEG and PNG images are allowed"', fix: 'Konversi ke JPEG/PNG.' })}
${figure('w12_error_format.png', 'Pesan error format pada dashboard (tangkapan layar asli).', { w: '82%' })}
${unhappy('UH-09', 'File lebih dari 10 MB (API/mobile)', { trigger: 'Request ke API dengan file &gt; 10 MB.', cause: 'Batas server.', check: '<code>validate_image(max_size_mb=10)</code>', response: 'HTTP 400.', message: '"File size exceeds 10MB limit"', fix: 'Perkecil foto.' })}
</section>
<section class="page">
${unhappy('UH-10', 'Tanpa gambar atau gambar rusak', { trigger: 'Field <code>image</code> kosong, atau file berekstensi .jpg tetapi isinya bukan gambar.', cause: 'Validasi <code>ImageField</code> gagal.', check: '<code>ClassifyRequestSerializer</code>', response: 'HTTP 400 dengan rincian per field.', message: '"Invalid request data" + <code>"No file was submitted."</code> / <code>"Upload a valid image. The file you uploaded was either not an image or a corrupted image."</code>', fix: 'Unggah ulang foto yang valid.' })}
${unhappy('UH-11', 'Koordinat atau waktu tidak valid', { trigger: 'latitude/longitude bukan angka, atau captured_at bukan ISO 8601.', cause: 'Validasi tipe data.', check: '<code>FloatField</code>, <code>DateTimeField</code>', response: 'HTTP 400.', message: '"Invalid request data" + <code>"A valid number is required."</code> / <code>"Datetime has wrong format. Use one of these formats instead: YYYY-MM-DDThh:mm[:ss[.uuuuuu]][+HH:MM|-HH:MM|Z]."</code>', fix: 'Biarkan client mengisi otomatis; untuk API kirim angka desimal dan waktu ISO 8601.' })}
${unhappy('UH-12', 'GPS tidak tersedia (web)', { trigger: 'Izin lokasi ditolak atau perangkat tanpa GPS.', cause: 'Geolocation gagal (batas 15 s).', check: '<code>app.js: getCurrentPosition()</code>', response: 'Analisis tetap berjalan tanpa titik peta.', message: '"Izin/lokasi GPS tidak tersedia. Aktifkan lokasi perangkat lalu coba lagi." (+ " Analisis dilanjutkan tanpa titik peta.") / "Browser ini tidak mendukung akses GPS."', fix: 'Izinkan lokasi pada browser bila ingin tampil di peta.' })}
${h2('b8-ai', '8.3 Proses AI dan server')}
${unhappy('UH-13', 'Model AI tidak tersedia', { trigger: 'File <code>.pt</code> tidak ada, PyTorch tidak terpasang, atau checkpoint rusak.', cause: '<code>ModelUnavailableError</code>.', check: '<code>model_loader.load_model()</code>', response: 'Record dihapus; HTTP 503.', message: '"Trained model not found at …/mobilenetv2_road_damage.pt. Run python ai_model/train.py first." / "PyTorch and torchvision are required. Install backend/requirements.txt." / "Could not load trained model: …"', fix: 'Penyelenggara memasang dependensi atau melatih ulang model.' })}
</section>
<section class="page">
${unhappy('UH-14', 'Prediksi gagal', { trigger: 'Exception lain saat inferensi.', cause: 'Kesalahan tak terduga di pipeline AI.', check: '<code>ClassifyView</code> blok <code>except Exception</code>', response: 'Record dihapus; HTTP 500.', message: '<code>{"error": "Prediction failed", "details": "…"}</code>; web: pesan error dari server, atau "Klasifikasi gagal. Periksa server dan model."', fix: 'Coba foto lain; laporkan ke penyelenggara.' })}
${unhappy('UH-15', 'Database gagal menyimpan', { trigger: 'Database mati atau kredensial salah.', cause: 'Koneksi DB gagal.', check: '<code>ClassifyView</code>: <code>inspection.save()</code> dibungkus <code>try/except DatabaseError</code>; error lain ditangkap <code>api/exceptions.py</code>.', response: 'HTTP 503 (gagal simpan) atau 500, selalu dalam format JSON; detail dicatat di log server.', message: '"Gagal menyimpan data inspeksi ke database. Coba lagi nanti." / "Terjadi kesalahan di server. Coba lagi nanti."', fix: 'Penyelenggara memperbaiki konfigurasi database (lihat Integration Pending).' })}
${unhappy('UH-16', 'API tidak terhubung (dashboard)', { trigger: 'Server mati, internet terputus, atau alamat API salah.', cause: 'Request statistik/riwayat gagal.', check: '<code>dashboard.js: loadCore()</code>, <code>shell.js: loadMe()</code> (mencoba ulang otomatis 3 kali)', response: 'Status merah; grafik, galeri, dan tabel kosong.', message: '"API tidak terhubung", "Data tidak dapat dimuat. Periksa koneksi ke server lalu muat ulang halaman.", "Riwayat tidak dapat dimuat. Periksa koneksi ke server."', fix: 'Periksa internet, lalu muat ulang. Pengembang: pastikan layanan server berjalan.' })}
<div class="two">${figure('w13_api_offline_header.png', 'Status API tidak terhubung.')}${figure('w14_api_offline_riwayat.png', 'Riwayat saat API mati.')}</div>
${unhappy('UH-17', 'Proxy aktif, Django mati', { trigger: 'Hanya <code>node proxy.js</code> yang berjalan.', cause: 'Port 8001 tidak menerima koneksi.', check: '<code>proxy.js</code> <code>proxyReq.on(\'error\')</code>', response: 'HTTP 502.', message: '<code>{"error":"Backend server unavailable","details":"connect ECONNREFUSED 127.0.0.1:8001"}</code>', fix: 'Jalankan <code>python manage.py runserver 127.0.0.1:8001</code>.' })}
</section>
<section class="page">
${unhappy('UH-18', 'Pengguna biasa membuka menu Pengguna', { trigger: 'Akun bukan staff membuka <code>#pengguna</code> atau memanggil <code>GET /api/v1/users/</code> langsung.', cause: 'Halaman khusus administrator.', check: '<code>UserListView</code> dengan <code>IsAdminUser</code> (server)', response: 'HTTP 403; menu tetap tersembunyi.', message: '"Akses khusus administrator — Akun Anda tidak memiliki izin untuk melihat daftar pengguna."', fix: 'Minta administrator memberi status staff bila memang diperlukan.' })}
${unhappy('UH-19', 'Foto profil ditolak', { trigger: 'Memilih file bukan JPEG/PNG atau &gt; 5 MB.', cause: 'Validasi browser &amp; server.', check: '<code>shell.js: uploadAvatar()</code>, <code>MeAvatarView</code>', response: 'Foto lama tetap dipakai.', message: '"Gunakan foto JPEG atau PNG." / "Ukuran foto maksimal 5 MB." / "Foto tidak dapat dibaca. Gunakan JPEG atau PNG lain."', fix: 'Pilih foto JPEG/PNG yang lebih kecil.' })}
${unhappy('UH-20', 'Data akun belum terbaca', { trigger: 'Server lama (belum ada <code>/auth/me/</code>) atau server belum siap saat halaman dibuka.', cause: 'HTTP 404 atau koneksi gagal.', check: '<code>shell.js: loadMe()</code>, <code>mobile/App.js: loadMe()</code>', response: 'Nama diambil dari sesi login akun ini; role "Tidak terbaca"; tidak pernah menebak Administrator.', message: '"Server belum diperbarui (endpoint /auth/me/ belum ada)…" / "Tidak dapat terhubung ke server."', fix: 'Deploy backend terbaru; di mobile ketuk <b>Coba lagi</b> atau periksa <b>Server &amp; koneksi</b>.' })}
${h2('b8-mobile', '8.4 Aplikasi mobile')}
${table('Pesan error aplikasi mobile (dari mobile/App.js, screens/, components/)', ['Kondisi pemicu', 'Respons & pesan', 'Solusi'], [
  ['Login: username/kata sandi salah', 'Kolom kata sandi bergaris merah + "Username atau kata sandi salah"', 'Periksa ejaan, atau daftar akun baru.'],
  ['Login/daftar: kolom kosong atau tidak valid', '"Username wajib diisi." / "Kata sandi wajib diisi." / "Username 3–30 karakter." / "Hanya huruf, angka, titik, dan garis bawah." / "Minimal 8 karakter." / "Kata sandi tidak sama."', 'Perbaiki kolom yang ditandai merah.'],
  ['Daftar: ditolak server', '"Username sudah dipakai. Coba yang lain." atau pesan validator kata sandi Django (mis. terlalu umum / seluruhnya angka / mirip username)', 'Pilih username lain atau kata sandi yang lebih kuat.'],
  ['Login/daftar: server tidak terjangkau', '"Gagal terhubung ke server. Pastikan HP dan komputer satu Wi-Fi." / "Server tidak merespons. Periksa koneksi lalu coba lagi." / "Server belum mendukung pendaftaran. Perbarui backend." (HTTP 404)', 'Periksa internet HP; di <b>Pengaturan</b> ketuk <b>Pakai server resmi</b> → <b>Simpan &amp; hubungkan</b>. Versi lokal: jalankan <code>./start.sh</code> dan samakan Wi-Fi.'],
  ['Expo Go: <i>Project is incompatible with this version of Expo Go</i>', 'Layar error di Expo Go setelah memindai QR', 'Perbarui Expo Go di Play Store/App Store ke versi terbaru (mendukung SDK 58), lalu pindai ulang QR.'],
  ['Expo Go: <i>Could not connect to development server</i> / <i>Something went wrong</i>', 'Layar merah atau abu-abu saat membuka QR', 'Sesi Expo Developer belum/tidak aktif atau QR sudah kedaluwarsa. Hubungi PIC Developer di grup WA untuk QR baru; sementara itu pakai versi web di browser HP.'],
  ['iPhone: QR tidak membuka Expo Go', 'Kamera tidak menampilkan <b>Open in Expo Go</b>', 'Pastikan Expo Go sudah terpasang dan pernah dibuka sekali; atau tempel tautan <code>exp://</code> di <b>Enter URL manually</b>.'],
  ['Izin kamera ditolak', 'Alert "Izin Kamera Dibutuhkan" — "Mohon izinkan akses kamera untuk mendeteksi jalan."', 'Izinkan kamera di pengaturan ponsel.'],
  ['Kamera gagal dibuka', 'Alert "Kamera tidak tersedia" — pesan sistem atau "Gagal membuka kamera."', 'Tutup aplikasi lain yang memakai kamera, buka ulang.'],
  ['Foto gagal diambil', 'Alert "Gagal Mengambil Foto" — pesan sistem atau "Coba arahkan ulang kamera lalu ambil foto lagi."', 'Ulangi pengambilan.'],
  ['Server tidak terjangkau (Beranda/Ringkasan/Riwayat)', 'Kartu "Server tidak terjangkau" / "Statistik belum bisa dimuat" / "Riwayat tidak dapat dimuat dari server." dengan tombol <b>Coba lagi</b>', 'Periksa internet; buka Profil → <b>Server &amp; koneksi</b> lalu pakai server resmi.'],
  ['Galeri tidak dapat dibuka', 'Alert "Galeri tidak dapat dibuka"', 'Izinkan akses foto di pengaturan HP.'],
  ['Foto galeri tanpa GPS', 'Pratinjau: "Foto ini tidak memiliki data GPS, sehingga tidak akan muncul di peta."', 'Tetap dapat dianalisis; aktifkan lokasi kamera untuk foto berikutnya.'],
  ['Foto profil gagal disimpan', 'Alert "Foto profil gagal disimpan" + pesan server', 'Pilih JPEG/PNG ≤ 5 MB.'],
  ['Upload gagal/timeout', 'Kartu "Analisis gagal" berisi "Upload timeout." / "Gagal mengirim gambar ke server." / pesan <code>error</code> dari server + alamat server', 'Periksa koneksi, ulangi foto.'],
  ['Respons bukan JSON', '"Respon tidak valid (&lt;kode HTTP&gt;)"', 'Pastikan alamat mengarah ke proxy RoadPulse.'],
  ['Alamat server kosong', 'Alert "Alamat kosong"', 'Ketuk <b>Pakai server resmi</b> (<code>https://roadpulse.iet-polinela.my.id</code>), atau IP LAN komputer untuk versi lokal.'],
  ['Tampilan web masih versi lama setelah pembaruan', 'Fitur baru belum terlihat; peta "Access blocked"', 'Muat ulang paksa <b>Ctrl+Shift+R</b> / <b>Cmd+Shift+R</b> (cache browser/Cloudflare).'],
  ['Izin lokasi ditolak', 'Kartu Lokasi Anda <b>Izin lokasi ditolak</b>; di kamera "Mencari GPS"; koordinat "GPS belum tersedia" dan lokasi "Bandar Lampung, Lampung"', 'Izinkan lokasi agar titik muncul di peta.'],
  ['Peta tidak termuat (tanpa internet/timeout 15 s)', '"Peta tidak dapat dimuat" — "Peta tidak merespons. Periksa koneksi internet HP." / "Tile peta OpenStreetMap gagal dimuat." / "Pustaka peta tidak dapat diunduh." + tombol <b>Coba lagi</b>', 'Aktifkan internet HP, ketuk Coba lagi.'],
  ['Titik peta gagal diambil dari server', '"Titik peta gagal dimuat: &lt;pesan&gt;" di bawah peta', 'Periksa koneksi server, tarik untuk segarkan.'],
  ['Halaman riwayat berikutnya gagal', '"Gagal memuat halaman berikutnya: &lt;pesan&gt;"', 'Ketuk Muat lebih banyak lagi.'],
  ['Filter riwayat tanpa hasil', '"Tidak ada yang cocok — Coba ubah kata kunci atau filter." + tombol <b>Atur ulang filter</b>', 'Ubah kata kunci/filter.'],
  ['Keyakinan model &lt; 50 %', 'Kotak "Hasil kurang yakin, sebaiknya foto ulang" + tombol <b>Foto ulang</b> (hasil tetap tersimpan); di riwayat & detail angka keyakinan berwarna kuning dan "hasil ini sebaiknya dicek ulang"', 'Foto lebih dekat, terang, tidak buram.'],
], { widths: ['24%', '48%', '28%'] })}
${h2('b8-lain', '8.5 Kondisi lain')}
${table('Perilaku data tidak ditemukan dan request tidak valid', ['Kondisi', 'Respons nyata', 'Keterangan'], [
  ['Endpoint tidak ada (mis. <code>/api/v1/laporan/</code>)', 'HTTP 404', 'Halaman 404 bawaan Django.'],
  ['<code>GET /api/v1/classify/</code>', 'HTTP 405 <code>{"detail":"Method \\"GET\\" not allowed."}</code>', 'Klasifikasi hanya menerima POST.'],
  ['Riwayat <code>?page=999</code> atau <code>?page=abc</code>', 'HTTP 200, mengembalikan halaman terakhir/pertama', '<code>Paginator.get_page()</code> tidak mengembalikan 404.'],
  ['Riwayat <code>?date_from=kemarin</code>', 'HTTP 400 "Format date_from harus YYYY-MM-DD."', 'Tanggal wajib format ISO.'],
  ['Statistik <code>?days=999</code>', 'HTTP 200 dengan periode bawaan 14 hari', 'Hanya 7/14/30/90 yang diterima.'],
  ['Login API dengan body kosong', 'HTTP 401 "Username atau kata sandi salah"', 'Validasi kosong hanya di frontend.'],
  ['Peta tanpa internet', '"Peta tidak dapat dimuat. Periksa koneksi internet."', 'Leaflet dimuat dari CDN.'],
  ['Belum ada data', '"Belum ada laporan pada periode ini." (grafik) / "Belum ada laporan untuk kategori ini." (galeri) / "Tidak ada laporan yang cocok dengan filter." (Manajemen Laporan) / "Belum ada foto dengan data GPS…" (peta) / mobile "Belum ada laporan", "Tidak ada yang cocok"', 'Kondisi kosong normal.'],
], { widths: ['30%', '40%', '30%'] })}
</section>`);

// ═══════════ BAB 9 NOTES FOR TESTER ═══════════
body.push(`<section class="page landscape-ish">${h1('bab9', '9. Notes for Tester')}
<p>Status ditentukan dari pemeriksaan kode <b>dan</b> pengujian nyata pada 30 Oktober 2026. Sejak 3 November 2026 proyek memiliki <b>18 automated test</b> (<code>cd backend &amp;&amp; venv311/bin/python manage.py test api</code>, lolos juga di PostgreSQL pada 6 November 2026 → "Ran 18 tests … OK") yang menguji klasifikasi (model ditiru), validasi unggahan, error database/model dalam format JSON, statistik, riwayat, peta, login, daftar, dan pembatasan percobaan. Pengujian lain di bawah dilakukan secara manual/skrip oleh penyusun.</p>
${table('Ringkasan pengujian yang benar-benar dijalankan', ['Pengujian', 'Hasil'], [
  ['Django system check (PostgreSQL & SQLite)', 'Lolos, 0 isu'],
  ['Akurasi AI pada 377 gambar validasi (split 80/20, seed 42 seperti <code>train.py</code>)', '<b>84,1 %</b> (317/377), 0 error; per kelas: Normal 100 %, Crack 84,6 %, Surface Erosion 82,9 %, Pothole 72,1 %'],
  ['Latensi inferensi (CPU)', 'Median 58 ms, maksimum ±1,05 s per gambar'],
  ['Endpoint classify: JPEG, PNG RGBA, grayscale, EXIF terputar, 4000×3000', 'HTTP 201 untuk semua'],
  ['Endpoint classify: rusak, GIF, &gt; 10 MB, tanpa gambar, model hilang', '400, 400, 400, 400, 503 (tanpa record tersisa)'],
  ['Alur web end-to-end di Chrome (login, upload, hasil, statistik, peta, riwayat, CSV, logout)', 'Berhasil; tangkapan layar pada Bab 4'],
  ['Bundling aplikasi mobile desain baru (Android & iOS, <code>npx expo export</code>, 3 Nov 2026)', 'Berhasil; <b>tidak diuji di perangkat</b>'],
  ['<b>16 Nov 2026</b> · 37 automated test backend (SQLite &amp; PostgreSQL) + <code>check --deploy</code> + validasi skema OpenAPI', 'Lolos semua, 0 isu'],
  ['<b>16 Nov 2026</b> · E2E dashboard web di Chrome: daftar akun, role Pengguna tanpa menu admin, pills, grafik, peta, galeri, Manajemen Laporan + filter, 403 menu Pengguna, deteksi AI, login admin, foto profil, tema Terang/Gelap/Sistem, reduced-motion, lebar 390/820/1280 px', 'Lolos, 0 error console'],
  ['<b>16 Nov 2026</b> · Aplikasi mobile via render web: masuk, Beranda + peta, Ringkasan, Riwayat + filter server, detail, galeri → deteksi AI, Profil + foto, ganti akun admin; bundle Android &amp; iOS', 'Lolos; kamera &amp; perangkat fisik belum diuji'],
], { widths: ['62%', '38%'] })}
${h2('b9-complete', '9.1 Complete / siap diuji')}
${tnTable('Fitur complete', [
  tn('Klasifikasi foto (web/API)', S.ok, 'ClassifyView + model_loader; diuji 201', 'Hasil instan & tersimpan', 'Akurasi model ±84 %', 'Unggah 1 foto per kelas dari <code>dataset/</code>; bandingkan label'),
  tn('Statistik, peta, riwayat', S.ok, '3 endpoint dashboard + periode grafik; diuji di Chrome', 'Rekap data terkini', 'Peta perlu internet', 'Ubah periode 7/14/30/90; pill kategori di Peta &amp; Riwayat'),
  tn('Manajemen Laporan &amp; CSV', S.ok, 'Filter di server (q, class_label, tanggal, confidence) + downloadReport()', 'Data dapat dicari &amp; diolah di Excel', 'CSV mengikuti filter aktif', 'Saring → bandingkan jumlah baris CSV dengan ringkasan'),
  tn('Identitas, role, menu admin', S.ok, '/auth/me/, /users/ (IsAdminUser); test RoleTests', 'Akun baru tidak pernah tampil sebagai Admin', '—', 'Daftar akun baru → cek role; buka #pengguna → 403'),
  tn('Foto profil', S.ok, 'MeAvatarView; test AvatarTests', 'Identitas visual akun', 'EXIF dibuang, 512 px', 'Unggah/ganti/hapus; file bukan gambar'),
  tn('Tema &amp; latar bergerak', S.ok, 'tokens.css, theme.js; E2E tema', 'Nyaman siang/malam', 'Video 1080p ±13,5 MB sekali unduh', 'Light/Dark/System, refresh, reduced-motion'),
  tn('Validasi unggahan', S.ok, 'validate_image + serializer; diuji', 'Pesan jelas', 'Pesan server berbahasa Inggris', 'UH-06 s.d. UH-11'),
  tn('Django Admin', S.ok, 'admin.py; daftar & form diuji via 8000 (proxy) dan 8001', 'Koreksi data', 'Hanya akun staff/superuser', 'Ubah class_label → cek dashboard'),
  tn('Dokumentasi API', S.ok, '/api/docs/, /api/redoc/, /api/schema/ (schema valid)', 'Uji API mandiri', '—', 'Jalankan POST classify dari Swagger'),
])}
</section>
<section class="page">
${h2('b9-partial', '9.2 Partially complete / memiliki keterbatasan')}
${tnTable('Fitur parsial', [
  tn('Login & logout web', S.ok, 'authFetch() di semua request; logout mencabut token di server', '—', 'Token lama ditolak (401) setelah logout', 'Logout → buka index.html langsung (diarahkan ke login)'),
  tn('Aplikasi mobile', S.part, 'Bundle Android/iOS lolos; tanpa uji perangkat', 'Perilaku di ponsel belum terbukti', 'Android: APK 1.0.0 (bagian 5.1A). iPhone: Expo Go saat sesi uji bersama Developer. Tidak perlu satu jaringan', 'HP-05 di Android & iOS; uji ganti Wi-Fi, tema Terang/Gelap, peta, filter riwayat'),
  tn('Akurasi kelas Pothole', S.part, 'Recall 72,1 %; 17/68 terbaca Surface Erosion', 'Lubang dapat terlewat', 'Heuristik "pothole basah" tidak pernah aktif pada data validasi', 'Uji foto lubang basah/berlumpur'),
  tn('Waktu foto (web)', S.part, 'EXIF, cadangan <code>file.lastModified</code>', 'Waktu bisa tidak sesuai saat pemotretan', 'Foto hasil kirim ulang kehilangan EXIF', 'Unggah foto tanpa EXIF; bandingkan waktu'),
  tn('Bahasa antarmuka web', S.ok, 'Diseragamkan ke Bahasa Indonesia (3 Nov 2026): judul, tombol, label kelas, pesan unggah', 'Pesan validasi dari server (mis. "Only JPEG and PNG images are allowed") masih berbahasa Inggris', '—', 'Telusuri semua teks UI'),
])}
${h2('b9-not', '9.3 Not implemented / belum tersedia')}
${tnTable('Fitur yang tidak ditemukan', [
  tn('Registrasi akun', S.ok, '<code>RegisterView</code> + tab Daftar di web &amp; mobile; dibatasi 5/jam per IP', 'Siapa pun dapat membuat akun biasa', 'Akun baru bukan staff', 'Daftar di web → login di mobile; username kembar; percobaan ke-6 dalam satu jam → HTTP 429'),
  tn('Verifikasi & status laporan', S.no, 'Tidak ada field status di model', 'Tidak bisa melacak tindak lanjut', 'Koreksi hanya via admin', '—'),
  tn('Role pelapor/verifikator', S.no, 'Tidak ada grup/permission khusus', '—', '—', '—'),
  tn('Edit/hapus dari dashboard', S.no, 'Tidak ada endpoint PUT/DELETE', 'Harus lewat admin', '—', '—'),
  tn('Filter & pencarian riwayat', S.ok, '<b>Tersedia sejak v1.4</b>: parameter q, class_label, date_from, date_to, confidence di server; dipakai web &amp; mobile', '—', '—', 'Filter mobile → bandingkan dengan Manajemen Laporan web'),
  tn('Status penanganan laporan', S.no, 'Tidak ada field status; ditampilkan "Belum dicatat sistem"', 'Belum bisa melacak tindak lanjut', 'Butuh migrasi database', '—'),
  tn('Login & daftar di mobile', S.ok, '<code>LoginScreen.js</code>, <code>RegisterView</code>; sesi di AsyncStorage; token dikirim di setiap request (<code>services/api.js</code>)', '—', 'Akun mobile juga bisa login web', 'Daftar akun baru → keluar → masuk lagi; username kembar; kata sandi lemah'),
  tn('Reset kata sandi; notifikasi', S.no, 'Tidak ada kode terkait', '—', '—', '—'),
  tn('Automated tests', S.ok, '37 test backend (<code>api/tests.py</code>), lulus di SQLite &amp; PostgreSQL', 'Belum ada test frontend/mobile otomatis di repo', 'Jalankan sebelum commit', '<code>manage.py test api</code>'),
])}
</section>
<section class="page">
${h2('b9-pending', '9.4 Integration pending / integrasi belum selesai')}
${tnTable('Integrasi yang belum selesai', [
  tn('Database', S.ok, '<b>Selesai 6 Nov 2026</b>: PostgreSQL 18 (<code>Roadpulse_db</code>) aktif dan dipakai <code>./start.sh</code>. Data SQLite (3 akun, 3 token, 24 record) dipindahkan dengan <code>dumpdata</code>/<code>loaddata</code>; 18 test lolos', '—', 'SQLite tetap tersedia: <code>DB_ENGINE=sqlite ./start.sh</code>; backup di <code>backend/db_backups/</code>', 'HP-02 lalu cek record baru di pgAdmin'),
  tn('Konfigurasi sensitif', S.pend, '<code>backend/.env</code> ter-track di Git', 'Risiko kebocoran kredensial', 'Isi tidak dibuka dalam audit ini', 'Pastikan <code>.env</code> tidak lagi di-commit'),
  tn('Ikon aplikasi mobile', S.ok, 'Ikon mahkota Siger di atas emerald (<code>icon.png</code>, adaptive icon Android + monokrom, favicon); <code>app.json</code> memakai <code>#20C997</code>', '—', '—', 'Lihat ikon di layar utama HP setelah build'),
  tn('Deploy produksi', S.ok, '<b>Selesai 11 Nov 2026</b>: Docker di server kampus, HTTPS via Cloudflare, <code>https://roadpulse.iet-polinela.my.id</code>; healthz, login, API, admin, privacy HTTP 200 (dicek ulang 13 Nov 2026)', '—', 'APK Android 1.0.0 sudah dibuat 27 Nov 2026 (<code>eas build -p android --profile preview</code>); iPhone masih lewat Expo Go', 'Buka alamat produksi, daftar, unggah foto'),
  tn('Pembaruan v1.4', S.ok, 'Sudah online: dicek 27 Nov 2026, <code>/api/v1/auth/me/</code> &amp; <code>/api/v1/users/</code> tanpa token = HTTP 401 (bukan 404)', '—', 'Fitur v1.4 boleh diuji langsung di server produksi', 'Buka <code>/api/v1/auth/me/</code> tanpa token → 401'),
])}
${h2('b9-issues', '9.5 Known issues / masalah yang diketahui')}
${tnTable('Masalah yang diketahui', [
  tn('KI-01 Admin lewat proxy', S.ok, '<b>Diperbaiki 3 Nov 2026</b>: proxy meneruskan header Host asli; IP LAN otomatis diizinkan saat DEBUG dan sejak 6 Nov 2026 dibaca ulang tiap request, sehingga pindah Wi-Fi/hotspot tidak memerlukan restart. Login via 8000 tidak lagi 403', '—', '—', 'Login admin via <code>http://&lt;IP-LAN&gt;:8000/admin/</code>'),
  tn('KI-02 Token tidak valid', S.ok, 'Token salah/dicabut → 401; web & mobile otomatis kembali ke login', '—', '—', 'UH-05'),
  tn('KI-03 Gagal simpan DB', S.ok, '<b>Diperbaiki 3 Nov 2026</b>: <code>save()</code> dalam <code>try</code> + <code>api/exceptions.py</code>; diuji di <code>api/tests.py</code>', 'HTTP 503 JSON dengan pesan jelas', '—', 'Matikan DB → unggah foto'),
  tn('KI-04 Hasil keyakinan rendah', S.issue, 'Contoh data uji: Crack/1002.jpg → Surface Erosion 43 %', 'Klasifikasi bisa keliru', 'Web &amp; mobile memperingatkan &lt; 50 %; terlihat di filter "Perlu dicek ulang"', 'Bandingkan label asli vs hasil'),
  tn('KI-05 Pagination', S.issue, 'page di luar rentang → 200 halaman terakhir', 'Tidak ada pesan "tidak ditemukan"', 'Perilaku Django Paginator', '<code>?page=999</code>'),
])}
</section>`);

// ═══════════ BAB 10 PENUTUP ═══════════
body.push(`<section class="page">${h1('bab10', '10. Penutup')}
${h2('b10-ringkas', '10.1 Ringkasan penggunaan')}
${steps(['Pengguna membuka <code>https://roadpulse.iet-polinela.my.id</code> dari komputer atau HP, lalu daftar/masuk. (Versi lokal untuk pengembang: <code>./start.sh</code>.)', 'Petugas memotret jalan dengan aplikasi mobile atau mengunggah foto di dashboard web; lokasi diambil dari GPS.', 'Sistem mengklasifikasikan foto ke Crack, Pothole, Surface Erosion, atau Normal beserta tingkat keyakinan.', 'Hasil dapat dipantau lewat statistik, peta, riwayat, dan file CSV.', 'Administrator mengoreksi atau menghapus data lewat Django Admin (<code>https://roadpulse.iet-polinela.my.id/admin/</code>).'])}
${h2('b10-dev', '10.2 Catatan pengembangan')}
<ul class="dev">
<li><b>Prioritas tinggi:</b> database aktif sudah PostgreSQL (kata sandi lokal <code>roadpulse</code>, ganti dengan yang kuat di server); keluarkan <code>backend/.env</code> dan <code>db.sqlite3</code> dari Git dan ganti kredensialnya; aplikasi sudah dideploy (11 Nov 2026); berikutnya buat APK dengan EAS Build agar aplikasi mobile tidak bergantung pada laptop.</li>
<li><b>Keamanan & akses:</b> data sudah wajib login dan unggah dibatasi per akun (<code>THROTTLE_CLASSIFY</code>); pertimbangkan masa berlaku token dan peran pelapor/verifikator.</li>
<li><b>Fitur laporan:</b> filter riwayat sudah tersedia (v1.4); berikutnya tambahkan field status penanganan dan alur verifikasi bila dibutuhkan dinas, serta pencatatan akun pelapor pada setiap laporan.</li>
<li><b>Kualitas AI:</b> tambah foto lubang basah/berlumpur/malam dari lapangan, lalu latih ulang dengan <code>ai_model/train.py</code> dan bandingkan memakai <code>--eval</code>.</li>
<li><b>Kualitas perangkat lunak:</b> tambah test untuk frontend/mobile dan uji aplikasi di HP Android &amp; iPhone sungguhan.</li>
</ul>
${h2('b10-lampiran', 'Lampiran A · Daftar endpoint API')}
${table('Endpoint API', ['Method', 'Endpoint', 'Fungsi', 'Akses'], [
  ['GET', '<code>/api/v1/</code>', 'Daftar endpoint', 'Publik'],
  ['POST', '<code>/api/v1/classify/</code>', 'Klasifikasi foto (multipart), maks. 120/jam per akun', 'Token'],
  ['GET', '<code>/api/v1/dashboard/stats/?days=7|14|30|90</code>', 'Total, distribusi, 5 terbaru, tren harian per kategori, perubahan 7 hari, kualitas data', 'Token'],
  ['GET', '<code>/api/v1/dashboard/history/?page=N</code>', 'Riwayat 10 per halaman; filter opsional <code>q</code>, <code>class_label</code>, <code>date_from</code>, <code>date_to</code>, <code>confidence=low|high</code>', 'Token'],
  ['GET', '<code>/api/v1/dashboard/map/</code>', 'Titik ber-GPS (maks. 1000)', 'Token'],
  ['POST', '<code>/api/v1/auth/login/</code>', 'Token login', 'Publik'],
  ['POST', '<code>/api/v1/auth/register/</code>', 'Daftar akun biasa + token (HTTP 201)', 'Publik'],
  ['POST', '<code>/api/v1/auth/logout/</code>', 'Mencabut token (HTTP 204)', 'Token'],
  ['GET', '<code>/api/v1/auth/me/</code>', 'Identitas akun: username, nama, email, role, foto profil', 'Token'],
  ['POST / DELETE', '<code>/api/v1/auth/me/avatar/</code>', 'Unggah (JPEG/PNG ≤ 5 MB) / hapus foto profil sendiri', 'Token'],
  ['GET', '<code>/api/v1/users/</code>', 'Daftar akun (maks. 500)', 'Staff'],
  ['GET', '<code>/privacy/</code>, <code>/healthz/</code>', 'Kebijakan Privasi; health check server & database', 'Publik'],
  ['GET', '<code>/api/docs/</code>, <code>/api/redoc/</code>, <code>/api/schema/</code>', 'Dokumentasi OpenAPI', 'Publik'],
  ['—', '<code>/admin/</code>', 'Django Admin', 'Staff'],
], { widths: ['10%', '42%', '33%', '15%'] })}
${h2('b10-glos', 'Lampiran B · Istilah')}
${table('Glosarium', ['Istilah', 'Arti'], [
  ['API', 'Antarmuka yang dipakai web dan mobile untuk bertukar data dengan server.'],
  ['Proxy', 'Program perantara (<code>proxy.js</code>) yang membuka port 8000 ke jaringan dan meneruskan ke Django.'],
  ['Confidence / keyakinan', 'Probabilitas softmax kelas terpilih (0–100 %), bukan jaminan kebenaran.'],
  ['EXIF', 'Metadata foto (waktu, GPS, orientasi) yang disimpan kamera.'],
  ['Token', 'Kode akses yang diberikan saat login dan disimpan di browser.'],
  ['Role', 'Peran akun dari server: <b>Administrator</b> (staff/superuser) atau <b>Pengguna</b>.'],
  ['Navigation pills', 'Deretan tombol membulat di bawah judul halaman untuk sub-halaman atau filter.'],
  ['Deploy', 'Memasang aplikasi di server agar dapat diakses lewat internet. RoadPulse dideploy di <code>https://roadpulse.iet-polinela.my.id</code>.'],
  ['IP LAN', 'Alamat komputer di jaringan lokal (mis. 192.168.x.x) yang dipakai ponsel untuk menjangkau server.'],
], { widths: ['24%', '76%'] })}
</section>`);

// ═══════════ TOC & CSS ═══════════
const tocHtml = toc.filter(([lvl]) => lvl <= 2).map(([lvl, id, t]) =>
  `<div class="toc-row l${lvl}"><a href="#${id}">${t}</a><span class="dots"></span><span class="pg">${tocPages[id] || ''}</span></div>`).join('');

const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>User Manual RoadPulse</title><style>${css}</style></head>
<body>${body.join('\n').replace('__TOC__', tocHtml)}</body></html>`;
fs.writeFileSync(path.join(__dirname, 'manual.html'), html);
fs.writeFileSync(path.join(__dirname, 'toc_entries.json'), JSON.stringify(toc));
console.log('manual.html written:', fig, 'figures,', tab, 'tables,', toc.length, 'toc entries');
