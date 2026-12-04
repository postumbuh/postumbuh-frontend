import express from "express";
import fs from "node:fs";
import { pool } from "./db.js";
import { DB } from "./config.js";
import { loadUser, need, createSession, destroySession, normPhone, tempPassword } from "./auth.js";

export const state = { ready: false }; // true setelah database + tabel + data siap
export const app = express();
app.use(express.json());

const q = (text, params) => pool.query(text, params).then((r) => r.rows);
const fail = (status, msg) => { throw { status, msg }; };
const h = (fn) => (req, res) => fn(req, res).catch((e) => {
  if (e.status) return res.status(e.status).json({ error: e.msg });
  console.error(e); res.status(500).json({ error: "Kesalahan server." });
});
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const isTime = (s) => /^\d{2}:\d{2}$/.test(s || "");
const num = (v) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const rec = (r) => ({ id: r.id, childId: r.child_id, date: r.date, kg: r.kg, cm: r.cm, hadir: r.hadir, imun: r.imun, vitA: r.vit_a });
const sch = (r) => ({ id: r.id, date: r.date, start: r.start, end: r.end, time: `${r.start}–${r.end}`, place: r.place, services: r.services, note: r.note });
const SCH = `SELECT id, date, to_char(start_time,'HH24:MI') AS start, to_char(end_time,'HH24:MI') AS "end", place, services, note FROM schedules`;
const KID = `SELECT c.id, c.name, c.sex, c.dob, c.mother_id AS "motherId", m.name AS mother, u.phone
  FROM children c JOIN mothers m ON m.id = c.mother_id LEFT JOIN users u ON u.mother_id = m.id`;

// Cek kesehatan: selalu menjawab, bahkan saat database belum siap
app.get("/api/health", (_req, res) => res.json({ status: "ok", ready: state.ready, database: DB.name }));
app.use("/api", (_req, res, next) => (state.ready ? next() : res.status(503).json({ error: "Server sedang menyiapkan database. Coba lagi sebentar." })));
app.use("/api", (req, res, next) => loadUser(req).then(() => next(), next));

// ---------- Auth ----------
const tries = new Map(); // pembatas percobaan login (di memori): 5 gagal / 10 menit per nomor+IP
app.post("/api/auth/login", h(async (req, res) => {
  const phone = normPhone(req.body?.phone), pw = String(req.body?.password || ""), key = `${phone}|${req.ip}`, t = tries.get(key);
  if (t && t.n >= 5 && Date.now() - t.at < 600000) fail(429, "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.");
  const [u] = await q(`SELECT id, phone, role, name, mother_id AS "motherId", must_change_password AS "mustChange"
    FROM users WHERE phone = $1 AND password_hash = crypt($2, password_hash)`, [phone, pw]);
  if (!u) { tries.set(key, { n: (t && Date.now() - t.at < 600000 ? t.n : 0) + 1, at: Date.now() }); fail(401, "Nomor HP atau password salah."); }
  tries.delete(key);
  await createSession(res, u.id);
  res.json({ user: u });
}));
app.get("/api/auth/me", (req, res) => res.json({ user: req.user }));
app.post("/api/auth/logout", h(async (req, res) => { await destroySession(req, res); res.json({ ok: true }); }));
app.post("/api/auth/password", need(), h(async (req, res) => {
  const { current, next } = req.body || {};
  if (String(next || "").length < 6 || String(next).length > 64) fail(400, "Password baru 6–64 karakter.");
  if (!(await q("SELECT 1 FROM users WHERE id = $1 AND password_hash = crypt($2, password_hash)", [req.user.id, String(current || "")])).length) fail(400, "Password saat ini salah.");
  await q("UPDATE users SET password_hash = crypt($1, gen_salt('bf', 10)), must_change_password = FALSE WHERE id = $2", [next, req.user.id]);
  await q("DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2", [req.user.id, req.sessionHash]);
  res.json({ ok: true });
}));

// ---------- Publik ----------
app.get("/api/posyandu", h(async (_q, res) => res.json((await q("SELECT name, location, address FROM posyandu WHERE id = 1"))[0] || { name: "Posyandu", location: "" })));
app.get("/api/schedules", h(async (_q, res) => res.json((await q(SCH + " ORDER BY date, start_time")).map(sch))));

