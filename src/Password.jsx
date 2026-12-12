import { useState } from "react";
import { api } from "./api.js";
export default function Password({ onDone, intro }) {
  const [f, setF] = useState({ current: "", next: "", again: "" }), [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (f.next !== f.again) return setMsg({ err: "Konfirmasi password baru tidak sama." });
    try { await api.post("/auth/ganti-password", { password_lama: f.current, password_baru: f.next }); setMsg({ ok: "Password berhasil diganti." }); setF({ current: "", next: "", again: "" }); onDone?.(); }
    catch (x) { setMsg({ err: x.message }); }
  };
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setMsg(null); };
  return (
    <form className="card form" style={{ maxWidth: 420 }} onSubmit={submit}>
      <h3 style={{ marginTop: 0 }}>Ganti password</h3>
      {intro && <p className="small">{intro}</p>}
      <label>Password saat ini<input type="password" autoComplete="current-password" value={f.current} onChange={set("current")} /></label>
      <label>Password baru (min. 6 karakter)<input type="password" autoComplete="new-password" value={f.next} onChange={set("next")} /></label>
      <label>Ulangi password baru<input type="password" autoComplete="new-password" value={f.again} onChange={set("again")} /></label>
      {msg && <p className={"note " + (msg.err ? "err" : "ok")}>{msg.err || msg.ok}</p>}
      <button className="btn" disabled={!f.current || !f.next}>Simpan password</button>
    </form>
  );
}
