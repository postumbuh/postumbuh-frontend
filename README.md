# PosTumbuh | Posyandu Bertumbuh

PosTumbuh adalah web app untuk posyandu: memantau tumbuh kembang anak, mencatat kehadiran dan hasil ukur, serta mengelola jadwal posyandu. Dipakai oleh **petugas/kader posyandu** dan **ibu balita**, dengan data kesehatan anak yang transparan bagi orang tuanya.

Repo ini berisi **frontend** (React 18 + Vite). Backend-nya adalah repo kelompok
[postumbuh-backend](https://github.com/postumbuh/postumbuh-backend) (Express + JWT + PostgreSQL/Neon).
Semua request `/api/*` di-proxy Vite ke backend.

## Fitur

**Portal Kader** (peran `admin` / `petugas`, menu samping)
- **Dashboard**: balita terdaftar, jumlah hadir, jadwal berikutnya, aktivitas terbaru.
- **Kehadiran**: Belum Hadir → **Tandai Hadir** → **Input Pemeriksaan** → Sudah Diperiksa. Input pemeriksaan 3 langkah: pengukuran (dengan rentang wajar WHO dari `/standar-who`), vitamin/layanan + imunisasi, ringkasan dengan grafik KMS. Peringatan bila angka tampak tidak wajar.
- **Rekap Bulanan**: pilih bulan/tahun; ringkasan terdata/hadir/diperiksa/tidak hadir/stunting; tabel pemeriksaan (BB, TB, status gizi, vaksinasi, vitamin); unduh PDF atau Excel (CSV); kirim pengingat ke ibu yang belum hadir.
- **Jadwal**: tambah/edit jadwal, pratinjau pesan pengingat, kirim notifikasi ke semua ibu atau bagikan lewat WhatsApp.
- **Data Ibu**: kelola data ibu dan buatkan akun masuk untuk ibu (password sementara).
- Admin dapat membuat akun petugas dan menghapus jadwal.

**Beranda Ibu** (peran `ibu`)
- Jadwal posyandu berikutnya, kartu tiap anak dengan pemeriksaan terakhir, halaman perkembangan anak (status gizi + penjelasan, grafik berat terhadap pita WHO).
- Notifikasi dari petugas dan jadwal posyandu mendatang.
- Akun dibuat petugas; saat pertama masuk ibu wajib mengganti password.

**Umum**: Beranda untuk tamu, tampilan responsif (desktop, tablet, HP). Desain mengikuti Figma kelompok (Primary `#2B924B`, Secondary `#F8386B`, Tertiary `#43A5B6`, Neutral `#FBF9F6`, font Nunito Sans).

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
- `admin` / `petugas` → **Portal Kader** (`#/kader/...`): Dashboard, Kehadiran, Rekap Bulanan, Jadwal, Data Ibu. Admin juga bisa membuat akun petugas dan menghapus jadwal.
- `ibu` → **Beranda Ibu** (`#/dashboard`): jadwal berikutnya, anak + pemeriksaan terakhir, grafik, notifikasi.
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
  Login.jsx      masuk (username + password)
  Password.jsx   ganti password (wajib untuk akun ibu baru)
  Dashboard.jsx  beranda ibu + perkembangan anak
  Kader.jsx      portal kader: menu samping, dashboard, rekap, jadwal, data ibu
  Periksa.jsx    kehadiran + input pemeriksaan 3 langkah
  Kms.jsx        grafik KMS (SVG) dari /standar-who/kurva
  anthro.js      umur, z-score & peringatan memakai acuan WHO dari backend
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
