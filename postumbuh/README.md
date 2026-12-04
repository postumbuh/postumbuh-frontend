# PosTumbuh

Web app pemantauan tumbuh kembang anak dan jadwal untuk **satu posyandu**. React + Express + PostgreSQL.
Kader mencatat penimbangan dan membuat jadwal; ibu melihat tumbuh kembang anaknya. Login memakai nomor HP + password, dan **role akun di database** menentukan halamannya.

## Menjalankan
Butuh: Node.js 18+ dan PostgreSQL.

1. **Nyalakan PostgreSQL** (pilih salah satu)
   - **Docker:** `docker compose up -d` (sekaligus Adminer di http://localhost:8080). User/password `postgres`/`postgres`.
   - **PostgreSQL terpasang sendiri:** pastikan servicenya jalan. Password user `postgres` Anda isi di langkah 3.
2. `npm install`
3. `npm run dev`
   - File `.env` dibuat otomatis dari `.env.example`. **Bila PostgreSQL Anda memakai password selain `postgres`, ubah `DATABASE_URL` di `.env`**, lalu jalankan ulang.
   - **Database `postumbuh` dibuat otomatis bila belum ada**, lalu tabel dan data dummy (tidak perlu `CREATE DATABASE` manual). User di `DATABASE_URL` harus punya hak CREATE DATABASE (mis. `postgres`).
4. Buka http://localhost:5173

Perintah lain: `npm run db:setup` (siapkan database tanpa menjalankan app) · `npm run db:reset` (kembalikan data dummy) · `npm start` (build + satu server di :3001) · `npm test` (21 tes).

## Login & role
- Beranda → **Masuk** → halaman login. Role (`users.role`) menentukan tujuan: `kader` → **Portal Kader** (Pencatatan, Rekap, Kelola Jadwal, Akun Ibu); `ibu` → **Dashboard Ibu** (hanya data anaknya sendiri).
- Halaman dan API dijaga di server (ibu tidak bisa membuka API kader → 403; tanpa login → 401). Tamu hanya melihat Beranda dan Jadwal.
- Password disimpan sebagai hash bcrypt (pgcrypto); sesi memakai cookie HttpOnly 7 hari; 5 kali salah → ditahan 10 menit.
- Kader mendaftarkan anak + nomor HP ibu baru → akun ibu dibuat otomatis dengan **password awal acak** (ditampilkan sekali). Ibu diminta menggantinya. Lupa password → kader reset di tab **Akun Ibu**.

**Akun demo:** kader `081200000001` / `kader123` (juga `081200000002`). Ibu: password `ibu123`.

| HP ibu | Ibu → anak | Yang bisa didemokan |
|---|---|---|
| 081234567890 | Sari → Aisyah | normal, imunisasi hampir lengkap (campak lanjutan belum) |
| 081300000002 | Dewi → Raka, Salsa | ibu dengan 2 anak |
| 081300000003 | Rina → Naufal | "berisiko berat badan lebih" |
| 081300000004 | Wati → Kayla | "berat badan kurang" |
| 081300000005 | Fitri → Zahra | "sangat kurang" + peringatan berubah drastis |
| 081300000006 | Yuni → Arka | tidak hadir bulan ini (terlihat di Rekap) |
| 081300000008 | Ratna → Nayla | bayi baru |
| 081300000009 | Maya → Alif | belum ada penimbangan; masih password awal |
| (belum punya akun) | Lestari → Dimas | kader membuatkan akun di tab Akun Ibu |

Ide uji di Portal Kader: catat Aisyah dengan BB `15` (peringatan berubah drastis); daftarkan anak baru dengan HP baru; input ulang tanggal yang sama = koreksi; Rekap bulan ini lalu unduh CSV; jadwal besok sudah ada sehingga banner "BESOK" tampil di Dashboard Ibu.

## Mengecek database
- **Adminer** (http://localhost:8080, bila pakai Docker): System `PostgreSQL`, Server `db`, User `postgres`, Password `postgres`, Database `postumbuh`.
- **psql / DBeaver / pgAdmin:** host `localhost`, port `5432`, database `postumbuh`, user/password sesuai `.env`.
- File SQL: `db/schema.sql` (struktur) dan `db/seed.sql` (data dummy; tanggal relatif terhadap hari ini).
```sql
SELECT id, phone, role, name, data_ibu, password_awal FROM v_akun;      -- akun (tanpa hash)
SELECT * FROM v_pengukuran_terakhir ORDER BY anak;                       -- pengukuran terakhir tiap anak
SELECT * FROM v_pengukuran WHERE anak = 'Zahra Nabila' ORDER BY tanggal;
SELECT date, start_time, end_time, services, note FROM schedules WHERE date >= CURRENT_DATE ORDER BY date;
```

## Tes
`npm test` membuat database tes sendiri (dari kosong, membuktikan pembuatan otomatis), menjalankan server sungguhan, lalu menghapusnya: 13 tes API (auth, role, akun, pengukuran, rekap, jadwal, pesan error) + 8 tes UI (login, pengalihan per role, pencatatan, dashboard, logout). Butuh user PostgreSQL dengan hak membuat database.

## Troubleshooting
- **`[vite] http proxy error ... ECONNREFUSED`** → API belum siap. Lihat baris `[api]` di terminal. `PostgreSQL belum bisa dihubungi` = PostgreSQL belum menyala (Docker Desktop harus aktif). API menunggu hingga 1 menit; refresh browser setelah `Database siap`.
- **`Login PostgreSQL ditolak` / password salah** → `npm run dev` otomatis menanyakan password PostgreSQL di terminal (ketikan disembunyikan), mengujinya, lalu menyimpannya ke `.env`. Cukup ketik password yang Anda buat saat memasang PostgreSQL. Bisa juga edit `.env` manual: `DATABASE_URL=postgres://postgres:PASSWORD_ANDA@localhost:5432/postumbuh` (karakter khusus `@ : / # %` di password harus di-URL-encode).
- **Lupa password PostgreSQL (Windows)** → (1) buka `C:\Program Files\PostgreSQL\<versi>\data\pg_hba.conf`, ubah `scram-sha-256` menjadi `trust` pada baris `127.0.0.1/32` dan `::1/128`; (2) restart service (Win+R → `services.msc` → `postgresql-x64-<versi>` → Restart); (3) buka SQL Shell (psql) atau pgAdmin, jalankan `ALTER USER postgres PASSWORD 'passwordbaru';`; (4) kembalikan `trust` menjadi `scram-sha-256` dan restart lagi. Alternatif tanpa menyentuh PostgreSQL lokal: pakai Docker pada port lain — tulis `DB_PORT=5433` di `.env`, jalankan `docker compose up -d`, dan set `DATABASE_URL=postgres://postgres:postgres@localhost:5433/postumbuh`.
- **`tidak punya izin ... CREATE DATABASE`** → pakai user `postgres`, atau buat manual `CREATE DATABASE postumbuh;` lalu di dalamnya `CREATE EXTENSION pgcrypto;`.
- **Web tidak bisa dibuka (`ERR_CONNECTION_REFUSED`) dan terminal menulis `Port 5173 is in use`** → ada proyek lama yang masih jalan di terminal lain. `npm run dev` kini otomatis memakai port bebas untuk API dan web (lihat pesan di terminal untuk alamat yang benar, mis. http://localhost:5174). Untuk membersihkan proses lama: tutup terminal lama (Ctrl+C), atau di Windows `netstat -ano | findstr :3001` lalu `taskkill /PID <nomor PID> /F` (ulangi untuk `:5173`).
- **`Port 3001 sudah dipakai`** (saat `npm run server`/`npm start`) / **port 5432 bentrok** (mis. container proyek lama masih jalan atau PostgreSQL lokal aktif) → hentikan yang lama (`docker compose down` di folder lama), atau ubah `PORT` di `.env`, atau `DB_PORT=5433 docker compose up -d` lalu ubah port di `DATABASE_URL`.
- Cek langsung: http://localhost:3001/api/health (`ready: true` bila database siap).
