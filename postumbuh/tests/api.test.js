// Tes API end-to-end terhadap PostgreSQL sungguhan. Database tes dibuat otomatis lalu dihapus.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { startServer, Client } from "./helpers.js";
process.env.DB_NAME = "postumbuh_test_api";
const { dbExists, dropDatabase, pool, setup, DB_NAME } = await import("../server/db.js");
const { DB } = await import("../server/config.js");
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const count = async (t) => (await pool.query(`SELECT count(*)::int n FROM ${t}`)).rows[0].n;
let srv;
before(async () => {
  await dropDatabase();
  assert.equal(await dbExists(), false, "database tes harus belum ada di awal");
  srv = await startServer({ dbName: DB_NAME, port: 3191 });
});
after(async () => { srv?.stop(); await pool.end(); await dropDatabase(); });
const as = async (phone, pw) => { const c = new Client(srv.url); const r = await c.login(phone, pw); assert.equal(r.status, 200, `login ${phone}`); return c; };

test("database dibuat otomatis (belum ada -> ada) lengkap dengan tabel, ekstensi, dan data dummy", async () => {
  assert.equal(await dbExists(), true);
  assert.match(srv.log(), /belum ada, sudah dibuat otomatis/);
  assert.deepEqual([await count("users"), await count("mothers"), await count("children"), await count("schedules")], [10, 9, 10, 8]);
  assert.ok(await count("records") >= 30);
  assert.equal((await pool.query("SELECT 1 FROM pg_extension WHERE extname='pgcrypto'")).rowCount, 1);
  const h = await new Client(srv.url).get("/health");
  assert.deepEqual([h.status, h.data.ready, h.data.database], [200, true, DB_NAME]);
});

test("setup() kedua kali aman: tidak membuat ulang / menduplikasi data", async () => {
  const r = await setup();
  assert.deepEqual([r.created, r.seeded], [false, false]);
  assert.equal(await count("users"), 10);
});

test("tanpa login: data privat 401, data publik 200", async () => {
  const c = new Client(srv.url);
  for (const p of ["/children", "/rekap?month=2026-01", "/accounts", "/me/dashboard"]) assert.equal((await c.get(p)).status, 401, p);
  assert.equal((await c.get("/schedules")).status, 200);
  assert.equal((await c.get("/posyandu")).data.name, "Posyandu Melati 1");
  assert.equal((await c.get("/auth/me")).data.user, null);
});

test("login: password salah 401; kader & ibu masuk dengan role benar; logout mengakhiri sesi", async () => {
  const c = new Client(srv.url);
  assert.equal((await c.login("081200000001", "salah")).status, 401);
  assert.equal((await c.login("0000", "kader123")).status, 401);
  const k = await c.login("+62 812-0000-0001", "kader123");           // format nomor dinormalkan
  assert.equal(k.data.user.role, "kader");
  assert.equal((await c.get("/auth/me")).data.user.name, "Ibu Santi Lestari");
  assert.equal((await c.post("/auth/logout")).status, 200);
  assert.equal((await c.get("/children")).status, 401);
  const i = await new Client(srv.url).login("081234567890", "ibu123");
  assert.equal(i.data.user.role, "ibu");
});

test("pembatasan role: ibu tidak bisa API kader, kader tidak bisa dashboard ibu", async () => {
  const ibu = await as("081234567890", "ibu123"), kader = await as("081200000001", "kader123");
  for (const [m, p] of [["get", "/children"], ["get", "/rekap?month=2026-01"], ["get", "/accounts"], ["post", "/records"], ["post", "/schedules"], ["post", "/children"]])
    assert.equal((await ibu[m](p)).status, 403, `ibu ${m} ${p}`);
  assert.equal((await kader.get("/me/dashboard")).status, 403);
});

test("dashboard ibu hanya berisi anak miliknya sendiri", async () => {
  const dewi = await as("081300000002", "ibu123");
  const d = (await dewi.get("/me/dashboard")).data;
  assert.equal(d.mother.name, "Dewi Lestari");
  assert.deepEqual(d.children.map((c) => c.name).sort(), ["Raka Pratama", "Salsa Amelia"]);
  assert.ok(d.children.every((c) => c.records.length > 0));
  const sari = (await (await as("081234567890", "ibu123")).get("/me/dashboard")).data;
  assert.deepEqual(sari.children.map((c) => c.name), ["Aisyah Putri"]);
});

