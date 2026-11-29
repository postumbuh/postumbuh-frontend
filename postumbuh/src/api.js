// "API" PosTumbuh versi frontend-only: semua data dari src/data/seed.js, perubahan disimpan di localStorage
// browser. Antarmukanya sama dengan versi backend (api.get/post/patch/del), jadi nanti cukup ganti isi
// file ini dengan fetch ke server tanpa mengubah halaman lain.
import { makeSeed } from "./data/seed.js";

const DB_KEY = "postumbuh-db-v1", SES_KEY = "postumbuh-session", DAYS = 7;
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
let db = store.get(DB_KEY) || makeSeed();
const save = () => store.set(DB_KEY, db);
const nextId = (list) => list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const copy = (x) => JSON.parse(JSON.stringify(x));
const fail = (status, error) => { throw { status, error }; };

const normPhone = (p) => String(p || "").replace(/[\s-]/g, "").replace(/^\+?62/, "0");
const tempPassword = () => String(100000 + Math.floor(Math.random() * 900000));
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const isTime = (s) => /^\d{2}:\d{2}$/.test(s || "");
const num = (v) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const pub = (u) => ({ id: u.id, phone: u.phone, role: u.role, name: u.name, motherId: u.motherId, mustChange: u.mustChange });
const sch = (r) => ({ ...r, time: `${r.start}–${r.end}` });
const kid = (c) => { const m = db.mothers.find((x) => x.id === c.motherId), u = db.users.find((x) => x.motherId === c.motherId); return { id: c.id, name: c.name, sex: c.sex, dob: c.dob, motherId: c.motherId, mother: m?.name, phone: u?.phone ?? null }; };
const byDate = (a, b) => a.date.localeCompare(b.date) || a.id - b.id;

// ---------- sesi ----------
const me = () => { const s = store.get(SES_KEY); return s && s.exp > Date.now() ? db.users.find((u) => u.id === s.uid) || null : null; };
const need = (role) => { const u = me(); if (!u) fail(401, "Silakan masuk terlebih dahulu."); if (role && u.role !== role) fail(403, "Akun Anda tidak punya akses ke fitur ini."); return u; };
const tries = new Map(); // pembatas login: 5 gagal / 10 menit per nomor HP

// ---------- rute ----------
const routes = [];
const on = (method, path, fn) => routes.push({ method, re: new RegExp("^" + path.replace(/:\w+/g, "([^/]+)") + "$"), fn });

on("GET", "/posyandu", () => db.posyandu);
on("GET", "/schedules", () => [...db.schedules].sort((a, b) => byDate(a, b) || a.start.localeCompare(b.start)).map(sch));

on("POST", "/auth/login", (_p, _q, b) => {
  const phone = normPhone(b?.phone), pw = String(b?.password || ""), t = tries.get(phone);
  if (t && t.n >= 5 && Date.now() - t.at < 600000) fail(429, "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.");
  const u = db.users.find((x) => x.phone === phone && x.password === pw);
  if (!u) { tries.set(phone, { n: (t && Date.now() - t.at < 600000 ? t.n : 0) + 1, at: Date.now() }); fail(401, "Nomor HP atau password salah."); }
  tries.delete(phone);
  store.set(SES_KEY, { uid: u.id, exp: Date.now() + DAYS * 864e5 });
  return { user: pub(u) };
});
on("GET", "/auth/me", () => ({ user: me() && pub(me()) }));
on("POST", "/auth/logout", () => { store.set(SES_KEY, null); return { ok: true }; });
on("POST", "/auth/password", (_p, _q, b) => {
  const u = need();
  if (String(b?.next || "").length < 6 || String(b.next).length > 64) fail(400, "Password baru 6–64 karakter.");
  if (u.password !== String(b.current || "")) fail(400, "Password saat ini salah.");
  u.password = b.next; u.mustChange = false; save();
  return { ok: true };
});

on("GET", "/me/dashboard", () => {
  const u = need("ibu"), m = db.mothers.find((x) => x.id === u.motherId);
  const kids = db.children.filter((c) => c.motherId === m.id).sort((a, b) => a.dob.localeCompare(b.dob));
  return { mother: { id: m.id, name: m.name, age: m.age, address: m.address, phone: u.phone },
    children: kids.map((k) => ({ id: k.id, name: k.name, sex: k.sex, dob: k.dob, records: db.records.filter((r) => r.childId === k.id).sort(byDate) })) };
});

