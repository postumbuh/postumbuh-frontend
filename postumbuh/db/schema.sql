-- Skema PostgreSQL · PosTumbuh (satu posyandu, login berbasis role). Aman dijalankan berulang.
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- untuk hash password (bcrypt: crypt() / gen_salt())

-- Profil posyandu: tepat 1 baris (id dikunci = 1)
CREATE TABLE IF NOT EXISTS posyandu (
  id       SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name     TEXT NOT NULL,
  location TEXT NOT NULL,
  address  TEXT
);

CREATE TABLE IF NOT EXISTS mothers (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  age        SMALLINT CHECK (age BETWEEN 12 AND 70),
  address    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS children (
  id         SERIAL PRIMARY KEY,
  mother_id  INT  NOT NULL REFERENCES mothers(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  sex        CHAR(1) NOT NULL CHECK (sex IN ('L','P')),
  dob        DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Akun login. role menentukan halaman: 'kader' -> Portal Kader, 'ibu' -> Dashboard Ibu.
-- Akun ibu terhubung ke tepat satu data ibu (mother_id); nomor HP ada di sini.
CREATE TABLE IF NOT EXISTS users (
  id                   SERIAL PRIMARY KEY,
  phone                TEXT NOT NULL UNIQUE,
  password_hash        TEXT NOT NULL,                  -- bcrypt, bukan teks asli
  role                 TEXT NOT NULL CHECK (role IN ('kader','ibu')),
  name                 TEXT NOT NULL,
  mother_id            INT UNIQUE REFERENCES mothers(id) ON DELETE CASCADE,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE = masih password awal
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((role = 'ibu') = (mother_id IS NOT NULL))
);

-- Sesi login (token disimpan sebagai hash SHA-256; token asli hanya ada di cookie browser)
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Satu baris = satu kunjungan/penimbangan
CREATE TABLE IF NOT EXISTS records (
  id         SERIAL PRIMARY KEY,
  child_id   INT  NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  kg         NUMERIC(5,2),
  cm         NUMERIC(5,1),
  hadir      BOOLEAN NOT NULL DEFAULT TRUE,
  imun       TEXT[]  NOT NULL DEFAULT '{}',    -- imunisasi yang diberikan hari itu
  vit_a      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (hadir OR kg IS NULL),
  CHECK (NOT hadir OR kg > 0),
  UNIQUE (child_id, date)                       -- 1 pengukuran per anak per hari (input ulang = koreksi)
);

CREATE TABLE IF NOT EXISTS schedules (
  id         SERIAL PRIMARY KEY,
  date       DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time   TIME NOT NULL,
  place      TEXT NOT NULL,
  services   TEXT[] NOT NULL DEFAULT '{}',     -- Balita / Ibu Hamil / Imunisasi
  note       TEXT NOT NULL DEFAULT '',         -- pengumuman perubahan
  UNIQUE (date, start_time),
  CHECK (end_time > start_time)
);

-- View untuk memudahkan pengecekan data
CREATE OR REPLACE VIEW v_pengukuran AS
SELECT r.id, r.date AS tanggal, c.name AS anak, c.sex AS jk,
       (extract(year FROM age(r.date, c.dob)) * 12 + extract(month FROM age(r.date, c.dob)))::int AS umur_bulan,
       r.hadir, r.kg, r.cm, r.imun, r.vit_a, m.name AS ibu, u.phone AS hp_ibu
FROM records r JOIN children c ON c.id = r.child_id JOIN mothers m ON m.id = c.mother_id LEFT JOIN users u ON u.mother_id = m.id;

CREATE OR REPLACE VIEW v_pengukuran_terakhir AS
SELECT DISTINCT ON (anak) * FROM v_pengukuran WHERE hadir ORDER BY anak, tanggal DESC, id DESC;

-- Daftar akun tanpa kolom hash
CREATE OR REPLACE VIEW v_akun AS
SELECT u.id, u.phone, u.role, u.name, m.name AS data_ibu, u.must_change_password AS password_awal, u.created_at
FROM users u LEFT JOIN mothers m ON m.id = u.mother_id;