// ---------- Ibu ----------
app.get("/api/me/dashboard", need("ibu"), h(async (req, res) => {
  const [mother] = await q("SELECT m.id, m.name, m.age, m.address, u.phone FROM mothers m JOIN users u ON u.mother_id = m.id WHERE m.id = $1", [req.user.motherId]);
  const kids = await q("SELECT id, name, sex, dob FROM children WHERE mother_id = $1 ORDER BY dob", [mother.id]);
  const recs = await q("SELECT * FROM records WHERE child_id = ANY($1) ORDER BY date, id", [kids.map((k) => k.id)]);
  res.json({ mother, children: kids.map((k) => ({ ...k, records: recs.filter((r) => r.child_id === k.id).map(rec) })) });
}));

// ---------- Kader ----------
const kader = need("kader");
app.get("/api/children", kader, h(async (req, res) =>
  res.json(await q(KID + " WHERE c.name ILIKE $1 ORDER BY c.name", [`%${(req.query.q || "").trim()}%`]))));

app.post("/api/children", kader, h(async (req, res) => {
  const { name, dob, sex, mother } = req.body || {};
  if (!name?.trim() || !isDate(dob) || !["L", "P"].includes(sex) || !mother?.trim()) fail(400, "Lengkapi nama anak, tanggal lahir, jenis kelamin, dan nama ibu.");
  const ph = normPhone(req.body.phone) || null;
  if (ph && !/^0\d{8,13}$/.test(ph)) fail(400, "Nomor HP tidak valid.");
  const cl = await pool.connect();
  let temp = null;
  try {
    await cl.query("BEGIN");
    let mid = null;
    if (ph) {
      const u = (await cl.query("SELECT role, mother_id FROM users WHERE phone = $1", [ph])).rows[0];
      if (u && u.role !== "ibu") fail(409, "Nomor HP itu dipakai akun kader.");
      mid = u?.mother_id ?? null;
    }
    if (!mid) {
      mid = (await cl.query("INSERT INTO mothers(name) VALUES($1) RETURNING id", [mother.trim()])).rows[0].id;
      if (ph) {
        temp = tempPassword();
        await cl.query("INSERT INTO users(phone,password_hash,role,name,mother_id,must_change_password) VALUES($1, crypt($2, gen_salt('bf', 10)), 'ibu', $3, $4, TRUE)", [ph, temp, mother.trim(), mid]);
      }
    }
    const cid = (await cl.query("INSERT INTO children(mother_id,name,sex,dob) VALUES($1,$2,$3,$4) RETURNING id", [mid, name.trim(), sex, dob])).rows[0].id;
    await cl.query("COMMIT");
    res.status(201).json({ ...(await q(KID + " WHERE c.id = $1", [cid]))[0], tempPassword: temp });
  } catch (e) { await cl.query("ROLLBACK"); throw e; } finally { cl.release(); }
}));

app.get("/api/children/:id/records", kader, h(async (req, res) =>
  res.json((await q("SELECT * FROM records WHERE child_id = $1 ORDER BY date, id", [req.params.id])).map(rec))));

// Input ulang pada tanggal yang sama = koreksi (memperbarui data hari itu)
app.post("/api/records", kader, h(async (req, res) => {
  const { childId, date, kg, cm, hadir = true, imun = [], vitA = false } = req.body || {};
  if (!(await q("SELECT 1 FROM children WHERE id = $1", [childId])).length) fail(404, "Anak tidak ditemukan.");
  if (!isDate(date)) fail(400, "Tanggal tidak valid.");
  if (hadir && !(num(kg) > 0)) fail(400, "Berat badan wajib diisi.");
  const [r] = await q(`INSERT INTO records(child_id,date,kg,cm,hadir,imun,vit_a) VALUES($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT (child_id, date) DO UPDATE SET kg = EXCLUDED.kg, cm = EXCLUDED.cm, hadir = EXCLUDED.hadir, imun = EXCLUDED.imun, vit_a = EXCLUDED.vit_a
    RETURNING *, (xmax = 0) AS inserted`, [childId, date, hadir ? num(kg) : null, hadir ? num(cm) : null, !!hadir, Array.isArray(imun) ? imun : [], !!vitA]);
  res.status(r.inserted ? 201 : 200).json({ ...rec(r), updated: !r.inserted });
}));

