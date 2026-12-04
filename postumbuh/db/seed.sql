-- Data dummy PosTumbuh untuk demo. Tanggal RELATIF terhadap hari ini, jadi demo selalu terasa "baru".

INSERT INTO posyandu (id, name, location, address)
VALUES (1, 'Posyandu Melati 1', 'Balai RW 03', 'Jl. Melati, RW 03, Depok')
ON CONFLICT (id) DO NOTHING;

INSERT INTO mothers (name, age, address) VALUES
 ('Sari Wulandari',  29, 'RT 01 / RW 03'),
 ('Dewi Lestari',    31, 'RT 02 / RW 03'),
 ('Rina Marlina',    34, 'RT 02 / RW 03'),
 ('Wati Handayani',  27, 'RT 03 / RW 03'),
 ('Fitri Anggraini', 25, 'RT 03 / RW 03'),
 ('Yuni Kartika',    30, 'RT 04 / RW 03'),
 ('Lestari Putri',   33, 'RT 04 / RW 03'),   -- belum punya akun (tanpa nomor HP)
 ('Ratna Sari',      28, 'RT 05 / RW 03'),
 ('Maya Sari',       26, 'RT 05 / RW 03');

-- Akun login. Password disimpan sebagai hash bcrypt (pgcrypto), bukan teks asli.
-- Kader: password kader123 · Ibu: password ibu123
INSERT INTO users (phone, password_hash, role, name) VALUES
 ('081200000001', crypt('kader123', gen_salt('bf', 10)), 'kader', 'Ibu Santi Lestari'),
 ('081200000002', crypt('kader123', gen_salt('bf', 10)), 'kader', 'Ibu Rahmawati');

INSERT INTO users (phone, password_hash, role, name, mother_id)
SELECT v.phone, crypt('ibu123', gen_salt('bf', 10)), 'ibu', m.name, m.id
FROM (VALUES
 ('081234567890', 'Sari Wulandari'), ('081300000002', 'Dewi Lestari'), ('081300000003', 'Rina Marlina'),
 ('081300000004', 'Wati Handayani'), ('081300000005', 'Fitri Anggraini'), ('081300000006', 'Yuni Kartika'),
 ('081300000008', 'Ratna Sari'), ('081300000009', 'Maya Sari')
) AS v(phone, mother) JOIN mothers m ON m.name = v.mother;

-- Demo: akun ini masih memakai "password awal" sehingga dashboard memintanya diganti
UPDATE users SET must_change_password = TRUE WHERE phone = '081300000009';

INSERT INTO children (mother_id, name, sex, dob)
SELECT m.id, v.name, v.sex, (CURRENT_DATE - v.months * INTERVAL '1 month' - v.days * INTERVAL '1 day')::date
FROM (VALUES
 ('Sari Wulandari',  'Aisyah Putri',  'P', 18, 17),
 ('Dewi Lestari',    'Raka Pratama',  'L', 10,  5),
 ('Dewi Lestari',    'Salsa Amelia',  'P', 38,  2),   -- ibu dengan 2 anak
 ('Rina Marlina',    'Naufal Akbar',  'L', 33, 10),
 ('Wati Handayani',  'Kayla Zahra',   'P', 14,  3),
 ('Fitri Anggraini', 'Zahra Nabila',  'P',  8, 12),
 ('Yuni Kartika',    'Arka Pradipta', 'L', 22,  8),
 ('Lestari Putri',   'Dimas Pratama', 'L',  5,  9),
 ('Ratna Sari',      'Nayla Safira',  'P',  2,  5),
 ('Maya Sari',       'Alif Rizki',    'L',  0,  9)    -- baru terdaftar, belum ada penimbangan
) AS v(mother, name, sex, months, days)
JOIN mothers m ON m.name = v.mother;

-- (anak, m = berapa bulan lalu (0 = bulan ini), d = hari sejak tgl 1, kg, cm, hadir, imunisasi, vit A)
INSERT INTO records (child_id, date, kg, cm, hadir, imun, vit_a)
SELECT c.id,
       LEAST((date_trunc('month', CURRENT_DATE) - v.m * INTERVAL '1 month')::date + v.d, CURRENT_DATE),
       v.kg, v.cm, v.hadir, v.imun, v.vita
