import { useState } from "react";
import { api } from "./api.js";
export default function Login({ pos, onLogin }) {
  const [u, setU] = useState(""), [pw, setPw] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const d = await api.post("/auth/login", { username: u.trim(), password: pw });
      onLogin(d.token, d.user);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (<main className="auth">
    <form className="card form" onSubmit={submit}>
      <img src="/img/logo.png" alt="" className="auth-logo" />
      <h1>Masuk ke PosTumbuh</h1>
      <p className="sub">PosTumbuh · {pos.name}</p>
      <label>Username<input autoComplete="username" placeholder="Masukkan username" value={u} onChange={(e) => setU(e.target.value)} /></label>
      <label>Password<input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {err && <p className="note err">{err}</p>}
      <button className="btn wide" disabled={busy || !u || !pw}>{busy ? "Memproses…" : "Masuk"}</button>
      <hr />
      <p className="small center">Kader dan ibu balita masuk dengan akun dari Posyandu. Belum punya akun atau lupa password? Hubungi petugas {pos.name}.</p>
      {import.meta.env.DEV && <p className="small demo"><b>Akun demo (mode dev):</b><br />admin / password123 · kader.wulan / password123<br />ibu.ani, ibu.dewi, ibu.rina / password123</p>}
    </form>
    <a href="#/" className="back">Kembali ke Beranda</a>
  </main>);
}
