import { useState } from "react";
import { api } from "./api.js";
export default function Login({ pos, onLogin }) {
  const [mode, setMode] = useState("masuk");
  const [u, setU] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      if (mode === "daftar") {
        if (!/^\d{16}$/.test(u.trim())) throw new Error("NIK harus 16 digit angka.");
        if (pw.length < 6) throw new Error("Password minimal 6 karakter.");
        if (pw !== pw2) throw new Error("Konfirmasi password tidak sama.");
        await api.post("/auth/register", { username: u.trim(), password: pw, peran: "ibu" });
      }
      const d = await api.post("/auth/login", { username: u.trim(), password: pw });
      onLogin(d.token, d.user);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const sw = (m) => { setMode(m); setErr(""); setPw(""); setPw2(""); };
  const daftar = mode === "daftar";
  return (<div className="auth">
    <img className="illus" src={daftar ? "/img/ilustrasi-anak.jpg" : "/img/ilustrasi-ukur.jpg"} alt="Kader posyandu bersama ibu dan balita" />
    <div>
    <div className="brand"><img src="/img/logo.png" alt="" /><h2 style={{ margin: 0 }}>{daftar ? "Daftar Akun Ibu" : "Masuk ke PosTumbuh"}</h2></div>
    <p className="sub" style={{ marginBottom: 18 }}>{daftar ? "Gunakan NIK yang sudah didata petugas posyandu sebagai username." : "Petugas masuk dengan username. Ibu masuk dengan NIK. Anda otomatis diarahkan ke halaman masing-masing."}</p>
    <form className="card form" onSubmit={submit}>
      <label>{daftar ? "NIK (16 digit)" : "Username / NIK"}<input inputMode={daftar ? "numeric" : "text"} autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} /></label>
      <label>Password<input type="password" autoComplete={daftar ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {daftar && <label>Ulangi password<input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>}
      {err && <p className="note err">{err}</p>}
      <div className="btns"><button className="btn" disabled={busy || !u || !pw}>{busy ? "Memproses…" : daftar ? "Daftar dan masuk" : "Masuk"}</button></div>
      <p className="small" style={{ marginTop: 12 }}>
        {daftar
          ? <>Sudah punya akun? <a href="#/login" onClick={(e) => { e.preventDefault(); sw("masuk"); }}>Masuk</a></>
          : <>Ibu belum punya akun? <a href="#/login" onClick={(e) => { e.preventDefault(); sw("daftar"); }}>Daftar dengan NIK</a>. Lupa password? Hubungi petugas {pos.name}.</>}
      </p>
    </form>
    {import.meta.env.DEV && <div className="card" style={{ maxWidth: 440, marginTop: 16 }}><b>Akun demo</b> <span className="small">(hanya tampil di mode dev, dari seed backend)</span>
      <p className="small" style={{ marginTop: 6 }}>Admin: admin / password123<br />Petugas: bidan.lestari atau kader.wulan / password123<br />Ibu: klik "Daftar dengan NIK", NIK 3275010101900001, password ibu12345 (sekali saja), lalu masuk</p></div>}
    </div>
  </div>);
}
