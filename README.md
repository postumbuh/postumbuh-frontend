# PosTumbuh | Posyandu Bertumbuh

PosTumbuh adalah web app untuk posyandu: memantau tumbuh kembang anak, mencatat kehadiran dan hasil ukur, serta mengelola jadwal posyandu. Dipakai oleh **petugas/kader posyandu** dan **ibu balita**, dengan data kesehatan anak yang transparan bagi orang tuanya.

Repo ini berisi **frontend** (React 18 + Vite). Backend-nya adalah repo kelompok
[postumbuh-backend](https://github.com/postumbuh/postumbuh-backend) (Express + JWT + PostgreSQL).

## Fitur

**Portal Petugas** (peran `admin` / `petugas`)
- **Kehadiran**: daftar anak per jadwal, catat hasil ukur (berat, tinggi, dll.) dan imunisasi, dengan peringatan bila angka tampak tidak wajar.
- **Rekap Bulanan**: ringkasan balita terdata/hadir/tidak hadir, unduh PDF atau Excel.
- **Buat Jadwal**: buat jadwal posyandu dan bagikan ke WhatsApp.
- **Data Ibu**: kelola data ibu dan catat pemeriksaan ibu (BB, tensi, LILA, usia kehamilan).
- Admin dapat membuat akun petugas dan menghapus jadwal.

**Dashboard Ibu** (peran `ibu`)
- Data anak dan penimbangan terakhir, status gizi beserta penjelasannya.
- Riwayat pemeriksaan ibu dan jadwal posyandu mendatang.
- Ibu mendaftar sendiri dengan NIK yang sudah didata petugas.

**Umum**: Beranda untuk tamu, tampilan responsif (desktop, tablet, HP), palet warna kalem dan mudah dibaca.

## Teknologi
- React 18, Vite 5 (proxy `/api` ke backend)
- Vitest + Testing Library + jsdom untuk tes UI
- Tanpa library UI tambahan; gaya di `src/styles.css`

## Mulai cepat
Butuh Node.js 18+ dan backend [postumbuh-backend](https://github.com/postumbuh/postumbuh-backend) yang sudah berjalan di port 3000.

```sh
cd postumbuh
npm install
cp .env.example .env   # BACKEND_URL, default http://localhost:3000
npm run dev            # http://localhost:5173
```

Perintah lain: `npm run build`, `npm run preview`, `npm test`.

Langkah lengkap menjalankan backend, akun demo, dan troubleshooting ada di [`postumbuh/README.md`](postumbuh/README.md).

## Struktur
```
postumbuh/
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

## Tim
Final project kelompok PosTumbuh.
