import { useState, useEffect } from "react";
import { api } from "./api.js";
import Password from "./Password.jsx";
import { ageMonths, fmtAge, status, anomaly, today } from "./anthro.js";
import { useLoad, upcoming, short, long, wa, IMUN, SV } from "./util.js";

const DKEY = "postumbuh-draft";
const draft = { get: () => { try { return JSON.parse(localStorage.getItem(DKEY)); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem(DKEY, JSON.stringify(v)) : localStorage.removeItem(DKEY); } catch {} } };
const blank = { date: today(), hadir: true, kg: "", cm: "", imun: [], vitA: false };
const tog = (arr, v, on) => (on ? [...arr, v] : arr.filter((x) => x !== v));

function Catat() {
  const d0 = draft.get();
  const [q, setQ] = useState(""), [found, setFound] = useState([]), [c, setC] = useState(d0?.child || null), [f, setF] = useState(d0?.f || blank);
  const [nw, setNw] = useState(false), [kid, setKid] = useState({ name: "", dob: "", sex: "P", mother: "", phone: "" });
  const [warn, setWarn] = useState([]), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false), [acct, setAcct] = useState(null);
  useEffect(() => { c ? draft.set({ child: c, f }) : draft.set(null); }, [c, f]);
  useEffect(() => {
    if (!q.trim()) return setFound([]);
    const t = setTimeout(() => api.get("/children?q=" + encodeURIComponent(q.trim())).then(setFound).catch((e) => setMsg({ err: e.message })), 200);
    return () => clearTimeout(t);
  }, [q]);
  const set = (k, v) => { setF({ ...f, [k]: v }); setWarn([]); setMsg(null); };
  const m = c ? ageMonths(c.dob, f.date) : 0, kg = parseFloat(f.kg), st = c && kg > 0 ? status(c.sex, m, kg) : null;
  const addKid = async () => {
    try { const n = await api.post("/children", kid); setC(n); setNw(false); setQ(""); setF(blank); setMsg(null); if (n.tempPassword) setAcct(`Akun ibu dibuat — HP ${n.phone}, password awal: ${n.tempPassword}. Catat dan sampaikan ke ibu (bisa direset di tab Akun Ibu).`); } catch (e) { setMsg({ err: e.message }); }
  };
  const save = async (force) => {
    if (f.hadir && !(kg > 0)) return setMsg({ err: "Isi berat badan." });
    setBusy(true);
    try {
      if (f.hadir && !force) {
        const prev = (await api.get(`/children/${c.id}/records`)).filter((r) => r.hadir && r.kg && r.date < f.date).pop();
        const w = anomaly(c, prev, m, kg, parseFloat(f.cm));
        if (w.length) { setWarn(w); return; }
      }
      await api.post("/records", { childId: c.id, date: f.date, kg: f.kg, cm: f.cm, hadir: f.hadir, imun: f.imun, vitA: f.vitA });
      setMsg({ ok: `Tersimpan: ${c.name} (${short(f.date)}).` }); setC(null); setF(blank); setWarn([]);
    } catch (e) { setMsg({ err: e.message }); } finally { setBusy(false); }
  };
  return (<>
    <h2>Pencatatan Cepat</h2><p className="sub">Cari anak, isi hasil penimbangan, simpan. Umur dihitung otomatis.</p>
    {msg && <p className={"note " + (msg.err ? "err" : "ok")}>{msg.err || msg.ok}</p>}
    {acct && <p className="note ok">🔑 {acct} <button className="btn out sm" onClick={() => setAcct(null)}>Tutup</button></p>}
    {!c && !nw && <div className="form">
      <input placeholder="Cari nama anak…" value={q} onChange={(e) => setQ(e.target.value)} />
      {found.map((x) => <button key={x.id} className="pick" onClick={() => { setC(x); setF(blank); setMsg(null); }}><b>{x.name}</b> <span className="small">· {fmtAge(ageMonths(x.dob))} · Ibu {x.mother}</span></button>)}
      {q.trim() && !found.length && <p className="sub">Nama tidak ditemukan.</p>}
      <button className="btn out" onClick={() => { setNw(true); setKid({ ...kid, name: q }); setMsg(null); }}>+ Daftarkan anak baru</button>
    </div>}
    {nw && <div className="card form"><h3 style={{ marginTop: 0 }}>Pendaftaran anak</h3>
      <label>Nama anak<input value={kid.name} onChange={(e) => setKid({ ...kid, name: e.target.value })} /></label>
      <label>Tanggal lahir<input type="date" value={kid.dob} onChange={(e) => setKid({ ...kid, dob: e.target.value })} /></label>
      <label>Jenis kelamin<select value={kid.sex} onChange={(e) => setKid({ ...kid, sex: e.target.value })}><option value="P">Perempuan</option><option value="L">Laki-laki</option></select></label>
      <label>Nama ibu<input value={kid.mother} onChange={(e) => setKid({ ...kid, mother: e.target.value })} /></label>
      <label>No. HP ibu (jadi akun login ibu; kosongkan bila tidak punya)<input inputMode="tel" value={kid.phone} onChange={(e) => setKid({ ...kid, phone: e.target.value })} /></label>
      <div className="btns"><button className="btn" onClick={addKid}>Simpan dan lanjut</button><button className="btn out" onClick={() => setNw(false)}>Batal</button></div></div>}
    {c && <div className="card form"><h3 style={{ marginTop: 0 }}>{c.name} <span className="small">· {fmtAge(m)} · Ibu {c.mother}</span></h3>
      <label>Tanggal<input type="date" value={f.date} onChange={(e) => set("date", e.target.value)} /></label>
      <div className="chk"><input type="checkbox" id="h" checked={f.hadir} onChange={(e) => set("hadir", e.target.checked)} /><label htmlFor="h">Hadir</label></div>
      {f.hadir && <>
        <label style={{ marginTop: 10 }}>Berat badan (kg)<input inputMode="decimal" value={f.kg} onChange={(e) => set("kg", e.target.value.replace(",", "."))} /></label>
        <label>Tinggi/panjang (cm)<input inputMode="decimal" value={f.cm} onChange={(e) => set("cm", e.target.value.replace(",", "."))} /></label>
        {st && <p><span className={"tag " + st.tone}>{st.label}</span></p>}
        <label>Imunisasi diberikan</label>
        <div className="chips">{IMUN.map((i) => <div className="chk" key={i}><input type="checkbox" id={i} checked={f.imun.includes(i)} onChange={(e) => set("imun", tog(f.imun, i, e.target.checked))} /><label htmlFor={i}>{i}</label></div>)}</div>
        <div className="chk"><input type="checkbox" id="va" checked={f.vitA} onChange={(e) => set("vitA", e.target.checked)} /><label htmlFor="va">Vitamin A</label></div></>}
      {warn.map((w) => <p key={w} className="note">⚠ {w}</p>)}
      <div className="btns">
        {warn.length ? <><button className="btn" onClick={() => setWarn([])}>Perbaiki pengukuran</button><button className="btn out" onClick={() => save(true)}>Tetap simpan</button></> : <button className="btn" disabled={busy} onClick={() => save(false)}>Simpan</button>}
        <button className="btn out" onClick={() => { setMsg({ ok: "Draf tersimpan di perangkat ini." }); setC(null); }}>Simpan draf dan keluar</button>
        <button className="btn out" onClick={() => { setC(null); setF(blank); draft.set(null); }}>Batal</button>
      </div></div>}
  </>);
}

