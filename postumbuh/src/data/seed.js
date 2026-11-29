// DATA DUMMY PosTumbuh (semua data aplikasi ada di file ini).
// Tanggal dibuat RELATIF terhadap hari ini, jadi demo selalu terasa "baru".
// Akun demo -> kader: 081200000001 / kader123 · ibu: 081234567890 / ibu123
import { iso } from "../anthro.js";

const offDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const dobFrom = (months, days) => { const d = new Date(); d.setMonth(d.getMonth() - months); d.setDate(d.getDate() - days); return iso(d); };
const recDate = (m, d) => { const t = new Date(), x = new Date(t.getFullYear(), t.getMonth() - m, 1 + d); return iso(x > t ? t : x); };

export const POSYANDU = { name: "Posyandu Melati 1", location: "Balai RW 03", address: "Jl. Melati, RW 03, Depok" };

// [nama, usia, alamat]
const MOTHERS = [
  ["Sari Wulandari", 29, "RT 01 / RW 03"], ["Dewi Lestari", 31, "RT 02 / RW 03"], ["Rina Marlina", 34, "RT 02 / RW 03"],
  ["Wati Handayani", 27, "RT 03 / RW 03"], ["Fitri Anggraini", 25, "RT 03 / RW 03"], ["Yuni Kartika", 30, "RT 04 / RW 03"],
  ["Lestari Putri", 33, "RT 04 / RW 03"], // belum punya akun (tanpa nomor HP)
  ["Ratna Sari", 28, "RT 05 / RW 03"], ["Maya Sari", 26, "RT 05 / RW 03"],
];

// [HP, nama ibu]  · password semua ibu: ibu123
const IBU_ACCOUNTS = [
  ["081234567890", "Sari Wulandari"], ["081300000002", "Dewi Lestari"], ["081300000003", "Rina Marlina"],
  ["081300000004", "Wati Handayani"], ["081300000005", "Fitri Anggraini"], ["081300000006", "Yuni Kartika"],
  ["081300000008", "Ratna Sari"], ["081300000009", "Maya Sari"],
];

// [ibu, anak, JK, umur bulan, + hari]
const CHILDREN = [
  ["Sari Wulandari", "Aisyah Putri", "P", 18, 17], ["Dewi Lestari", "Raka Pratama", "L", 10, 5], ["Dewi Lestari", "Salsa Amelia", "P", 38, 2],
  ["Rina Marlina", "Naufal Akbar", "L", 33, 10], ["Wati Handayani", "Kayla Zahra", "P", 14, 3], ["Fitri Anggraini", "Zahra Nabila", "P", 8, 12],
  ["Yuni Kartika", "Arka Pradipta", "L", 22, 8], ["Lestari Putri", "Dimas Pratama", "L", 5, 9], ["Ratna Sari", "Nayla Safira", "P", 2, 5],
  ["Maya Sari", "Alif Rizki", "L", 0, 9], // baru terdaftar, belum ada penimbangan
];

