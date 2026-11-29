import { useState } from "react";
import { api } from "./api.js";
import Password from "./Password.jsx";
import { ageMonths, fmtAge, status, drastic } from "./anthro.js";
import { useLoad, upcoming, short, mon, dayDiff, IMUN } from "./util.js";
export default function Dashboard({ pos, user, setUser }) {
  const [data, , err] = useLoad(() => api.get("/me/dashboard"), []);
  const [sch] = useLoad(() => api.get("/schedules"), []);
  const [sel, setSel] = useState(0), [pop, setPop] = useState(false);
  if (err) return <p className="note err">{err}</p>;
  if (!data) return <p className="sub" style={{ padding: 40 }}>Memuat…</p>;
  const { mother, children } = data, c = children[sel] || children[0];
  const pw = <details open={user.mustChange} className="mt"><summary style={{ cursor: "pointer", fontWeight: 600 }}>Ganti password</summary>
    {user.mustChange && <p className="note">Anda masih memakai password awal dari kader. Silakan ganti dengan password baru.</p>}
    <Password onDone={() => setUser({ ...user, mustChange: false })} /></details>;
  const head = <div className="head"><h2>Dashboard Ibu</h2><p className="sub">Selamat datang kembali, Bu {mother.name.split(" ")[0]}.</p></div>;
  if (!c) return <>{head}<p>Belum ada data anak yang terdaftar. Hubungi kader.</p>{pw}</>;
  const recs = c.records.filter((r) => r.hadir && r.kg), last = recs.at(-1), prev = recs.at(-2);
  const st = last && status(c.sex, ageMonths(c.dob, last.date), last.kg);
  const nx = upcoming(sch || [])[0], d = nx ? dayDiff(nx.date) : null;
  const done = new Set(c.records.flatMap((r) => r.imun)), pending = IMUN.filter((i) => !done.has(i));
  const six = recs.slice(-6), mx = Math.max(...six.map((r) => r.kg), 1);
  return (<>
    {head}
    {user.mustChange && <div className="note" style={{ marginBottom: 16 }}>🔐 Password Anda masih password awal. <a href="#/dashboard" onClick={() => document.querySelector("details")?.scrollIntoView({ behavior: "smooth" })}>Ganti sekarang</a> (di bagian bawah halaman).</div>}
    {nx && d <= 1 && <div className="note" style={{ marginBottom: 16 }}>🔔 Pengingat: {pos.name} {d === 0 ? "HARI INI" : "BESOK"}, {nx.time} WIB di {nx.place}.{nx.note ? ` Info: ${nx.note}` : ""}</div>}
    {children.length > 1 && <div className="tabs" style={{ marginTop: 0 }}>{children.map((k, i) => <button key={k.id} className={"tab" + (k === c ? " on" : "")} onClick={() => { setSel(i); setPop(false); }}>{k.name}</button>)}</div>}
    <div className="dash">
      <aside className="card prof">
        <div className="img">IMG</div><h3 style={{ color: "var(--g-d)" }}>{mother.name}</h3><p>{pos.name} · {pos.location}</p>
        <div style={{ marginTop: 14, textAlign: "left" }}>
          {mother.age && <div className="row"><span>Usia</span><b>{mother.age} tahun</b></div>}
          <div className="row"><span>No. HP</span><b>{mother.phone}</b></div>
          <div className="row"><span>Anak</span><b>{children.length} ({children.map((k) => k.name.split(" ")[0]).join(", ")})</b></div>
        </div>
      </aside>
      <div>
        <div className="stats">
          <div className="stat"><small>Umur Anak</small><b>{fmtAge(ageMonths(c.dob))}</b></div>
          <div className="stat"><small>Berat Terakhir</small><b>{last ? `${last.kg} kg` : "-"}</b></div>
          <div className="stat"><small>Tinggi Terakhir</small><b>{last?.cm ? `${last.cm} cm` : "-"}</b></div>
          <div className="stat"><small>Posyandu Berikut</small><b>{nx ? short(nx.date).slice(0, -5) : "-"}</b></div>
        </div>
        <div className="two">
          <div className="card"><h3 style={{ marginTop: 0 }}>Pertumbuhan {c.name.split(" ")[0]} ({fmtAge(ageMonths(c.dob))})</h3><p>Berat badan per bulan (kg)</p>
            {six.length ? <div className="bars" style={{ marginBottom: 28 }}>{six.map((r) => <div className="bar" key={r.id} style={{ height: `${(r.kg / mx) * 90}%` }} title={`${r.kg} kg`}><i>{r.kg}</i><span>{mon(r.date)}</span></div>)}</div> : <p>Belum ada riwayat penimbangan.</p>}
            {st && <><button className={"tag " + st.tone} onClick={() => setPop(!pop)}>Status: {st.label} ⓘ</button>{last.cm && <span className="badge" style={{ marginLeft: 6 }}>TB {last.cm} cm</span>}
              {pop && <p className="note ok" style={{ marginTop: 10 }}>{st.say}</p>}
              {drastic(prev, last.kg) && <p className="note">⚠ Hasil berubah drastis: periksa ulang ukuran atau konsultasikan ke kader/Puskesmas.</p>}
              {prev && <p style={{ marginTop: 10 }}>Berat badan {last.kg >= prev.kg ? "naik" : "turun"} dari {prev.kg} kg menjadi {last.kg} kg sejak penimbangan sebelumnya.</p>}</>}
          </div>
          <div className="card"><h3 style={{ marginTop: 0 }}>Imunisasi {c.name.split(" ")[0]}</h3>
            {IMUN.map((i) => <div key={i} className={"chk" + (done.has(i) ? " done" : "")}><input type="checkbox" checked={done.has(i)} disabled readOnly /><label>{i}</label></div>)}
            {pending.length > 0 && <div className="note">Belum tercatat: {pending.join(", ")}. Tanyakan ke kader pada kunjungan berikutnya.</div>}
          </div>
        </div>
        <div className="card mt"><h3 style={{ marginTop: 0 }}>Riwayat Pemeriksaan</h3>
          {[...c.records].reverse().map((r) => <div className="row" key={r.id}><span>{short(r.date)}</span><span>{r.hadir ? `BB ${r.kg} kg${r.cm ? ` · TB ${r.cm} cm` : ""}${r.imun.length ? ` · ${r.imun.join(", ")}` : ""}${r.vitA ? " · Vit A" : ""}` : "Tidak hadir"}</span></div>)}
        </div>
        {pw}
      </div>
    </div></>);
}