function Rekap() {
  const [mo, setMo] = useState(today().slice(0, 7));
  const [rows, , err] = useLoad(() => api.get("/rekap?month=" + mo), [mo]);
  const lab = (r) => (r.hadir && r.kg ? status(r.child.sex, ageMonths(r.child.dob, r.date), r.kg).label : "Tidak hadir");
  const csv = () => {
    const h = ["Nama", "JK", "Umur (bln)", "Tanggal", "BB (kg)", "TB (cm)", "Status BB/U", "Imunisasi", "Vitamin A", "Ibu"];
    const b = rows.map((r) => [r.child.name, r.child.sex, ageMonths(r.child.dob, r.date), r.date, r.kg ?? "", r.cm ?? "", lab(r), r.imun.join(" + "), r.vitA ? "Ya" : "Tidak", r.child.mother]);
    const t = [h, ...b].map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + t], { type: "text/csv" })); a.download = `rekap-posyandu-${mo}.csv`; a.click();
  };
  return (<>
    <h2>Rekap Bulanan</h2><p className="sub">Disusun otomatis dari data yang sudah dicatat (pengukuran terakhir tiap anak pada bulan itu).</p>
    <div className="btns noprint form"><input type="month" value={mo} onChange={(e) => e.target.value && setMo(e.target.value)} style={{ width: "auto", margin: 0 }} />
      <button className="btn" onClick={csv} disabled={!rows?.length}>Unduh Excel (CSV)</button><button className="btn out" onClick={() => window.print()} disabled={!rows?.length}>Cetak / PDF</button></div>
    {err && <p className="note err">{err}</p>}
    {rows?.length ? <div className="scroll mt"><table><thead><tr><th>Nama</th><th>Umur</th><th>Tanggal</th><th>BB</th><th>TB</th><th>Status</th><th>Imunisasi</th><th>Vit A</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}><td>{r.child.name}</td><td>{fmtAge(ageMonths(r.child.dob, r.date))}</td><td>{short(r.date)}</td><td>{r.kg ?? "-"}</td><td>{r.cm ?? "-"}</td><td>{lab(r)}</td><td>{r.imun.join(", ") || "-"}</td><td>{r.vitA ? "✓" : "-"}</td></tr>)}</tbody></table></div> : rows && <p className="sub mt">Belum ada data di bulan ini.</p>}
    <p className="small mt">Status BB/U memakai tabel perkiraan prototipe; format rekap belum disesuaikan dengan standar Puskesmas.</p>
  </>);
}

