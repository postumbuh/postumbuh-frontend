# PosTumbuh (frontend)

Web app pemantauan tumbuh kembang anak dan jadwal posyandu. **Frontend React (Vite)** untuk backend kelompok
[postumbuh-backend](https://github.com/postumbuh/postumbuh-backend) (Express + JWT + PostgreSQL/Neon).
Repo ini tidak berisi server; semua request `/api/*` di-proxy Vite ke backend.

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

Perintah lain: `npm run build` · `npm run preview` (juga mem-proxy `/api`) · `npm test` (8 tes UI dengan backend tiruan, tidak butuh server).

## Login & peran
Peran (`peran` di token JWT) menentukan halaman:
- `admin` / `petugas` → **Portal Petugas**: Kehadiran (catat hasil ukur), Rekap Bulanan (+PDF/Excel), Buat Jadwal (+WhatsApp), Data Ibu (+pemeriksaan ibu). Admin juga bisa membuat akun petugas dan menghapus jadwal.
- `ibu` → **Dashboard Ibu**: anak + penimbangan terakhir, status gizi, pemeriksaan ibu, jadwal mendatang.
- Tamu hanya melihat Beranda (jadwal butuh login karena API `/jadwal` dilindungi).

Ibu mendaftar sendiri di halaman Masuk → "Daftar dengan NIK", memakai NIK yang sudah didata petugas.
Token disimpan di `localStorage` dan berlaku sesuai `JWT_EXPIRES_IN` backend (default 8 jam); "Keluar" hanya menghapus token di perangkat.

## Akun demo
Tersedia setelah `npm run db:init` di backend.

**Petugas (langsung bisa masuk):**

| Peran | Username | Password |
|---|---|---|
| Admin | `admin` | `password123` |
| Petugas (bidan) | `bidan.lestari` | `password123` |
| Petugas (kader) | `kader.wulan` | `password123` |

**Ibu (daftar sekali dulu):** data seed backend hanya berisi data ibu, belum akunnya. Buka halaman **Masuk → "Daftar dengan NIK"**, isi NIK di bawah, lalu pakai password **`ibu12345`** (disarankan agar seragam saat demo; boleh password lain, minimal 6 karakter). Setelah itu masuk dengan NIK + password tersebut.

| NIK (username) | Ibu | Anak | Yang bisa dicoba |
|---|---|---|---|
| `3275010101900001` | Ani Susanti | Budi Pratama, Citra Anindya | ibu dengan 2 anak |
| `3275010202920002` | Dewi Kartika | Dimas Saputra | sedang hamil, ada riwayat pemeriksaan ibu |
| `3275010303950003` | Rina Marlina | Eka Putri | bayi |

Bila muncul "Data sudah ada (duplikat)" saat mendaftar, akun NIK itu sudah dibuat sebelumnya; langsung masuk saja.

## Troubleshooting
- **"Server tidak dapat dihubungi"** / `[vite] http proxy error ECONNREFUSED` → backend belum jalan atau `BACKEND_URL` di `.env` salah.
- **`EADDRINUSE: address already in use :::3000`** saat `npm run dev` di backend → backend lain masih jalan di port 3000. Tutup terminal lamanya, atau `netstat -ano | findstr :3000` lalu `taskkill /PID <PID> /F`.
- **"NIK belum terdaftar sebagai ibu"** saat daftar → petugas harus menambahkan data ibu dulu (tab Data Ibu).
- Folder `_legacy/` berisi backend lama buatan sendiri (sebelum pindah ke postumbuh-backend); tidak dipakai lagi.
