import { home } from "./util.js";
const F = [["Tumbuh Kembang Anak", "Grafik berat badan setiap bulan, lengkap dengan status dan penjelasan bahasa sehari-hari."], ["Jadwal dan Pengingat", "Jadwal posyandu terdekat tampil besar, dengan pengingat sebelum hari-H."], ["Catat dan Rekap Kader", "Kader mencatat sekali, umur dihitung otomatis, rekap bulanan tersusun sendiri."]];
const C = [["1. Daftar", "Kader mendaftarkan anak dan nomor HP ibu."], ["2. Datang ke Posyandu", "Kader mencatat hasil penimbangan dan pemeriksaan."], ["3. Pantau", "Ibu melihat perkembangan langsung dari dashboard."]];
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
      <div className="img" style={{ height: 340 }}>IMG · ilustrasi ibu dan anak</div>
    </div>
    <section><h2>Fitur utama</h2><p className="sub">Dirancang sederhana agar mudah dipakai ibu dan kader posyandu.</p>
      <div className="grid3">{F.map(([t, d]) => <div className="card" key={t}><div className="ic">IMG</div><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <section><h2>Cara kerja</h2><p className="sub">Tiga langkah mudah.</p>
      <div className="grid3">{C.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <section><div className="band"><h2>Mulai pantau hari ini</h2><p>Gratis untuk seluruh ibu dan anak di wilayah posyandu Anda.</p><a className="btn" href={to}>{label}</a></div></section>
  </>);
}
