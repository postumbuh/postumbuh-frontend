import { home, isIbu } from "./util.js";
const F = [["Catat Kehadiran Cepat", "Cari nama balita yang hadir atau daftarkan anak baru langsung saat kegiatan berlangsung."],
  ["Data Pengukuran Terstruktur", "Simpan berat badan, tinggi badan, vaksinasi, dan vitamin dalam satu alur pemeriksaan."],
  ["Rekap Bulanan Siap Unduh", "Lihat daftar pemeriksaan per bulan dan unduh laporan Excel atau PDF."]];
const D = [["timbang", "Penimbangan balita", "Berat badan anak dicatat dan dibandingkan dengan standar WHO."], ["ukur", "Pengukuran tinggi badan", "Tinggi badan dipantau untuk mendeteksi stunting sejak dini."], ["vitamin", "Pemberian vitamin A", "Kapsul vitamin A dan imunisasi tercatat di riwayat anak."]];
export default function Beranda({ pos, user }) {
  const to = user ? home(user) : "#/login";
  const label = !user ? "Masuk" : isIbu(user) ? "Buka Beranda Ibu" : "Buka Dashboard Kader";
  return (<>
    <section className="hero">
      <div>
        <span className="tag green">{pos.name} · {pos.location}</span>
        <h1>Bersama Memantau Tumbuh Kembang Anak</h1>
        <p>PosTumbuh membantu kader Posyandu mencatat kehadiran balita, memasukkan hasil penimbangan dan imunisasi, serta menyiapkan rekap bulanan. Ibu dapat memantau perkembangan si kecil dari beranda ibu.</p>
        <a className="btn" href={to}>{label}</a>
        <p className="small mt">{user ? `Anda masuk sebagai ${user.nama || user.username}.` : "Akun ibu dibuatkan oleh kader Posyandu."}</p>
      </div>
      <img className="illus" src="/img/ilustrasi-anak.jpg" alt="Kader posyandu memeriksa balita bersama ibunya" />
    </section>
    <section className="band"><div className="grid3">{F.map(([t, d]) => <div key={t}><h2>{t}</h2><p>{d}</p></div>)}</div></section>
    <section>
      <h2>Dokumentasi Kegiatan</h2><p className="sub">Sekilas pelaksanaan penimbangan, pemeriksaan tumbuh kembang, dan pemberian vitamin balita.</p>
      <div className="grid3">{D.map(([img, t, d]) => <div className="card doc" key={img}><img className="illus" src={`/img/ilustrasi-${img}.jpg`} alt="" /><h3>{t}</h3><p className="small">{d}</p></div>)}</div>
    </section>
  </>);
}
