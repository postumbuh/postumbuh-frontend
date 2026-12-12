# PosTumbuh | Posyandu Bertumbuh

PosTumbuh adalah web app untuk posyandu: memantau tumbuh kembang anak, mencatat kehadiran dan hasil ukur, serta mengelola jadwal posyandu. Dipakai oleh **petugas/kader posyandu** dan **ibu balita**, dengan data kesehatan anak yang transparan bagi orang tuanya.

Repo ini berisi **frontend** (React 18 + Vite). Backend-nya adalah repo kelompok
[postumbuh-backend](https://github.com/postumbuh/postumbuh-backend) (Express + JWT + PostgreSQL/Neon).
Semua request `/api/*` di-proxy Vite ke backend.

## Fitur

**Portal Petugas** (peran `admin` / `petugas`)
- **Kehadiran**: daftar anak per jadwal, catat hasil ukur (berat, tinggi, dll.), imunisasi, serta layanan/kasus (Vitamin A, PMT, diare, dll.), dengan peringatan bila angka tampak tidak wajar.
- **Rekap Bulanan**: ringkasan balita terdata/hadir/tidak hadir, indikasi stunting, layanan; unduh PDF atau Excel; kirim pengingat ke ibu yang anaknya belum ditimbang.
- **Buat Jadwal**: buat jadwal posyandu, bagikan ke WhatsApp, atau kirim notifikasi ke semua ibu.
- **Data Ibu**: kelola data ibu dan buatkan akun masuk untuk ibu (password sementara).
- Admin dapat membuat akun petugas dan menghapus jadwal.

**Dashboard Ibu** (peran `ibu`)
- Data anak dan penimbangan terakhir, status gizi beserta penjelasannya.
- Notifikasi dari petugas dan jadwal posyandu mendatang.
- Akun dibuat petugas; saat pertama masuk ibu wajib mengganti password.

**Umum**: Beranda untuk tamu, tampilan responsif (desktop, tablet, HP), palet warna kalem dan mudah dibaca.

## Teknologi
- React 18, Vite 5 (proxy `/api` ke backend)
- Vitest + Testing Library + jsdom untuk tes UI
- Tanpa library UI tambahan; gaya di `src/styles.css`

## Menjalankan
Butuh Node.js 18+.

1. **Jalankan backend** (repo terpisah):
   ```sh
   git clone https://github.com/postumbuh/postumbuh-backend.git
   cd postumbuh-backend && npm install
   cp .env.example .env      # isi DATABASE_URL (Neon/PostgreSQL) dan JWT_SECRET
   npm run db:init           # schema + data dummy (sekali saja)
   npm run dev               # http://localhost:3000
   ```
2. **Jalankan frontend** (folder ini):
   ```sh
   npm install
   cp .env.example .env      # BACKEND_URL, default http://localhost:3000
   npm run dev               # http://localhost:5173
   ```

Perintah lain: `npm run build` · `npm run preview` (juga mem-proxy `/api`) · `npm test` (tes UI dengan backend tiruan, tidak butuh server).

## Login & peran
Peran (`peran` di token JWT) menentukan halaman:
- `admin` / `petugas` → **Portal Petugas**: Kehadiran (catat hasil ukur + layanan), Rekap Bulanan (+PDF/Excel, pengingat), Buat Jadwal (+WhatsApp, notifikasi), Data Ibu (+buat akun ibu). Admin juga bisa membuat akun petugas dan menghapus jadwal.
- `ibu` → **Dashboard Ibu**: anak + penimbangan terakhir, status gizi, notifikasi, jadwal mendatang.
- Tamu hanya melihat Beranda (jadwal butuh login karena API `/jadwal` dilindungi).

Ibu tidak bisa mendaftar sendiri: petugas membuatkan akunnya di tab **Data Ibu → Buat akun** (username + password sementara). Saat pertama masuk, ibu diminta mengganti password.
Token disimpan di `localStorage` dan berlaku sesuai `JWT_EXPIRES_IN` backend (default 8 jam); "Keluar" hanya menghapus token di perangkat.

## Akun demo
Tersedia setelah `npm run db:init` di backend.

**Petugas (langsung bisa masuk):**

| Peran | Username | Password |
|---|---|---|
| Admin | `admin` | `password123` |
| Petugas (bidan) | `bidan.lestari` | `password123` |
| Petugas (kader) | `kader.wulan` | `password123` |

**Ibu (wajib ganti password saat pertama masuk):**

| Username | Password awal | Ibu | Anak |
|---|---|---|---|
| `ibu.ani` | `password123` | Ani Susanti | Budi Pratama, Citra Anindya (2 anak) |
| `ibu.dewi` | `password123` | Dewi Kartika | Dimas Saputra |
| `ibu.rina` | `password123` | Rina Marlina | Eka Putri (bayi) |

Setelah password diganti, `password123` tidak berlaku lagi untuk akun itu. Untuk mengulang, jalankan lagi `npm run db:init` di backend.

## Struktur
```
src/
  App.jsx        router (hash) + penjaga peran
  api.js         klien API, token JWT di localStorage
  Beranda.jsx    halaman depan
  Jadwal.jsx     daftar jadwal posyandu
  Login.jsx      masuk + daftar akun ibu (NIK)
  Dashboard.jsx  dashboard ibu
  Kader.jsx      portal petugas
  anthro.js      perkiraan status gizi di sisi klien
  styles.css     gaya & responsif
public/img/      logo dan ilustrasi
tests/           tes UI (backend tiruan)
```

## Troubleshooting
- **"Server tidak dapat dihubungi"** / `[vite] http proxy error ECONNREFUSED` → backend belum jalan atau `BACKEND_URL` di `.env` salah.
- **`EADDRINUSE: address already in use :::3000`** saat `npm run dev` di backend → backend lain masih jalan di port 3000. Tutup terminal lamanya, atau `netstat -ano | findstr :3000` lalu `taskkill /PID <PID> /F`.
- **"NIK belum terdaftar sebagai ibu di posyandu"** saat membuat akun ibu → tambahkan data ibu dulu (tab Data Ibu).
- Folder `_legacy/` berisi backend lama buatan sendiri (sebelum pindah ke postumbuh-backend); tidak dipakai lagi.

## Tim
Final project kelompok PosTumbuh.
