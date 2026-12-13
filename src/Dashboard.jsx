import { useState } from "react";
import { api, toSch, GIZI, num } from "./api.js";
import { ageMonths, fmtAge } from "./anthro.js";
import { useLoad, short, long, dayDiff, fmt } from "./util.js";
import Kms from "./Kms.jsx";
// Penjelasan bahasa sehari-hari untuk status_gizi dari server
const SAY = {
  baik: "Berat dan tinggi badan anak sesuai usianya. Pertahankan pola makan bergizi dan jadwal timbang bulan depan.",
  kurang: "Berat badan anak sedikit di bawah yang diharapkan. Perbaiki asupan makan dan pantau tiap bulan.",
  buruk: "Berat badan anak jauh di bawah yang diharapkan untuk umurnya. Segera konsultasikan ke kader atau Puskesmas.",
  lebih: "Berat badan anak di atas rata-rata untuk umurnya. Jaga pola makan dan pantau tiap bulan.",
};
const layanan = (s) => (s || "").split(/\s*(?:,|&|\bdan\b)\s*/i).filter(Boolean);

function Anak({ c, kids, onPick, onBack }) {
  const m = ageMonths(c.tanggal_lahir), mt = c.tanggal_timbang ? ageMonths(c.tanggal_lahir, c.tanggal_timbang) : m;
  const [riw] = useLoad(() => api.get(`/balita/${c.id_anak}/riwayat`).then((d) => d.data.penimbangan).catch(() => null), [c.id_anak]);
  const g = GIZI[c.status_gizi], kg = num(c.berat_badan);
  // Semua titik riwayat; bila riwayat gagal dimuat, tetap tampilkan titik terakhir dari /ibu/saya
  const pts = riw?.length ? riw.map((p) => ({ m: p.umur_bulan, kg: num(p.berat_badan) })) : [{ m: mt, kg }];
  const m0 = Math.min(...pts.map((p) => p.m));
  const [band] = useLoad(() => api.get(`/standar-who/kurva?indeks=BBU&jk=${c.jenis_kelamin}&dari=${Math.max(0, m0 - 2)}&sampai=${Math.min(60, mt + 2)}`).then((d) => d.data).catch(() => null), [c.id_anak, m0]);
  return (<>
    <div className="btns end"><button className="btn ghost sm" onClick={onBack}>Kembali ke Beranda Ibu</button></div>
    <div className="card">
      <div className="sec"><div><h1>{c.nama}</h1><p className="sub">Usia {fmtAge(m)} • {c.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"} • Lahir {short(c.tanggal_lahir)}</p></div>
        {g && <span className={"tag lg " + g.tone}>{g.label}</span>}</div>
      <p className="say">{c.status_gizi ? SAY[c.status_gizi] : "Belum ada hasil penimbangan. Ajak si kecil ke jadwal Posyandu berikutnya."}</p>
      {kids.length > 1 && <div className="chips"><span className="small">Ganti anak:</span>{kids.map((k) => <button key={k.id_anak} className={"chip" + (k === c ? " on" : "")} aria-pressed={k === c} onClick={() => onPick(k)}>{k.nama.split(" ")[0]}</button>)}</div>}
    </div>
    {c.tanggal_timbang && <>
      <h2 className="mt">Hasil Pemeriksaan Terakhir ({short(c.tanggal_timbang)})</h2>
      <div className="stats">
        <div className="stat"><small>Berat Badan</small><b>{fmt(c.berat_badan)} kg</b>{c.naik_bb != null && <span className={c.naik_bb ? "ok" : "warn"}>{c.naik_bb ? "Naik dari bulan lalu" : "Tidak naik dari bulan lalu"}</span>}</div>
        <div className="stat"><small>Tinggi Badan</small><b>{fmt(c.tinggi_badan)} cm</b>{c.z_tbu != null && <span className={c.z_tbu < -2 ? "warn" : "ok"}>{c.z_tbu < -2 ? "Di bawah standar usia, konsultasikan ke kader" : "Sesuai standar usia"}</span>}</div>
        <div className="stat"><small>Status Gizi</small><b className="md">{g?.label || "-"}</b><span>Dihitung dari standar WHO</span></div>
      </div>
      <div className="card mt"><div className="sec"><div><h3>Grafik Berat Badan</h3><p className="small">Titik di area hijau menandakan berat badan anak tumbuh dengan sehat.</p></div>
        <span className="legend"><span className="tag green">Area sehat</span><span className="tag teal">Berat anak</span></span></div>
        <Kms band={band} pts={pts} label={`Berat ${c.nama} ${fmt(kg)} kg pada usia ${mt} bulan`} />
      </div>
    </>}
  </>);
}

export default function Dashboard({ pos }) {
  const [data, , err] = useLoad(() => api.get("/ibu/saya").then((d) => d.data), []);
  const [notif, reloadNotif] = useLoad(() => api.get("/notifikasi?limit=5"), []);
  const [sel, setSel] = useState(null), [q, setQ] = useState("");
  const readAll = () => api.patch("/notifikasi/baca-semua").then(reloadNotif).catch(() => {});
  if (err) return <p className="note err">{err}</p>;
  if (!data) return <p className="sub" style={{ padding: 40 }}>Memuat…</p>;
  const { ibu, anak: kids } = data;
  if (sel) return <Anak c={kids.find((k) => k.id_anak === sel.id_anak) || sel} kids={kids} onPick={setSel} onBack={() => setSel(null)} />;
  const sch = data.jadwal_mendatang.map(toSch), nx = sch[0], d = nx ? dayDiff(nx.date) : null;
  const ql = q.trim().toLowerCase(), shown = kids.filter((k) => !ql || k.nama.toLowerCase().includes(ql));
  return (<>
    <h1>Halo, Bunda {ibu.nama.split(" ")[0]}!</h1>
    <p className="sub">Pantau jadwal Posyandu berikutnya dan lihat catatan tumbuh kembang buah hati Anda secara mudah.</p>
    {nx && d <= 1 && <div className="remind" role="status"><b>Pengingat:</b> {nx.title} {d === 0 ? "HARI INI" : "BESOK"}, {nx.time} WIB di {nx.place || pos.location}.</div>}
    <div className="card mt">
      <div className="sec bl"><h2>Jadwal Posyandu Berikutnya</h2>{nx && <span className="tag green">{d === 0 ? "Hari Ini" : "Akan Datang"}</span>}</div>
      {nx ? <>
        <h3 className="big">{nx.title}</h3>
        <div className="facts two"><div>{long(nx.date)}</div><div>{nx.time} WIB</div><div>{nx.place || pos.location}</div></div>
        {nx.note && <div className="bt"><p className="small">Layanan yang tersedia:</p><div className="chips">{layanan(nx.note).map((l) => <span key={l} className="tag">{l}</span>)}</div></div>}
      </> : <p>Belum ada jadwal mendatang.</p>}
    </div>
    <div className="sec mt"><div><h2>Daftar Anak Terdaftar</h2><p className="small">Pilih nama anak untuk melihat grafik dan hasil pemeriksaan.</p></div>
      {kids.length > 3 && <input type="search" aria-label="Cari nama anak" placeholder="Cari nama anak…" value={q} onChange={(e) => setQ(e.target.value)} />}</div>
    {!kids.length && <p>Belum ada data anak yang terdaftar. Hubungi petugas posyandu.</p>}
    <div className="grid3">{shown.map((k) => <div className="card kid" key={k.id_anak}>
      <div className="sec"><h3>{k.nama}</h3>{GIZI[k.status_gizi] && <span className={"tag " + GIZI[k.status_gizi].tone}>{GIZI[k.status_gizi].label}</span>}</div>
      <p className="small">Usia {fmtAge(ageMonths(k.tanggal_lahir))} • {short(k.tanggal_lahir)}</p>
      <div className="last">{k.tanggal_timbang ? <><small>Pemeriksaan terakhir ({short(k.tanggal_timbang)})</small><b>{fmt(k.berat_badan)} kg • {fmt(k.tinggi_badan)} cm</b></> : <small>Belum ada riwayat penimbangan.</small>}</div>
      <button className="btn wide" onClick={() => setSel(k)} aria-label={`Lihat perkembangan ${k.nama}`}>Lihat Perkembangan</button>
    </div>)}</div>
    <div className="card mt"><div className="sec"><h2>Notifikasi{notif?.belum_dibaca ? ` (${notif.belum_dibaca} baru)` : ""}</h2>
      {notif?.belum_dibaca > 0 && <button className="btn ghost sm" onClick={readAll}>Tandai semua dibaca</button>}</div>
      {notif?.data?.length ? notif.data.map((x) => <div className="row" key={x.id_notifikasi}><span className="small">{short(String(x.dikirim_pada).slice(0, 10))}</span>
        <span>{!x.dibaca && <span className="tag teal">Baru</span>} <b>{x.judul}</b> · {x.isi}</span></div>)
        : <p>Belum ada notifikasi.</p>}
    </div>
  </>);
}
