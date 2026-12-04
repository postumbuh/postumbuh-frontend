import { useState, useEffect, useCallback } from "react";
import Beranda from "./Beranda.jsx";
import Jadwal from "./Jadwal.jsx";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";
import Kader from "./Kader.jsx";
import { api } from "./api.js";
import { home } from "./util.js";
const useRoute = () => {
  const [h, setH] = useState(location.hash || "#/");
  useEffect(() => { const f = () => { setH(location.hash || "#/"); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return h.slice(1) || "/";
};
export default function App() {
  const r = useRoute();
  const [pos, setPos] = useState({ name: "Posyandu", location: "" });
  const [user, setUser] = useState(undefined); // undefined = memuat, null = belum masuk
  const [boot, setBoot] = useState({ n: 0, fail: false });
  // Saat server/database masih menyala, coba lagi otomatis (maks. ±30 detik)
  const load = useCallback(async (n = 0) => {
    try {
      const [p, m] = await Promise.all([api.get("/posyandu"), api.get("/auth/me")]);
      setPos(p); setUser(m.user); setBoot({ n: 0, fail: false });
    } catch { if (n < 15) { setBoot({ n: n + 1, fail: false }); setTimeout(() => load(n + 1), 2000); } else setBoot({ n, fail: true }); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const f = () => { setUser(null); location.hash = "#/login"; }; addEventListener("auth-expired", f); return () => removeEventListener("auth-expired", f); }, []);
  const logout = async () => {
    try { await api.post("/auth/logout"); } catch {}
    try { localStorage.removeItem("postumbuh-draft"); } catch {}
    setUser(null); location.hash = "#/";
  };
  // Penjaga halaman berdasarkan login & role
  const isKader = r.startsWith("/kader"), isIbu = r === "/dashboard";
  const target = user === undefined ? null
    : (isKader || isIbu) && !user ? "#/login"
    : isKader && user.role !== "kader" ? home(user)
    : isIbu && user.role !== "ibu" ? home(user)
    : r === "/login" && user ? home(user) : null;
  useEffect(() => { if (target && location.hash !== target) location.replace(target); }, [target]);
  const Page = user === undefined || target ? null : isKader ? Kader : isIbu ? Dashboard : r === "/jadwal" ? Jadwal : r === "/login" ? Login : Beranda;
  return (
    <>
      <nav><div className="wrap">
        <div className="logo">PosTumbuh</div>
        <div>
          <a href="#/" className={r === "/" ? "on" : ""}>Beranda</a>
          <a href="#/jadwal" className={r === "/jadwal" ? "on" : ""}>Jadwal Posyandu</a>
          {user ? <>
            <a href={home(user)} className={"btn" + (isKader || isIbu ? " on" : "")}>{user.role === "kader" ? "Portal Kader" : "Dashboard Ibu"}</a>
            <a href="#/" onClick={(e) => { e.preventDefault(); logout(); }}>Keluar</a>
          </> : <a href="#/login" className={"btn" + (r === "/login" ? " on" : "")}>Masuk</a>}
        </div>
      </div></nav>
      <main className="page on"><div className="wrap">
        {Page ? <Page route={r} pos={pos} user={user} setUser={setUser} onLogin={setUser} />
          : user === undefined && (boot.fail
            ? <div className="card" style={{ margin: "40px auto", maxWidth: 480 }}><h3 style={{ marginTop: 0 }}>Server tidak dapat dihubungi</h3><p>Pastikan <code>npm run dev</code> berjalan dan PostgreSQL menyala (lihat pesan di terminal).</p><button className="btn" onClick={() => { setBoot({ n: 0, fail: false }); load(); }}>Coba lagi</button></div>
            : <p className="sub" style={{ padding: 40 }}>{boot.n > 0 ? "Menyiapkan sistem dan database… mohon tunggu." : "Memuat…"}</p>)}
      </div></main>
      <footer><div className="wrap">© 2026 PosTumbuh · {pos.name} · data tersimpan di PostgreSQL</div></footer>
    </>
  );
}
