import { useState } from "react";
import { api } from "./api.js";
import { today } from "./anthro.js";
import { useLoad, upcoming, short, long } from "./util.js";
export default function Jadwal({ pos }) {
  const [list, , err] = useLoad(() => api.get("/schedules"), []);
  const [f, setF] = useState("Semua");
  const nx = upcoming(list || [])[0];
  const rows = (list || []).filter((r) => f === "Semua" || r.services.includes(f));
  return (<>
    <div className="head"><h2>Jadwal Posyandu</h2><p className="sub">Kegiatan {pos.name} yang akan dan telah berlangsung.</p></div>
    {err && <p className="note err">{err}</p>}
    {nx && <div className="next"><div className="big"><small>Jadwal terdekat</small><h3>{pos.name}</h3><p>{long(nx.date)} · {nx.time} WIB<br />{nx.place}</p>{nx.note && <p style={{ marginTop: 8 }}>📢 {nx.note}</p>}</div><div className="img">IMG · peta lokasi</div></div>}
    <div className="tabs">{["Semua", "Balita", "Ibu Hamil", "Imunisasi"].map((t) => <button key={t} className={"tab" + (f === t ? " on" : "")} onClick={() => setF(t)}>{t}</button>)}</div>
    <div className="scroll"><table><thead><tr><th>Tanggal</th><th>Lokasi</th><th>Waktu</th><th>Kegiatan</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id} className={r.date < today() ? "past" : ""}>
        <td>{short(r.date)}</td><td>{r.place}</td><td>{r.time}</td>
        <td>{r.services.map((s) => <span key={s} className={"badge" + (s === "Imunisasi" ? " b2" : "")} style={{ marginRight: 4 }}>{s}</span>)}</td></tr>)}</tbody></table></div>
    {list && !rows.length && <p className="sub" style={{ marginTop: 12 }}>Belum ada jadwal.</p>}
  </>);
}
