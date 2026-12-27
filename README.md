# 0184_API_LansiaCare

Layanan Backend REST API untuk aplikasi mobile **LansiaCare** (Digitalisasi Pencatatan dan Pemantauan Kesehatan Posyandu Lansia), dibangun menggunakan **Node.js (Express)** dan basis data relasional **PostgreSQL** sesuai dengan dokumen **SRS LansiaCare (v0.1)** dan **Pedoman Project Akhir PAM 2026**.

- **Nama**: Daffansyah Arya Hakim
- **NIM**: 20240140184
- **Mata Kuliah**: Pengembangan Aplikasi Mobile (PAM) — Universitas Muhammadiyah Yogyakarta

---

## Teknologi

- **Runtime & Framework**: Node.js, Express 5
- **Database**: PostgreSQL (`pg`)
- **Autentikasi & Keamanan**: JSON Web Token (`jsonwebtoken`), Password Hashing (`bcrypt`), RBAC (`Petugas` & `Keluarga`)
- **Lainnya**: `cors`, `dotenv`, `nodemon`

---

## Struktur Proyek

```text
0184_API_LansiaCare/
├── database/
│   └── schema.sql            # DDL PostgreSQL (tabel akun, lansia, jadwal)
├── src/
│   ├── config/
│   │   ├── db.js             # Koneksi pool PostgreSQL
│   │   └── initDb.js         # Inisialisasi database & tabel otomatis
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── akunController.js
│   │   ├── lansiaController.js
│   │   └── jadwalController.js
│   ├── middleware/
│   │   └── authMiddleware.js # Verifikasi JWT (401) & RBAC (403)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── akunRoutes.js
│   │   ├── lansiaRoutes.js
│   │   └── jadwalRoutes.js
│   └── app.js
├── index.js
└── package.json
```

---

## Konfigurasi & Menjalankan Server

1. Pastikan PostgreSQL aktif dan sesuaikan variabel di `.env`:
   ```env
   PORT=3000
   DB_USER=postgres
   DB_HOST=localhost
   DB_NAME=lansiacare_db
   DB_PASSWORD=Password kalian
   DB_PORT=5432
   JWT_SECRET=<jwt_secret_anda>
   ```
2. Install dependensi dan jalankan server:
   ```bash
   npm install
   npm run dev
   ```
   Saat dijalankan, server otomatis membuat database `lansiacare_db` (jika belum ada) dan mengeksekusi `database/schema.sql`.

---

## Spesifikasi Endpoint REST API

Semua endpoint terproteksi mewajibkan header:
```http
Authorization: Bearer <access_token_jwt>
```

### 1. Autentikasi & Manajemen Akun (`/api/auth`)

| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Publik | Registrasi akun baru (`nama_lengkap`, `username`, `password`, `role`: `Petugas`/`Keluarga`) |
| `POST` | `/api/auth/login` | Publik | Login dan mendapatkan Access Token JWT + Refresh Token |
| `POST` | `/api/auth/refresh` | Publik | Memperbarui Access Token menggunakan `refresh_token` |
| `GET` | `/api/auth/profile` | Petugas, Keluarga | Melihat profil akun yang sedang login |
| `PUT` | `/api/auth/profile` | Petugas, Keluarga | Memperbarui profil akun pribadi |
| `DELETE` | `/api/auth/profile` | Petugas, Keluarga | Menghapus akun pribadi |

### 2. Manajemen Data Akun — CRUDS (`/api/akun`)

| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/akun?search=` | **Petugas** | Membaca daftar akun & pencarian (`nama_lengkap`, `username`, `role`) |
| `GET` | `/api/akun/:id` | **Petugas** | Melihat detail akun berdasarkan ID |
| `POST` | `/api/akun` | **Petugas** | Menambah akun baru |
| `PUT` | `/api/akun/:id` | **Petugas** | Memperbarui data akun |
| `DELETE` | `/api/akun/:id` | **Petugas** | Menghapus akun |

### 3. Data Peserta Lansia & Parameter Kesehatan Vital (`/api/lansia`)

| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/lansia?search=` | Petugas, Keluarga | Membaca daftar peserta & pencarian berdasarkan `nama_lengkap` atau `nik` |
| `GET` | `/api/lansia/:id` | Petugas, Keluarga | Melihat detail peserta lansia & parameter vital terkini |
| `POST` | `/api/lansia` | **Petugas** | Menambah peserta lansia baru (validasi NIK 16 digit unik) |
| `PUT` | `/api/lansia/:id` | **Petugas** | Memperbarui biodata dan/atau parameter vital (`tensi_sistolik`, `tensi_diastolik`, `gula_darah`) |
| `PUT` | `/api/lansia/:id/pemeriksaan` | **Petugas** | Khusus mencatat/memperbarui nilai tensi & gula darah |
| `DELETE` | `/api/lansia/:id` | **Petugas** | Menghapus data peserta lansia |

> **Catatan RBAC:** Permintaan `POST`, `PUT`, dan `DELETE` dari peran `Keluarga` akan ditolak oleh server dengan status `403 Forbidden`.

### 4. Jadwal Kegiatan Posyandu (`/api/jadwal`)

| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/jadwal?search=` | Petugas, Keluarga | Membaca daftar jadwal kronologis & pencarian (`nama_kegiatan`, `tanggal`, `lokasi`) |
| `GET` | `/api/jadwal/:id` | Petugas, Keluarga | Melihat detail jadwal kegiatan |
| `POST` | `/api/jadwal` | **Petugas** | Membuat jadwal kegiatan baru |
| `PUT` | `/api/jadwal/:id` | **Petugas** | Memperbarui jadwal kegiatan |
| `DELETE` | `/api/jadwal/:id` | **Petugas** | Menghapus jadwal kegiatan |

---

## Status Progress Fitur (Mingguan)

- [x] **Minggu 1**: Inisialisasi repositori, konfigurasi Express & PostgreSQL, skema tabel (`akun`, `lansia`, `jadwal`), autentikasi JWT + Refresh Token, RBAC middleware, serta endpoint CRUDS penuh untuk entitas `Akun`, `Lansia` (termasuk parameter vital tensi & gula darah), dan `Jadwal`.
- [x] **Minggu 2**: Integrasi aplikasi Android Kotlin + Jetpack Compose (MVVM) — Autentikasi & Profil.
- [x] **Minggu 3**: Implementasi UI Jetpack Compose modul Lansia & Parameter Kesehatan Vital.
- [ ] **Minggu 4**: Implementasi UI Jetpack Compose modul Jadwal Posyandu & Pengujian End-to-End.
