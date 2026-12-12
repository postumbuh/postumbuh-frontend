import { useState, useEffect, useCallback } from "react";
import Beranda from "./Beranda.jsx";
import Jadwal from "./Jadwal.jsx";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";
import Kader from "./Kader.jsx";
import Password from "./Password.jsx";
import { api, session } from "./api.js";
import { home, isIbu, POS } from "./util.js";
const useRoute = () => {
  const [h, setH] = useState(location.hash || "#/");
  useEffect(() => { const f = () => { setH(location.hash || "#/"); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return h.slice(1) || "/";
};
export default function App() {
  const r = useRoute();
  const pos = POS;
  const [user, setUser] = useState(undefined); // undefined = memuat, null = belum masuk
  const [boot, setBoot] = useState({ n: 0, fail: false });
  // Token tersimpan dicek ke /auth/me; bila server belum menyala, coba lagi otomatis (maks. ±30 detik)
  const load = useCallback(async (n = 0) => {
    if (!session.token()) { setUser(null); return; }
    try {
      const me = (await api.get("/auth/me")).data;
      setUser({ ...session.user(), ...me }); setBoot({ n: 0, fail: false });
    } catch (e) {
      if (e.status === 401) { setUser(null); return; }
      if (n < 15) { setBoot({ n: n + 1, fail: false }); setTimeout(() => load(n + 1), 2000); } else setBoot({ n, fail: true });
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const f = () => { setUser(null); location.hash = "#/login"; }; addEventListener("auth-expired", f); return () => removeEventListener("auth-expired", f); }, []);
  const onLogin = (token, u) => { session.save(token, u); setUser(u); };
  // JWT tidak bisa dicabut di server: keluar = hapus token di perangkat ini
  const logout = () => {
    session.clear();
    try { localStorage.removeItem("postumbuh-draft"); } catch {}
    setUser(null); location.hash = "#/";
  };
  // Penjaga halaman berdasarkan login & peran (admin/petugas -> Portal Petugas, ibu -> Dashboard)
  const isKader = r.startsWith("/kader"), isDash = r === "/dashboard";
  const target = user === undefined ? null
    : (isKader || isDash) && !user ? "#/login"
    : isKader && isIbu(user) ? home(user)
    : isDash && !isIbu(user) ? home(user)
    : r === "/login" && user ? home(user) : null;
  useEffect(() => { if (target && location.hash !== target) location.replace(target); }, [target]);
  // Akun baru dari petugas (wajib_ganti_password) harus ganti password sebelum membuka halaman terlindungi
  const pwDone = () => { const u = { ...user, wajib_ganti_password: false }; session.save(session.token(), u); setUser(u); };
  const forcePw = user?.wajib_ganti_password && (isKader || isDash) && !target;
  const Page = user === undefined || target ? null : isKader ? Kader : isDash ? Dashboard : r === "/jadwal" ? Jadwal : r === "/login" ? Login : Beranda;
  return (
    <>
      <nav><div className="wrap">
        <div className="logo"><img src="/img/logo.png" alt="" /><span>PosTumbuh<small>Posyandu Bertumbuh</small></span></div>
        <div>
          <a href="#/" className={r === "/" ? "on" : ""}>Beranda</a>
          <a href="#/jadwal" className={r === "/jadwal" ? "on" : ""}>Jadwal Posyandu</a>
          {user ? <>
            <a href={home(user)} className={"btn" + (isKader || isDash ? " on" : "")}>{isIbu(user) ? "Dashboard Ibu" : "Portal Petugas"}</a>
            <a href="#/" onClick={(e) => { e.preventDefault(); logout(); }}>Keluar</a>
          </> : <a href="#/login" className={"btn" + (r === "/login" ? " on" : "")}>Masuk</a>}
        </div>
      </div></nav>
      <main className="page on"><div className="wrap">
        {forcePw ? <Password onDone={pwDone} intro="Ini pertama kali Anda masuk. Ganti password sementara dari petugas dengan password Anda sendiri." />
          : Page ? <Page route={r} pos={pos} user={user} setUser={setUser} onLogin={onLogin} />
          : user === undefined && (boot.fail
            ? <div className="card" style={{ margin: "40px auto", maxWidth: 480 }}><h3 style={{ marginTop: 0 }}>Server tidak dapat dihubungi</h3><p>Pastikan backend PosTumbuh (<code>postumbuh-backend</code>) berjalan, lalu <code>npm run dev</code> di folder ini.</p><button className="btn" onClick={() => { setBoot({ n: 0, fail: false }); load(); }}>Coba lagi</button></div>
            : <p className="sub" style={{ padding: 40 }}>{boot.n > 0 ? "Menghubungi server… mohon tunggu." : "Memuat…"}</p>)}
      </div></main>
      <footer><div className="wrap">© 2026 PosTumbuh · {pos.name}</div></footer>
    </>
  );
}
