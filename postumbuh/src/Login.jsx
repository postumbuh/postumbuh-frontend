import { useState } from "react";
import { api } from "./api.js";
export default function Login({ pos, onLogin }) {
  const [phone, setPhone] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { onLogin((await api.post("/auth/login", { phone, password: pw })).user); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (<>
    <div className="head"><h2>Masuk ke PosTumbuh</h2><p className="sub">Masukkan nomor HP dan password. Kader dan ibu otomatis diarahkan ke halamannya masing-masing.</p></div>
    <form className="card form" style={{ maxWidth: 420 }} onSubmit={submit}>
      <label>Nomor HP<input inputMode="tel" autoComplete="username" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      <label>Password<input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {err && <p className="note err">{err}</p>}
      <div className="btns"><button className="btn" disabled={busy || !phone || !pw}>{busy ? "Memproses…" : "Masuk"}</button></div>
      <p className="small" style={{ marginTop: 12 }}>Belum punya akun atau lupa password? Hubungi kader {pos.name}.</p>
    </form>
    {import.meta.env.DEV && <div className="card" style={{ maxWidth: 420, marginTop: 16 }}><b>Akun demo</b> <span className="small">(hanya tampil di mode dev)</span>
      <p className="small" style={{ marginTop: 6 }}>Kader: 081200000001 / kader123<br />Ibu: 081234567890 / ibu123<br />Akun lain: lihat README.md</p></div>}
  </>);
}