test("kader mendaftarkan anak dengan HP baru -> akun ibu dibuat; ibu masuk, ganti password", async () => {
  const kader = await as("081200000001", "kader123");
  assert.equal((await kader.post("/children", { name: "X" })).status, 400);
  const r = await kader.post("/children", { name: "Tes Anak", dob: day(-200), sex: "L", mother: "Ibu Tes", phone: "0899-1111-2222" });
  assert.equal(r.status, 201); assert.match(r.data.tempPassword, /^\d{6}$/); assert.equal(r.data.phone, "089911112222");
  const ibu = new Client(srv.url);
  const l = await ibu.login("089911112222", r.data.tempPassword);
  assert.equal(l.status, 200); assert.equal(l.data.user.mustChange, true);
  assert.equal((await ibu.post("/auth/password", { current: "salah", next: "baru1234" })).status, 400);
  assert.equal((await ibu.post("/auth/password", { current: r.data.tempPassword, next: "123" })).status, 400);
  assert.equal((await ibu.post("/auth/password", { current: r.data.tempPassword, next: "baru1234" })).status, 200);
  assert.equal((await ibu.get("/auth/me")).data.user.mustChange, false);
  assert.equal((await new Client(srv.url).login("089911112222", r.data.tempPassword)).status, 401);
  assert.equal((await new Client(srv.url).login("089911112222", "baru1234")).status, 200);
  // anak kedua dengan HP yang sama -> ibu sama, tanpa akun baru
  const r2 = await kader.post("/children", { name: "Tes Adik", dob: day(-30), sex: "P", mother: "Ibu Tes", phone: "089911112222" });
  assert.equal(r2.status, 201); assert.equal(r2.data.tempPassword, null);
  assert.equal(((await ibu.get("/me/dashboard")).data.children).length, 2);
  // HP milik akun kader ditolak; HP tidak valid ditolak
  assert.equal((await kader.post("/children", { name: "Z", dob: day(-30), sex: "L", mother: "M", phone: "081200000001" })).status, 409);
  assert.equal((await kader.post("/children", { name: "Z", dob: day(-30), sex: "L", mother: "M", phone: "12ab" })).status, 400);
  // anak tanpa HP: ibu tanpa akun
  const r3 = await kader.post("/children", { name: "Tanpa HP", dob: day(-30), sex: "L", mother: "Ibu Tanpa HP" });
  assert.equal(r3.status, 201); assert.equal(r3.data.phone, null);
});

test("kader: reset password ibu & membuat akun untuk ibu yang belum punya", async () => {
  const kader = await as("081200000001", "kader123");
  const acc = (await kader.get("/accounts")).data;
  const raka = acc.find((a) => a.name === "Dewi Lestari"), lestari = acc.find((a) => a.name === "Lestari Putri");
  assert.equal(lestari.userId, null);
  const sesiDewi = await as("081300000002", "ibu123");
  const rs = await kader.post(`/accounts/${raka.userId}/reset-password`);
  assert.equal(rs.status, 200);
  assert.equal((await new Client(srv.url).login("081300000002", "ibu123")).status, 401);
  assert.equal((await sesiDewi.get("/me/dashboard")).status, 401, "sesi lama harus mati setelah reset");
  const dewi = new Client(srv.url); const l = await dewi.login("081300000002", rs.data.tempPassword);
  assert.equal(l.data.user.mustChange, true);
  assert.equal((await kader.post(`/mothers/${lestari.motherId}/account`, { phone: "bukan-nomor" })).status, 400);
  assert.equal((await kader.post(`/mothers/${lestari.motherId}/account`, { phone: "081234567890" })).status, 409);
  const mk = await kader.post(`/mothers/${lestari.motherId}/account`, { phone: "081377770000" });
  assert.equal(mk.status, 201);
  const lc = new Client(srv.url); assert.equal((await lc.login("081377770000", mk.data.tempPassword)).status, 200);
  assert.deepEqual((await lc.get("/me/dashboard")).data.children.map((c) => c.name), ["Dimas Pratama"]);
  assert.equal((await kader.post(`/mothers/${lestari.motherId}/account`, { phone: "081377771111" })).status, 409, "sudah punya akun");
});

