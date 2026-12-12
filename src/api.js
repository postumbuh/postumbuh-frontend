// Klien API untuk postumbuh-backend (Express + JWT). Semua request lewat /api (di-proxy Vite).
const TK = "postumbuh-token", US = "postumbuh-user";
const ls = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};

export const session = {
  token: () => ls.get(TK),
  user: () => { try { return JSON.parse(ls.get(US)); } catch { return null; } },
  save: (token, user) => { ls.set(TK, token); ls.set(US, JSON.stringify(user)); },
  clear: () => { ls.set(TK, null); ls.set(US, null); },
};

const call = async (method, url, body) => {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  const t = session.token();
  if (t) headers.Authorization = "Bearer " + t;
  let r;
  try { r = await fetch("/api" + url, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error("Tidak dapat terhubung ke server PosTumbuh."); }
  const d = await r.json().catch(() => ({}));
  // 401 di login/ganti password = kata sandi salah, bukan token kedaluwarsa
  if (r.status === 401 && !url.startsWith("/auth/login") && !url.startsWith("/auth/ganti-password")) { session.clear(); window.dispatchEvent(new Event("auth-expired")); }
  // 5xx tanpa pesan = proxy Vite gagal menjangkau backend (backend belum jalan / BACKEND_URL salah)
  if (!r.ok) { const e = new Error(d.message || (r.status >= 500 ? "Backend PosTumbuh tidak dapat dihubungi. Pastikan postumbuh-backend sudah berjalan (npm run dev di folder backend)." : "Terjadi kesalahan, coba lagi.")); e.status = r.status; throw e; }
  return d;
};
export const api = {
  get: (u) => call("GET", u), post: (u, b) => call("POST", u, b || {}),
  put: (u, b) => call("PUT", u, b || {}), patch: (u, b) => call("PATCH", u, b || {}), del: (u) => call("DELETE", u),
};

// ---------- Pemetaan bentuk data backend -> bentuk yang dipakai komponen ----------
const n = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
const hm = (t) => (t ? String(t).slice(0, 5) : "");
export const toSch = (j) => ({
  id: j.id_jadwal, date: j.tanggal, start: hm(j.jam_mulai), end: hm(j.jam_selesai),
  time: `${hm(j.jam_mulai)}–${hm(j.jam_selesai)}`, place: j.lokasi || "", title: j.nama_kegiatan, note: j.keterangan || "",
});
export const toKid = (a) => ({
  id: a.id_anak, name: a.nama, sex: a.jenis_kelamin, dob: a.tanggal_lahir,
  mother: a.nama_ibu, motherId: a.id_ibu, months: a.usia_bulan,
});
export const toRec = (p) => ({
  date: p.tanggal, kg: n(p.berat_badan), cm: n(p.tinggi_badan), lk: n(p.lingkar_kepala), status: p.status_gizi, note: p.catatan || "",
});
// status_gizi dari server: baik | kurang | buruk | lebih
export const GIZI = {
  baik: { tone: "green", label: "Gizi baik" },
  kurang: { tone: "orange", label: "Gizi kurang" },
  buruk: { tone: "red", label: "Gizi buruk" },
  lebih: { tone: "yellow", label: "Gizi lebih" },
};
export const num = n;