FROM (VALUES
 -- Aisyah: tumbuh normal, imunisasi hampir lengkap (campak lanjutan belum)
 ('Aisyah Putri',5,5, 9.2,75.5,TRUE,ARRAY['HB-0','BCG'],FALSE), ('Aisyah Putri',4,3, 9.6,76.8,TRUE,ARRAY['Polio 1–4'],FALSE),
 ('Aisyah Putri',3,1,10.0,77.5,TRUE,ARRAY['DPT-HB-Hib 1–3'],TRUE), ('Aisyah Putri',2,4,10.3,78.2,TRUE,ARRAY['Campak/MR'],FALSE),
 ('Aisyah Putri',1,8,10.6,79.0,TRUE,'{}'::text[],FALSE), ('Aisyah Putri',0,3,10.9,80.0,TRUE,'{}'::text[],FALSE),
 -- Raka: normal
 ('Raka Pratama',3,5,8.0,68.0,TRUE,ARRAY['Polio 1–4'],FALSE), ('Raka Pratama',2,3,8.5,70.0,TRUE,'{}'::text[],FALSE),
 ('Raka Pratama',1,6,8.9,71.5,TRUE,ARRAY['DPT-HB-Hib 1–3'],FALSE), ('Raka Pratama',0,3,9.2,73.0,TRUE,'{}'::text[],FALSE),
 -- Salsa: normal
 ('Salsa Amelia',2,5,14.0,93.0,TRUE,'{}'::text[],FALSE), ('Salsa Amelia',1,6,14.2,93.8,TRUE,ARRAY['Campak lanjutan'],TRUE), ('Salsa Amelia',0,3,14.5,94.5,TRUE,'{}'::text[],FALSE),
 -- Naufal: berisiko berat badan lebih
 ('Naufal Akbar',2,5,14.8,90.0,TRUE,'{}'::text[],FALSE), ('Naufal Akbar',1,6,16.0,92.0,TRUE,'{}'::text[],TRUE), ('Naufal Akbar',0,3,16.9,93.0,TRUE,'{}'::text[],FALSE),
 -- Kayla: gizi kurang (BB makin tertinggal)
 ('Kayla Zahra',3,5,6.9,66.0,TRUE,'{}'::text[],FALSE), ('Kayla Zahra',2,3,7.0,67.0,TRUE,'{}'::text[],FALSE),
 ('Kayla Zahra',1,6,7.1,68.0,TRUE,'{}'::text[],FALSE), ('Kayla Zahra',0,3,7.2,69.0,TRUE,'{}'::text[],FALSE),
 -- Zahra: BB sangat kurang + turun drastis bulan ini (memicu peringatan)
 ('Zahra Nabila',4,5,5.8,60.0,TRUE,'{}'::text[],FALSE), ('Zahra Nabila',3,3,6.2,61.0,TRUE,'{}'::text[],FALSE), ('Zahra Nabila',2,6,6.4,62.0,TRUE,'{}'::text[],FALSE),
 ('Zahra Nabila',1,4,6.1,62.5,TRUE,'{}'::text[],FALSE), ('Zahra Nabila',0,3,5.4,62.8,TRUE,'{}'::text[],FALSE),
 -- Arka: normal, tidak hadir bulan ini
 ('Arka Pradipta',3,5,11.0,82.0,TRUE,'{}'::text[],FALSE), ('Arka Pradipta',2,3,11.3,83.5,TRUE,'{}'::text[],FALSE), ('Arka Pradipta',1,6,11.6,84.8,TRUE,'{}'::text[],FALSE),
 ('Arka Pradipta',0,3,NULL,NULL,FALSE,'{}'::text[],FALSE),
 -- Dimas & Nayla: bayi
 ('Dimas Pratama',0,3,7.4,65.0,TRUE,'{}'::text[],FALSE),
 ('Nayla Safira',1,10,4.5,55.0,TRUE,ARRAY['HB-0','BCG'],FALSE), ('Nayla Safira',0,3,5.3,57.0,TRUE,'{}'::text[],FALSE)
) AS v(child, m, d, kg, cm, hadir, imun, vita)
JOIN children c ON c.name = v.child;

-- Jadwal: 3 lampau, besok (demo pengingat H-1 + pengumuman), dan beberapa mendatang
INSERT INTO schedules (date, start_time, end_time, place, services, note) VALUES
 (CURRENT_DATE - 20, '08:00', '11:00', 'Balai RW 03', '{Balita}', ''),
 (CURRENT_DATE - 13, '08:00', '11:00', 'Balai RW 03', '{Imunisasi}', ''),
 (CURRENT_DATE - 6,  '09:00', '12:00', 'Balai RW 03', '{"Ibu Hamil"}', ''),
 (CURRENT_DATE + 1,  '08:00', '11:00', 'Balai RW 03', '{Balita,Imunisasi}', 'Mohon bawa buku KIA'),
 (CURRENT_DATE + 8,  '08:00', '11:00', 'Balai RW 03', '{Balita}', ''),
 (CURRENT_DATE + 15, '09:00', '12:00', 'Balai RW 03', '{"Ibu Hamil"}', ''),
 (CURRENT_DATE + 22, '08:00', '11:00', 'Balai RW 03', '{Imunisasi}', 'Imunisasi campak lanjutan tersedia'),
 (CURRENT_DATE + 29, '08:00', '11:00', 'Balai RW 03', '{Balita}', '');