test("pengukuran: simpan, koreksi pada tanggal sama, validasi", async () => {
  const kader = await as("081200000001", "kader123");
  const aisyah = (await kader.get("/children?q=aisyah")).data[0], date = day(-400);
  const r1 = await kader.post("/records", { childId: aisyah.id, date, kg: "10.2", cm: 75, imun: ["BCG"], vitA: true });
  assert.equal(r1.status, 201); assert.equal(r1.data.updated, false);
  const r2 = await kader.post("/records", { childId: aisyah.id, date, kg: 10.5, cm: 76, imun: [], vitA: false });
  assert.equal(r2.status, 200); assert.equal(r2.data.updated, true);
  const list = (await kader.get(`/children/${aisyah.id}/records`)).data.filter((r) => r.date === date);
  assert.equal(list.length, 1); assert.equal(list[0].kg, 10.5); assert.deepEqual(list[0].imun, []);
  assert.equal((await kader.post("/records", { childId: aisyah.id, date: day(-401), hadir: true })).status, 400);
  const absen = await kader.post("/records", { childId: aisyah.id, date: day(-401), hadir: false, kg: 99 });
  assert.equal(absen.status, 201); assert.equal(absen.data.kg, null);
  assert.equal((await kader.post("/records", { childId: aisyah.id, date: "kemarin", kg: 10 })).status, 400);
  assert.equal((await kader.post("/records", { childId: 99999, date, kg: 10 })).status, 404);
  assert.equal((await kader.get("/children?q=tidak-ada-nama-ini")).data.length, 0);
  // data baru terlihat oleh ibu pemilik
  const ibu = await as("081234567890", "ibu123");
  assert.ok((await ibu.get("/me/dashboard")).data.children[0].records.some((r) => r.date === date && r.kg === 10.5));
});

test("rekap bulanan: satu baris per anak, termasuk yang tidak hadir; validasi bulan", async () => {
  const kader = await as("081200000001", "kader123");
  const rows = (await kader.get(`/rekap?month=${day(0).slice(0, 7)}`)).data;
  const names = rows.map((r) => r.child.name);
  assert.equal(new Set(names).size, names.length);
  for (const n of ["Aisyah Putri", "Naufal Akbar", "Zahra Nabila"]) assert.ok(names.includes(n), n);
  assert.equal(rows.find((r) => r.child.name === "Arka Pradipta").hadir, false);
  assert.equal((await kader.get("/rekap?month=2026-13")).status, 400);
  assert.equal((await kader.get("/rekap?month=1999-01")).data.length, 0);
});

test("jadwal: buat, bentrok 409, validasi, catatan, hapus", async () => {
  const kader = await as("081200000001", "kader123"), pub = new Client(srv.url), date = day(60);
  const body = { date, start: "08:00", end: "10:00", place: "Balai RW 03", services: ["Balita"] };
  const ok = await kader.post("/schedules", body);
  assert.equal(ok.status, 201); assert.equal(ok.data.time, "08:00–10:00");
  assert.equal((await kader.post("/schedules", { ...body, end: "11:00" })).status, 409);
  assert.equal((await kader.post("/schedules", { ...body, date: day(61), end: "07:00" })).status, 400);
  assert.equal((await kader.post("/schedules", { ...body, date: day(61), start: "8" })).status, 400);
  assert.equal((await kader.post("/schedules", { ...body, date: day(61), place: " " })).status, 400);
  assert.equal((await pub.post("/schedules", body)).status, 401);
  assert.equal((await kader.patch(`/schedules/${ok.data.id}`, { note: "Bawa buku KIA" })).status, 200);
  assert.equal((await pub.get("/schedules")).data.find((s) => s.id === ok.data.id).note, "Bawa buku KIA");
  assert.equal((await kader.patch("/schedules/99999", { note: "x" })).status, 404);
  await kader.del(`/schedules/${ok.data.id}`);
  assert.ok(!(await pub.get("/schedules")).data.some((s) => s.id === ok.data.id));
});

test("pembatas login: 5 salah -> 429", async () => {
  const c = new Client(srv.url); const s = [];
  for (let i = 0; i < 6; i++) s.push((await c.login("081900000000", "z")).status);
  assert.deepEqual(s, [401, 401, 401, 401, 401, 429]);
});

test("pesan error CLI jelas: password salah & user tanpa hak CREATE DATABASE", async () => {
  const run = (url) => spawnSync(process.execPath, ["server/setup.js"], { env: { ...process.env, DATABASE_URL: url, DB_NAME: "" }, encoding: "utf8" });
  const bad = run(`postgres://${DB.user}:salah-total@${DB.host}:${DB.port}/postumbuh_x`);
  assert.equal(bad.status, 1); assert.match(bad.stderr, /ditolak.*\.env/s);
  await pool.query("DROP ROLE IF EXISTS pt_tester"); await pool.query("CREATE ROLE pt_tester LOGIN PASSWORD 'x' NOCREATEDB");
  try {
    const r = run(`postgres://pt_tester:x@${DB.host}:${DB.port}/postumbuh_tidak_ada`);
    assert.equal(r.status, 1); assert.match(r.stderr, /izin/);
  } finally { await pool.query("DROP ROLE pt_tester"); }
});
