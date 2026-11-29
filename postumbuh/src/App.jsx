import { useState, useEffect } from "react";
import Beranda from "./Beranda.jsx";
import Jadwal from "./Jadwal.jsx";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";
import Kader from "./Kader.jsx";
import { api } from "./api.js";
import { home, BRAND } from "./util.js";
const useRoute = () => {
  const [h, setH] = useState(location.hash || "#/");
  useEffect(() => { const f = () => { setH(location.hash || "#/"); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return h.slice(1) || "/";
};
export default function App() {
  const r = useRoute();
  const [pos, setPos] = useState({ name: "Posyandu", location: "" });
  const [user, setUser] = useState(undefined); // undefined = memuat, null = belum masuk
  useEffect(() => { api.get("/posyandu").then(setPos).catch(() => {}); api.get("/auth/me").then((d) => setUser(d.user)).catch(() => setUser(null)); }, []);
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
  const props = { route: r, pos, user, setUser };
  const Page = user === undefined || target ? null : isKader ? Kader : isIbu ? Dashboard : r === "/jadwal" ? Jadwal : r === "/login" ? Login : Beranda;
  return (
    <>
      <nav><div className="wrap">
        <div className="logo">{BRAND}</div>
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
        {Page ? <Page {...props} onLogin={setUser} /> : user === undefined && <p className="sub" style={{ padding: 40 }}>Memuat…</p>}
      </div></main>
      <footer><div className="wrap">© 2026 {BRAND} · {pos.name} · Prototipe frontend (data demo tersimpan di browser)</div></footer>
    </>
  );
}