on("GET", "/children", (_p, q) => { need("kader"); const s = (q.q || "").trim().toLowerCase(); return db.children.filter((c) => c.name.toLowerCase().includes(s)).sort((a, b) => a.name.localeCompare(b.name)).map(kid); });
on("POST", "/children", (_p, _q, b) => {
  need("kader");
  const { name, dob, sex, mother } = b || {};
  if (!name?.trim() || !isDate(dob) || !["L", "P"].includes(sex) || !mother?.trim()) fail(400, "Lengkapi nama anak, tanggal lahir, jenis kelamin, dan nama ibu.");
  const ph = normPhone(b.phone) || null;
  let mid = null, temp = null;
  if (ph) {
    const u = db.users.find((x) => x.phone === ph);
    if (u && u.role !== "ibu") fail(409, "Nomor HP itu dipakai akun kader.");
    mid = u?.motherId ?? null;
  }
  if (!mid) {
    mid = nextId(db.mothers); db.mothers.push({ id: mid, name: mother.trim(), age: null, address: "" });
    if (ph) { temp = tempPassword(); db.users.push({ id: nextId(db.users), phone: ph, password: temp, role: "ibu", name: mother.trim(), motherId: mid, mustChange: true }); }
  }
  const c = { id: nextId(db.children), motherId: mid, name: name.trim(), sex, dob }; db.children.push(c); save();
  return { ...kid(c), tempPassword: temp };
});
on("GET", "/children/:id/records", (p) => { need("kader"); return db.records.filter((r) => r.childId === +p[0]).sort(byDate); });
on("POST", "/records", (_p, _q, b) => {
  need("kader");
  const { childId, date, kg, cm, hadir = true, imun = [], vitA = false } = b || {};
  if (!db.children.some((c) => c.id === childId)) fail(404, "Anak tidak ditemukan.");
  if (!isDate(date)) fail(400, "Tanggal tidak valid.");
  if (hadir && !(num(kg) > 0)) fail(400, "Berat badan wajib diisi.");
  const r = { id: nextId(db.records), childId, date, kg: hadir ? num(kg) : null, cm: hadir ? num(cm) : null, hadir: !!hadir, imun, vitA: !!vitA };
  db.records.push(r); save(); return r;
});
on("GET", "/rekap", (_p, q) => {
  need("kader");
  if (!/^\d{4}-\d{2}$/.test(q.month || "")) fail(400, "Format bulan YYYY-MM.");
  const last = new Map();
  db.records.filter((r) => r.date.startsWith(q.month)).sort(byDate).forEach((r) => last.set(r.childId, r)); // pengukuran terakhir tiap anak di bulan itu
  return [...last.values()].map((r) => ({ ...r, child: kid(db.children.find((c) => c.id === r.childId)) })).sort((a, b) => a.child.name.localeCompare(b.child.name));
});

on("POST", "/schedules", (_p, _q, b) => {
  need("kader");
  const { date, start, end, place, services = [] } = b || {};
  if (!isDate(date) || !isTime(start) || !isTime(end) || !place?.trim()) fail(400, "Isi tanggal, jam mulai, jam selesai, dan tempat.");
  if (end <= start) fail(400, "Jam selesai harus setelah jam mulai.");
  if (db.schedules.some((s) => s.date === date && s.start === start)) fail(409, "Jadwal bentrok: sudah ada jadwal pada tanggal dan jam mulai yang sama.");
  const s = { id: nextId(db.schedules), date, start, end, place: place.trim(), services, note: "" }; db.schedules.push(s); save(); return sch(s);
});
on("PATCH", "/schedules/:id", (p, _q, b) => {
  need("kader"); const s = db.schedules.find((x) => x.id === +p[0]); if (!s) fail(404, "Jadwal tidak ditemukan.");
  s.note = String(b?.note ?? "").slice(0, 300); save(); return { ok: true };
});
on("DELETE", "/schedules/:id", (p) => { need("kader"); db.schedules = db.schedules.filter((x) => x.id !== +p[0]); save(); return { ok: true }; });

on("GET", "/accounts", () => {
  need("kader");
  return [...db.mothers].sort((a, b) => a.name.localeCompare(b.name)).map((m) => {
    const u = db.users.find((x) => x.motherId === m.id);
    return { motherId: m.id, name: m.name, userId: u?.id ?? null, phone: u?.phone ?? null, mustChange: u?.mustChange ?? null,
      children: db.children.filter((c) => c.motherId === m.id).sort((a, b) => a.dob.localeCompare(b.dob)).map((c) => c.name).join(", ") };
  });
});
on("POST", "/accounts/:id/reset-password", (p) => {
  need("kader"); const u = db.users.find((x) => x.id === +p[0] && x.role === "ibu"); if (!u) fail(404, "Akun ibu tidak ditemukan.");
  u.password = tempPassword(); u.mustChange = true; save(); return { tempPassword: u.password };
});
on("POST", "/mothers/:id/account", (p, _q, b) => {
  need("kader");
  const ph = normPhone(b?.phone);
  if (!/^0\d{8,13}$/.test(ph)) fail(400, "Nomor HP tidak valid.");
  const m = db.mothers.find((x) => x.id === +p[0]); if (!m) fail(404, "Data ibu tidak ditemukan.");
  if (db.users.some((x) => x.motherId === m.id)) fail(409, "Ibu ini sudah punya akun.");
  if (db.users.some((x) => x.phone === ph)) fail(409, "Nomor HP sudah dipakai akun lain.");
  const temp = tempPassword(); db.users.push({ id: nextId(db.users), phone: ph, password: temp, role: "ibu", name: m.name, motherId: m.id, mustChange: true }); save();
  return { tempPassword: temp, phone: ph };
});
on("POST", "/reset", () => { need("kader"); db = makeSeed(); save(); return { ok: true }; }); // kembalikan ke data dummy awal

// ---------- pintu masuk (sama seperti fetch versi backend) ----------
const call = async (method, url, body) => {
  const [path, qs = ""] = url.split("?"), q = Object.fromEntries(new URLSearchParams(qs));
  try {
    for (const r of routes) { const m = r.method === method && path.match(r.re); if (m) return copy(r.fn(m.slice(1), q, body)); }
    fail(404, "Tidak ditemukan.");
  } catch (e) {
    if (e.status === 401 && !url.startsWith("/auth/login")) window.dispatchEvent(new Event("auth-expired"));
    throw new Error(e.error || "Terjadi kesalahan, coba lagi.");
  }
};
export const api = { get: (u) => call("GET", u), post: (u, b) => call("POST", u, b), patch: (u, b) => call("PATCH", u, b), del: (u) => call("DELETE", u) };