app.get("/api/rekap", kader, h(async (req, res) => {
  const mo = req.query.month;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mo || "")) fail(400, "Format bulan YYYY-MM.");
  const rows = await q(`SELECT * FROM records r WHERE r.date >= $1::date AND r.date < ($1::date + INTERVAL '1 month')`, [mo + "-01"]);
  const kids = Object.fromEntries((await q(KID)).map((c) => [c.id, c]));
  // satu baris per anak: pengukuran terakhir pada bulan itu
  const last = new Map();
  for (const r of rows) { const o = last.get(r.child_id); if (!o || r.date > o.date) last.set(r.child_id, r); }
  res.json([...last.values()].map((r) => ({ ...rec(r), child: kids[r.child_id] })).sort((a, b) => a.child.name.localeCompare(b.child.name)));
}));

app.post("/api/schedules", kader, h(async (req, res) => {
  const { date, start, end, place, services = [] } = req.body || {};
  if (!isDate(date) || !isTime(start) || !isTime(end) || !place?.trim()) fail(400, "Isi tanggal, jam mulai, jam selesai, dan tempat.");
  if (end <= start) fail(400, "Jam selesai harus setelah jam mulai.");
  try {
    const [r] = await q("INSERT INTO schedules(date,start_time,end_time,place,services) VALUES($1,$2,$3,$4,$5) RETURNING id", [date, start, end, place.trim(), Array.isArray(services) ? services : []]);
    res.status(201).json(sch((await q(SCH + " WHERE id = $1", [r.id]))[0]));
  } catch (e) { if (e.code === "23505") fail(409, "Jadwal bentrok: sudah ada jadwal pada tanggal dan jam mulai yang sama."); throw e; }
}));
app.patch("/api/schedules/:id", kader, h(async (req, res) => {
  const r = await pool.query("UPDATE schedules SET note = $1 WHERE id = $2", [String(req.body?.note ?? "").slice(0, 300), req.params.id]);
  r.rowCount ? res.json({ ok: true }) : fail(404, "Jadwal tidak ditemukan.");
}));
app.delete("/api/schedules/:id", kader, h(async (req, res) => { await pool.query("DELETE FROM schedules WHERE id = $1", [req.params.id]); res.json({ ok: true }); }));

// Kelola akun ibu
app.get("/api/accounts", kader, h(async (_q, res) => res.json(await q(`
  SELECT m.id AS "motherId", m.name, u.id AS "userId", u.phone, u.must_change_password AS "mustChange",
         COALESCE((SELECT string_agg(c.name, ', ' ORDER BY c.dob) FROM children c WHERE c.mother_id = m.id), '') AS children
  FROM mothers m LEFT JOIN users u ON u.mother_id = m.id ORDER BY m.name`))));
app.post("/api/accounts/:userId/reset-password", kader, h(async (req, res) => {
  const temp = tempPassword();
  const r = await pool.query("UPDATE users SET password_hash = crypt($1, gen_salt('bf', 10)), must_change_password = TRUE WHERE id = $2 AND role = 'ibu'", [temp, req.params.userId]);
  if (!r.rowCount) fail(404, "Akun ibu tidak ditemukan.");
  await q("DELETE FROM sessions WHERE user_id = $1", [req.params.userId]);
  res.json({ tempPassword: temp });
}));
app.post("/api/mothers/:id/account", kader, h(async (req, res) => {
  const ph = normPhone(req.body?.phone);
  if (!/^0\d{8,13}$/.test(ph)) fail(400, "Nomor HP tidak valid.");
  const [m] = await q("SELECT id, name FROM mothers WHERE id = $1", [req.params.id]);
  if (!m) fail(404, "Data ibu tidak ditemukan.");
  if ((await q("SELECT 1 FROM users WHERE mother_id = $1", [m.id])).length) fail(409, "Ibu ini sudah punya akun.");
  if ((await q("SELECT 1 FROM users WHERE phone = $1", [ph])).length) fail(409, "Nomor HP sudah dipakai akun lain.");
  const temp = tempPassword();
  await q("INSERT INTO users(phone,password_hash,role,name,mother_id,must_change_password) VALUES($1, crypt($2, gen_salt('bf', 10)), 'ibu', $3, $4, TRUE)", [ph, temp, m.name, m.id]);
  res.status(201).json({ tempPassword: temp, phone: ph });
}));

if (fs.existsSync("dist")) app.use(express.static("dist"));
