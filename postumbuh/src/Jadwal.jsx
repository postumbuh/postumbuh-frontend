import { useState } from "react";
import { api, toSch } from "./api.js";
import { today } from "./anthro.js";
import { useLoad, upcoming, short, long } from "./util.js";
function List({ pos }) {
  const [list, , err] = useLoad(() => api.get("/jadwal").then((d) => d.data.map(toSch)), []);
  const [f, setF] = useState("Mendatang");
  const nx = upcoming(list || [])[0];
  const rows = (list || []).filter((r) => f === "Semua" || r.date >= today());
  return (<>
    {err && <p className="note err">{err}</p>}
    {nx && <div className="next"><div className="big"><small>Jadwal terdekat</small><h3>{nx.title}</h3><p>{long(nx.date)} · {nx.time} WIB<br />{nx.place || pos.location}</p>{nx.note && <p style={{ marginTop: 8 }}>Info: {nx.note}</p>}</div><img className="illus" src="/img/ilustrasi-vitamin.jpg" alt="" style={{ height: "100%" }} /></div>}
    <div className="tabs">{["Mendatang", "Semua"].map((t) => <button key={t} className={"tab" + (f === t ? " on" : "")} onClick={() => setF(t)}>{t}</button>)}</div>
    <div className="scroll"><table className="resp"><thead><tr><th>Tanggal</th><th>Kegiatan</th><th>Lokasi</th><th>Waktu</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id} className={r.date < today() ? "past" : ""}>
        <td data-label="Tanggal">{short(r.date)}</td><td data-label="Kegiatan"><span className="badge">{r.title}</span></td><td data-label="Lokasi">{r.place || "-"}</td><td data-label="Waktu">{r.time}</td></tr>)}</tbody></table></div>
    {list && !rows.length && <p className="sub" style={{ marginTop: 12 }}>Belum ada jadwal.</p>}
  </>);
}
export default function Jadwal({ pos, user }) {
  return (<>
    <div className="head"><h2>Jadwal Posyandu</h2><p className="sub">Kegiatan {pos.name} yang akan dan telah berlangsung.</p></div>
    {user ? <List pos={pos} />
      : <div className="card" style={{ maxWidth: 480 }}><p style={{ marginTop: 0 }}>Silakan masuk untuk melihat jadwal posyandu.</p><a className="btn" href="#/login">Masuk</a></div>}
  </>);
}
