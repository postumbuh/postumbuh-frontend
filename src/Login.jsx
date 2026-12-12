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
  return (<div className="auth">
    <img className="illus" src="/img/ilustrasi-ukur.jpg" alt="Kader posyandu bersama ibu dan balita" />
    <div>
    <div className="brand"><img src="/img/logo.png" alt="" /><h2 style={{ margin: 0 }}>Masuk ke PosTumbuh</h2></div>
    <p className="sub" style={{ marginBottom: 18 }}>Masuk dengan username dan password. Akun ibu dibuatkan oleh petugas posyandu. Anda otomatis diarahkan ke halaman masing-masing.</p>
    <form className="card form" onSubmit={submit}>
      <label>Username<input autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} /></label>
      <label>Password<input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {err && <p className="note err">{err}</p>}
      <div className="btns"><button className="btn" disabled={busy || !u || !pw}>{busy ? "Memproses…" : "Masuk"}</button></div>
      <p className="small" style={{ marginTop: 12 }}>Belum punya akun atau lupa password? Hubungi petugas {pos.name}.</p>
    </form>
    {import.meta.env.DEV && <div className="card" style={{ maxWidth: 440, marginTop: 16 }}><b>Akun demo</b> <span className="small">(hanya tampil di mode dev, dari seed backend)</span>
      <p className="small" style={{ marginTop: 6 }}>Admin: admin / password123<br />Petugas: bidan.lestari atau kader.wulan / password123<br />Ibu: ibu.ani, ibu.dewi atau ibu.rina / password123 (diminta ganti password saat pertama masuk)</p></div>}
    </div>
  </div>);
}