function Kelola({ pos }) {
  const [list, load, err] = useLoad(() => api.get("/schedules"), []);
  const [kids] = useLoad(() => api.get("/children?q="), []);
  const [f, setF] = useState({ date: "", start: "08:00", end: "11:00", place: null, services: ["Balita"] }), [e, setE] = useState("");
  const add = async () => { try { await api.post("/schedules", { ...f, place: f.place ?? pos.location }); setE(""); setF({ ...f, date: "", place: null }); load(); } catch (x) { setE(x.message); } };
  const note = (id, v) => api.patch("/schedules/" + id, { note: v }).then(load).catch((x) => setE(x.message));
  const msg = (x) => `Pengingat ${pos.name}: ${long(x.date)}, ${x.time} WIB di ${x.place}. Layanan: ${x.services.join(", ")}.${x.note ? " Info: " + x.note : ""}`;
  const phones = [...new Map((kids || []).filter((k) => k.phone).map((k) => [k.phone, k])).values()];
  return (<>
    <h2>Kelola Jadwal dan Pengingat</h2><p className="sub">Buat jadwal sekali; ibu melihatnya di beranda dan dashboard, pengingat H-1 dan pagi hari-H tampil otomatis di dashboard.</p>
    <div className="card form"><h3 style={{ marginTop: 0 }}>Buat jadwal</h3>
      <label>Tanggal<input type="date" value={f.date} onChange={(x) => setF({ ...f, date: x.target.value })} /></label>
      <label>Jam mulai<input type="time" value={f.start} onChange={(x) => setF({ ...f, start: x.target.value })} /></label>
      <label>Jam selesai<input type="time" value={f.end} onChange={(x) => setF({ ...f, end: x.target.value })} /></label>
      <label>Tempat<input value={f.place ?? pos.location} onChange={(x) => setF({ ...f, place: x.target.value })} /></label>
      <div className="chips">{SV.map((v) => <div className="chk" key={v}><input type="checkbox" id={"s" + v} checked={f.services.includes(v)} onChange={(x) => setF({ ...f, services: tog(f.services, v, x.target.checked) })} /><label htmlFor={"s" + v}>{v}</label></div>)}</div>
      {(e || err) && <p className="note err">{e || err}</p>}<button className="btn" onClick={add}>Simpan jadwal</button></div>
    {upcoming(list || []).map((x) => <div className="card mt form" key={x.id}>
      <h3 style={{ marginTop: 0 }}>{pos.name} <span className="small">· {x.services.join(", ")}</span></h3><p>{long(x.date)}, {x.time} WIB · {x.place}</p>
      <label style={{ marginTop: 10 }}>Pengumuman perubahan (opsional, tersimpan saat selesai mengetik)<input defaultValue={x.note} onBlur={(ev) => ev.target.value !== x.note && note(x.id, ev.target.value)} /></label>
      <details><summary style={{ cursor: "pointer" }}>Kirim lewat WhatsApp ({phones.length} ibu)</summary>{phones.map((k) => <a key={k.phone} className="pick" target="_blank" rel="noreferrer" href={wa(k.phone, msg(x))}>Ibu {k.mother}</a>)}</details>
      <div className="btns"><button className="btn out sm" onClick={() => api.del("/schedules/" + x.id).then(load)}>Hapus</button></div></div>)}
    {list && !upcoming(list).length && <p className="sub mt">Belum ada jadwal mendatang.</p>}
  </>);
}