// [anak, m = berapa bulan lalu (0 = bulan ini), d = hari sejak tgl 1, BB kg (null = tidak hadir), TB cm, imunisasi[], vit A]
const R = (child, m, d, kg, cm, imun = [], vitA = false) => ({ child, m, d, kg, cm, imun, vitA });
const RECORDS = [
  // Aisyah: normal, imunisasi hampir lengkap (campak lanjutan belum)
  R("Aisyah Putri", 5, 5, 9.2, 75.5, ["HB-0", "BCG"]), R("Aisyah Putri", 4, 3, 9.6, 76.8, ["Polio 1–4"]), R("Aisyah Putri", 3, 1, 10.0, 77.5, ["DPT-HB-Hib 1–3"], true),
  R("Aisyah Putri", 2, 4, 10.3, 78.2, ["Campak/MR"]), R("Aisyah Putri", 1, 8, 10.6, 79.0), R("Aisyah Putri", 0, 3, 10.9, 80.0),
  // Raka: normal
  R("Raka Pratama", 3, 5, 8.0, 68.0, ["Polio 1–4"]), R("Raka Pratama", 2, 3, 8.5, 70.0), R("Raka Pratama", 1, 6, 8.9, 71.5, ["DPT-HB-Hib 1–3"]), R("Raka Pratama", 0, 3, 9.2, 73.0),
  // Salsa: normal
  R("Salsa Amelia", 2, 5, 14.0, 93.0), R("Salsa Amelia", 1, 6, 14.2, 93.8, ["Campak lanjutan"], true), R("Salsa Amelia", 0, 3, 14.5, 94.5),
  // Naufal: berisiko berat badan lebih
  R("Naufal Akbar", 2, 5, 14.8, 90.0), R("Naufal Akbar", 1, 6, 16.0, 92.0, [], true), R("Naufal Akbar", 0, 3, 16.9, 93.0),
  // Kayla: gizi kurang (BB makin tertinggal)
  R("Kayla Zahra", 3, 5, 6.9, 66.0), R("Kayla Zahra", 2, 3, 7.0, 67.0), R("Kayla Zahra", 1, 6, 7.1, 68.0), R("Kayla Zahra", 0, 3, 7.2, 69.0),
  // Zahra: BB sangat kurang + turun drastis bulan ini (memicu peringatan)
  R("Zahra Nabila", 4, 5, 5.8, 60.0), R("Zahra Nabila", 3, 3, 6.2, 61.0), R("Zahra Nabila", 2, 6, 6.4, 62.0), R("Zahra Nabila", 1, 4, 6.1, 62.5), R("Zahra Nabila", 0, 3, 5.4, 62.8),
  // Arka: normal, tidak hadir bulan ini
  R("Arka Pradipta", 3, 5, 11.0, 82.0), R("Arka Pradipta", 2, 3, 11.3, 83.5), R("Arka Pradipta", 1, 6, 11.6, 84.8), R("Arka Pradipta", 0, 3, null, null),
  // Dimas & Nayla: bayi
  R("Dimas Pratama", 0, 3, 7.4, 65.0), R("Nayla Safira", 1, 10, 4.5, 55.0, ["HB-0", "BCG"]), R("Nayla Safira", 0, 3, 5.3, 57.0),
];

// [selisih hari dari hari ini, mulai, selesai, layanan, catatan]
const SCHEDULES = [
  [-20, "08:00", "11:00", ["Balita"], ""], [-13, "08:00", "11:00", ["Imunisasi"], ""], [-6, "09:00", "12:00", ["Ibu Hamil"], ""],
  [1, "08:00", "11:00", ["Balita", "Imunisasi"], "Mohon bawa buku KIA"], // besok: demo pengingat H-1
  [8, "08:00", "11:00", ["Balita"], ""], [15, "09:00", "12:00", ["Ibu Hamil"], ""],
  [22, "08:00", "11:00", ["Imunisasi"], "Imunisasi campak lanjutan tersedia"], [29, "08:00", "11:00", ["Balita"], ""],
];

export function makeSeed() {
  const mothers = MOTHERS.map(([name, age, address], i) => ({ id: i + 1, name, age, address }));
  const mid = Object.fromEntries(mothers.map((m) => [m.name, m.id]));
  const users = [
    { id: 1, phone: "081200000001", password: "kader123", role: "kader", name: "Ibu Santi Lestari", motherId: null, mustChange: false },
    { id: 2, phone: "081200000002", password: "kader123", role: "kader", name: "Ibu Rahmawati", motherId: null, mustChange: false },
    ...IBU_ACCOUNTS.map(([phone, name], i) => ({ id: i + 3, phone, password: "ibu123", role: "ibu", name, motherId: mid[name], mustChange: phone === "081300000009" })), // Maya: demo "password awal"
  ];
  const children = CHILDREN.map(([mother, name, sex, mo, d], i) => ({ id: i + 1, motherId: mid[mother], name, sex, dob: dobFrom(mo, d) }));
  const cid = Object.fromEntries(children.map((c) => [c.name, c.id]));
  const records = RECORDS.map((r, i) => ({ id: i + 1, childId: cid[r.child], date: recDate(r.m, r.d), kg: r.kg, cm: r.cm, hadir: r.kg != null, imun: r.imun, vitA: r.vitA }));
  const schedules = SCHEDULES.map(([off, start, end, services, note], i) => ({ id: i + 1, date: offDays(off), start, end, place: POSYANDU.location, services, note }));
  return { posyandu: POSYANDU, mothers, users, children, records, schedules };
}
