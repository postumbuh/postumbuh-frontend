import { home } from "./util.js";
const F = [["Tumbuh Kembang Anak", "Hasil penimbangan terakhir dan status gizi anak, dengan penjelasan bahasa sehari-hari.", "ukur"], ["Jadwal dan Pengingat", "Jadwal posyandu terdekat tampil besar, dengan pengingat sebelum hari-H.", "anak"], ["Catat dan Rekap Petugas", "Petugas mencatat sekali per jadwal, status gizi dihitung otomatis, rekap tiap kegiatan tersusun sendiri.", "vitamin"]];
const C = [["1. Daftar", "Petugas mendata ibu (NIK) dan anak, lalu ibu membuat akun dengan NIK-nya."], ["2. Datang ke Posyandu", "Petugas mencatat hasil penimbangan dan pemeriksaan."], ["3. Pantau", "Ibu melihat perkembangan langsung dari dashboard."]];
export default function Beranda({ pos, user }) {
  const to = user ? home(user) : "#/login", label = user ? "Buka Dashboard" : "Masuk";
  return (<>
    <div className="hero">
      <div>
        <p className="small" style={{ marginBottom: 8 }}>PosTumbuh · {pos.name} · {pos.location}</p>
        <h1>Pantau tumbuh kembang si kecil, dalam satu tempat.</h1>
        <p>PosTumbuh membantu kader mencatat penimbangan dengan cepat, dan ibu melihat tumbuh kembang anak, imunisasi, serta jadwal posyandu terdekat.</p>
        <a className="btn" href={to}>{label}</a>
        <a className="btn out" href="#/jadwal" style={{ marginLeft: 10 }}>Lihat Jadwal</a>
      </div>
      <img className="illus" src="/img/ilustrasi-timbang.jpg" alt="Kader posyandu menimbang balita bersama ibunya" />
    </div>
    <section><h2>Fitur utama</h2><p className="sub">Dirancang sederhana agar mudah dipakai ibu dan kader posyandu.</p>
      <div className="grid3">{F.map(([t, d, img]) => <div className="card" key={t}><img className="illus" src={`/img/ilustrasi-${img}.jpg`} alt="" /><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <section><h2>Cara kerja</h2><p className="sub">Tiga langkah mudah.</p>
      <div className="grid3">{C.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <section><div className="band"><h2>Mulai pantau hari ini</h2><p>Gratis untuk seluruh ibu dan anak di wilayah posyandu Anda.</p><a className="btn" href={to}>{label}</a></div></section>
  </>);
}
