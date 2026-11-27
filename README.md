<div align="center">

# 🛣️ RoadPulse

**Sistem Klasifikasi Kerusakan Jalan Berbasis AI — Kota Bandar Lampung**

Foto permukaan jalan → model MobileNetV2 mengenali **Lubang, Retakan, Erosi Permukaan, atau Normal** → hasil tersimpan bersama lokasi GPS dan tampil di dashboard web & aplikasi mobile.

[![Online](https://img.shields.io/badge/online-roadpulse.iet--polinela.my.id-2f7568)](https://roadpulse.iet-polinela.my.id)
![Django](https://img.shields.io/badge/Django-4.2-234d44)
![PyTorch](https://img.shields.io/badge/PyTorch-2.2-234d44)
![Expo](https://img.shields.io/badge/Expo_SDK-58-234d44)
![Tests](https://img.shields.io/badge/tests-37_passing-2a8d6a)

🌐 **https://roadpulse.iet-polinela.my.id** · 📘 [User Manual (PDF)](USERMANUAL/USERMANUAL_RoadPulse.pdf) · 🎬 [Video demo](docs/demo/Video_Demo_RoadPulse.mp4)

</div>

---

## 👥 Kelompok 12

| Nama | NPM |
|---|---|
| Bagas Aryaputra | 24782007 |
| Dito Gilang Permadi | 24782073 |
| Laika Apriyadi | 24782079 |
| M. Davin Rahadian | 24782084 |

**Dosen pengampu:** Ir. Nurul Qomariyah, S.Kom., M.Kom. · Dian Ayu Afifah, S.Si., M.Sc.
**Mata kuliah:** Pemrograman Internet (Internet Programming 2)
**Program Studi Teknologi Rekayasa Internet · Jurusan Teknologi Informasi · Politeknik Negeri Lampung · 2026**

---

## 📸 Tampilan

| Dashboard web | Mode gelap |
|---|---|
| ![Dashboard web](USERMANUAL/source/img/w04_dashboard_hero.png) | ![Mode gelap](USERMANUAL/source/img/w29_gelap.png) |

| Beranda mobile | Hasil deteksi AI | Profil |
|---|---|---|
| <img src="USERMANUAL/source/img/m_hp_2.png" width="230"> | <img src="USERMANUAL/source/img/m_hp_5.png" width="230"> | <img src="USERMANUAL/source/img/m_hp_9.png" width="230"> |

---

## 🎯 Fitur

**Klasifikasi AI** — 4 kelas kondisi jalan, lengkap dengan tingkat keyakinan (di bawah 50 % ditandai "perlu dicek ulang"):

| Kelas | Label | Tingkat |
|---|---|---|
| `Pothole` | Lubang | Perlu perbaikan |
| `Crack` | Retakan | Perlu perbaikan |
| `Surface Erosion` | Erosi permukaan | Perlu dipantau |
| `Normal` | Normal | Kondisi baik |

**Dashboard web** (`frontend/`)
- Sidebar, navigation pills, dan *bento grid*: kartu statistik dengan perubahan 7 hari, kartu akses cepat, grafik per tanggal/kategori (7/14/30/90 hari).
- Deteksi foto (GPS & waktu dari EXIF), peta Leaflet dengan filter kategori, galeri riwayat, detail laporan.
- **Manajemen Laporan**: cari lokasi, filter kategori/tanggal/keyakinan AI di server, ekspor CSV sesuai filter.
- **Pengaturan**: foto profil, hak akses akun, tema **Terang/Gelap/Sistem**, latar bergerak (video jalan/gradien/diam).
- Menu **Pengguna** khusus administrator — diperiksa server, bukan hanya disembunyikan.

**Aplikasi mobile** (`mobile/`, Expo)
- Navigasi Beranda · Ringkasan · **Foto** · Riwayat · Profil; deteksi dari **kamera atau galeri**.
- Beranda dengan peta interaktif & lokasi pengguna, ringkasan dengan grafik, riwayat dengan pencarian & filter server.
- Profil dengan foto, role dari server, tema, dan pengaturan server.

**Backend** (`backend/`)
- Django REST API + model PyTorch, login token, pendaftaran akun (selalu role Pengguna), batas percobaan per IP/akun.
- Identitas & role dari `GET /api/v1/auth/me/`; daftar pengguna khusus `is_staff`.
- Dokumentasi API: Swagger UI / ReDoc / OpenAPI.

---

## 🏗️ Arsitektur

**Produksi (server kampus)** — semua di Docker, satu domain:

```
Browser / HP ─► Cloudflare (HTTPS) ─► nginx server ─► Caddy (web, /media, /static)
                                                        └─► Django + Gunicorn + model AI ─► PostgreSQL 16
```

**Lokal (pengembangan)**:

```
 HP (Expo Go) ──┐
                ├──►  proxy.js  0.0.0.0:8000  ──►  Django  127.0.0.1:8001  ──►  PostgreSQL :5432
 Browser ───────┘     (LAN, CORS)                   (API + model AI)            (atau SQLite)

 Dashboard web  http://localhost:3000     Metro / Expo  port 8081
```

---

## 📁 Struktur Proyek

```
RoadPulse/
├── backend/            # Django: api/ (endpoint, model, test), ai_model/ (MobileNetV2), roadpulse/ (settings)
├── frontend/           # Dashboard web: index.html, login.html, css/ (tokens.css = tema), js/, assets/
├── mobile/             # Aplikasi Expo: App.js, screens/, components/, services/, theme/
├── deploy/             # Docker Compose produksi (VPS & server kampus), Caddy, nginx, README deploy
├── USERMANUAL/         # User Manual .pdf & .docx + source/ untuk membangun ulang
├── docs/               # Laporan, panduan deploy, dokumen desain mobile, quiz, video demo
├── dataset/            # Foto training: Crack/, Normal/, Pothole/, Surface Erosion/
└── start.sh            # Menjalankan semua layanan lokal dengan satu perintah
```

---

## 🛠️ Tech Stack

| Bagian | Teknologi |
|---|---|
| Backend | Python 3.11, Django 4.2.7, Django REST Framework 3.14, drf-spectacular 0.28, Gunicorn |
| AI | PyTorch 2.2.2, torchvision 0.17.2, MobileNetV2 (akurasi validasi ±85 %) |
| Database | PostgreSQL 16 (produksi), PostgreSQL/SQLite (lokal) |
| Web | HTML/CSS/JS tanpa framework, Chart.js 4.4, Leaflet 1.9.4 + OpenStreetMap, exifr |
| Mobile | Expo SDK 58, React Native 0.88, React 19.3, expo-camera, expo-image-picker, react-native-svg, react-native-webview |
| Deploy | Docker Compose, Caddy 2.8, nginx, Cloudflare |

---

## 🚀 Menjalankan Secara Lokal

**Prasyarat (macOS):** Python 3.11, Node.js ≥ 20, PostgreSQL (atau SQLite), dan Expo Go di HP. File model `backend/ai_model/mobilenetv2_road_damage.pt` tidak ada di repo — minta ke tim (tanpa file ini klasifikasi mengembalikan 503).

```bash
# 1. Backend (sekali saja)
cd backend
python3.11 -m venv venv311 && source venv311/bin/activate
pip install -r requirements.txt
cp .env.example .env                 # sesuaikan DB_PASSWORD, atau pakai DB_ENGINE=sqlite
python manage.py migrate
python manage.py createsuperuser

# 2. Mobile (sekali saja)
cd ../mobile && npm install

# 3. Jalankan semuanya
cd .. && ./start.sh                  # tambahkan --no-mobile untuk tanpa Expo
```

| Halaman | URL lokal |
|---|---|
| Dashboard web | http://localhost:3000 |
| API & Swagger | http://localhost:8000/api/v1/ · http://localhost:8000/api/docs/ |
| Django Admin | http://localhost:8000/admin/ |

`start.sh` menulis IP laptop ke `mobile/.env.local`. Untuk memakai server kampus di Expo Go:

```bash
printf 'EXPO_PUBLIC_API_URL=https://roadpulse.iet-polinela.my.id\n' > mobile/.env.local
cd mobile && npx expo start --tunnel --clear
```

<details>
<summary><b>Variabel lingkungan backend (<code>backend/.env</code>)</b></summary>

| Variabel | Default | Fungsi |
|---|---|---|
| `SECRET_KEY`, `DEBUG` | kunci dev, `True` | Konfigurasi Django |
| `ALLOWED_HOSTS` | `*` | Saat `DEBUG=True`, IP LAN otomatis diizinkan |
| `DB_ENGINE` | `postgresql` | `postgresql` atau `sqlite` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | lihat `.env.example` | Koneksi PostgreSQL |
| `THROTTLE_LOGIN`, `THROTTLE_REGISTER`, `THROTTLE_CLASSIFY`, `THROTTLE_AVATAR` | `10/min`, `5/hour`, `120/hour`, `30/hour` | Batas percobaan |
| `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | kosong | Domain produksi |
| `PRIVACY_CONTACT_EMAIL` | kosong | Email di halaman `/privacy/` |

File `.env` tidak boleh di-commit (sudah di `.gitignore`).
</details>

---

## 📡 API

Endpoint data wajib login dengan header `Authorization: Token <token>` (tanpa token → 401). Dokumentasi interaktif: `/api/docs/`.

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `/api/v1/auth/register/` | Publik | Daftar akun (selalu role `user`) |
| POST | `/api/v1/auth/login/` · `/auth/logout/` | Publik · Token | Login (token + role) · cabut token |
| GET | `/api/v1/auth/me/` | Token | Identitas akun: username, nama, email, role, foto |
| POST / DELETE | `/api/v1/auth/me/avatar/` | Token | Unggah (JPEG/PNG ≤ 5 MB) / hapus foto profil |
| POST | `/api/v1/classify/` | Token | Klasifikasi foto (multipart, ≤ 10 MB) |
| GET | `/api/v1/dashboard/stats/?days=7\|14\|30\|90` | Token | Statistik, tren harian per kategori, perubahan 7 hari, kualitas data |
| GET | `/api/v1/dashboard/history/?page=N` | Token | Riwayat 10/halaman; filter `q`, `class_label`, `date_from`, `date_to`, `confidence=low\|high` |
| GET | `/api/v1/dashboard/map/` | Token | Titik ber-GPS (maks. 1000) |
| GET | `/api/v1/users/` | Staff | Daftar akun (403 untuk pengguna biasa) |
| GET | `/healthz/` · `/privacy/` | Publik | Cek kesehatan · Kebijakan Privasi |

```bash
curl -X POST https://roadpulse.iet-polinela.my.id/api/v1/classify/ \
  -H "Authorization: Token <token>" \
  -F "image=@jalan.jpg" -F "latitude=-5.4292" -F "longitude=105.2610"
# → 201 {"id": 1, "class_label": "Pothole", "confidence_score": 0.89, ...}
```

---

## 🤖 Model AI

- MobileNetV2 (torchvision), classifier `Dropout(0.3) → Linear(1280, 4)`, input 224×224 dengan normalisasi ImageNet dan koreksi rotasi EXIF.
- Dilatih dari `dataset/` (split 80/20, seed 42); akurasi validasi ±85 % (377 foto).
- Bila file model tidak tersedia, API mengembalikan **503** — tidak ada prediksi palsu.

```bash
cd backend && source venv311/bin/activate
python ai_model/train.py                                            # latih ulang
python ai_model/train.py --eval ai_model/mobilenetv2_road_damage.pt # akurasi per kelas
```

---

## 🧪 Pengujian

```bash
cd backend && venv311/bin/python manage.py test api
```

37 test (lulus di SQLite & PostgreSQL): klasifikasi & validasi, statistik & filter riwayat, login/daftar/logout, role & akses admin, foto profil, batas percobaan, dan wajib login.

---

## 🚦 Deploy

Paket produksi ada di [`deploy/`](deploy/README.md) (PostgreSQL + Django/Gunicorn + Caddy). Server kampus memakai `docker-compose.nginx.yml` di belakang nginx & Cloudflare.

**Memperbarui server kampus** (di server, setelah `git push`):

```bash
cd ~/RoadPulse && git pull
cd deploy && sudo docker compose -f docker-compose.nginx.yml up -d --build
sudo docker compose -f docker-compose.nginx.yml ps
```

Migrasi database berjalan otomatis saat container backend menyala. **Jangan** menjalankan `docker compose down -v` (menghapus database & foto).

---

## 📚 Dokumentasi

| Dokumen | Lokasi |
|---|---|
| User Manual v1.4 (pengguna, admin, tester) | [`USERMANUAL/USERMANUAL_RoadPulse.pdf`](USERMANUAL/USERMANUAL_RoadPulse.pdf) · [`.docx`](USERMANUAL/USERMANUAL_RoadPulse.docx) |
| Panduan deploy | [`deploy/README.md`](deploy/README.md) |
| Laporan, desain mobile, quiz, video demo | [`docs/`](docs/README.md) |

---

## 📝 Lisensi

MIT License · Foto Tugu Adipura & Menara Siger dan video latar memakai lisensi masing-masing (lihat [`frontend/assets/ATTRIBUTION.md`](frontend/assets/ATTRIBUTION.md)).

<div align="center"><sub>Dibuat oleh Kelompok 12 · Politeknik Negeri Lampung · untuk pemantauan jalan Bandar Lampung yang lebih baik.</sub></div>