function Akun({ user, setUser }) {
  const [rows, load, err] = useLoad(() => api.get("/accounts"), []);
  const [msg, setMsg] = useState(null), [ph, setPh] = useState({});
  const run = async (fn, text) => { try { const d = await fn(); setMsg({ ok: text(d) }); load(); } catch (e) { setMsg({ err: e.message }); } };
  const reset = (r) => run(() => api.post(`/accounts/${r.userId}/reset-password`, {}), (d) => `Password baru ${r.name}: ${d.tempPassword}. Sampaikan ke ibu; ibu diminta menggantinya setelah masuk.`);
  const mk = (r) => run(() => api.post(`/mothers/${r.motherId}/account`, { phone: ph[r.motherId] || "" }), (d) => `Akun ${r.name} dibuat. HP ${d.phone}, password awal: ${d.tempPassword}. Sampaikan ke ibu.`);
  return (<>
    <h2>Akun Ibu</h2><p className="sub">Ibu masuk dengan nomor HP dan password. Reset password bila ibu lupa; password baru ditampilkan sekali di sini.</p>
    {(err || msg) && <p className={"note " + ((err || msg.err) ? "err" : "ok")}>{err || msg.err || msg.ok}</p>}
    <div className="scroll"><table><thead><tr><th>Ibu</th><th>Anak</th><th>No. HP (login)</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{(rows || []).map((r) => <tr key={r.motherId}><td>{r.name}</td><td>{r.children || "-"}</td>
        <td>{r.phone || <input className="form" style={{ padding: 6, width: 150 }} placeholder="08xxxxxxxxxx" value={ph[r.motherId] || ""} onChange={(e) => setPh({ ...ph, [r.motherId]: e.target.value })} />}</td>
        <td>{!r.userId ? "Belum punya akun" : r.mustChange ? "Password awal" : "Aktif"}</td>
        <td>{r.userId ? <button className="btn out sm" onClick={() => reset(r)}>Reset password</button> : <button className="btn sm" onClick={() => mk(r)}>Buat akun</button>}</td></tr>)}</tbody></table></div>
    <div className="mt"><h3>Akun saya (kader): {user.name}</h3><Password /></div>
    <div className="card mt" style={{ maxWidth: 420 }}><h3 style={{ marginTop: 0 }}>Data demo</h3><p className="small">Semua perubahan tersimpan di browser ini. Kembalikan ke data dummy awal bila perlu.</p>
      <button className="btn out sm" onClick={() => confirm("Kembalikan semua data ke data dummy awal?") && run(() => api.post("/reset", {}), () => "Data demo dikembalikan ke awal.")}>Reset data demo</button></div>
  </>);
}

export default function Kader({ route, pos, user, setUser }) {
  const sub = route.split("/")[2] || "catat";
  const T = [["catat", "Pencatatan"], ["rekap", "Rekap Bulanan"], ["jadwal", "Kelola Jadwal"], ["akun", "Akun Ibu"]];
  return (<>
    <div className="head" style={{ paddingBottom: 0 }}><div className="tabs">{T.map(([k, l]) => <a key={k} href={"#/kader/" + k} className={"tab" + (sub === k ? " on" : "")} style={{ textDecoration: "none" }}>{l}</a>)}</div></div>
    <div style={{ paddingBottom: 20 }}>{sub === "rekap" ? <Rekap /> : sub === "jadwal" ? <Kelola pos={pos} /> : sub === "akun" ? <Akun user={user} setUser={setUser} /> : <Catat />}</div>
  </>);
}
