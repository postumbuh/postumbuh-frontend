import { useState, useEffect } from "react";
import { api, toSch, toKid, toRec, GIZI, num } from "./api.js";
import { ageMonths, fmtAge, status, anomaly, today } from "./anthro.js";
import { useLoad, upcoming, short, long, wa } from "./util.js";

const DKEY = "postumbuh-draft";
const draft = { get: () => { try { return JSON.parse(localStorage.getItem(DKEY)); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem(DKEY, JSON.stringify(v)) : localStorage.removeItem(DKEY); } catch {} } };
const blank = { kg: "", cm: "", lk: "", note: "", imun: [], lay: [] };
const tog = (arr, v, on) => (on ? [...arr, v] : arr.filter((x) => x !== v));
const loadJadwal = () => api.get("/jadwal").then((d) => d.data.map(toSch).sort((a, b) => a.date.localeCompare(b.date)));
// Jadwal bawaan: hari ini, atau jadwal terakhir yang sudah lewat, atau yang paling dekat berikutnya
const pickDefault = (list) => list.find((j) => j.date === today()) || [...list].reverse().find((j) => j.date < today()) || list[0] || null;
const Gizi = ({ s }) => (GIZI[s] ? <span className={"tag " + GIZI[s].tone}>{GIZI[s].label}</span> : null);

function JadwalSelect({ list, value, onChange, label = "Jadwal / kegiatan posyandu" }) {
  return <label>{label}<select value={value || ""} onChange={(e) => onChange(Number(e.target.value))}>
    {!list.length && <option value="">Belum ada jadwal — buat dulu di tab Buat Jadwal</option>}
    {list.map((j) => <option key={j.id} value={j.id}>{short(j.date)} · {j.title}{j.date === today() ? " (hari ini)" : ""}</option>)}
  </select></label>;
}

function DaftarAnak({ initialName, onDone, onCancel }) {
  const [q, setQ] = useState(""), [moms, setMoms] = useState([]), [mom, setMom] = useState(null), [newMom, setNewMom] = useState(false);
  const [m, setM] = useState({ nik: "", nama: "", tanggal_lahir: "", no_hp: "", alamat: "" });
  const [kid, setKid] = useState({ nama: initialName || "", tanggal_lahir: "", jenis_kelamin: "P", berat_lahir: "" });
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!q.trim()) return setMoms([]);
    const t = setTimeout(() => api.get("/ibu?limit=20&q=" + encodeURIComponent(q.trim())).then((d) => setMoms(d.data)).catch((e) => setErr(e.message)), 200);
    return () => clearTimeout(t);
  }, [q]);
  const save = async () => {
    setErr(""); setBusy(true);
    try {
      let idIbu = mom?.id_ibu, namaIbu = mom?.nama;
      if (!idIbu) {
        if (!newMom) throw new Error("Pilih data ibu atau tambahkan ibu baru.");
        if (!/^\d{16}$/.test(m.nik)) throw new Error("NIK ibu harus 16 digit angka.");
        const r = await api.post("/ibu", { ...m, no_hp: m.no_hp || null, alamat: m.alamat || null });
        idIbu = r.data.id_ibu; namaIbu = r.data.nama; setMom(r.data); setNewMom(false);
      }
      const r = await api.post("/balita", { ...kid, id_ibu: idIbu, berat_lahir: num(kid.berat_lahir) });
      onDone({ ...toKid(r.data), mother: namaIbu });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (<div className="card form"><h3 style={{ marginTop: 0 }}>Pendaftaran anak</h3>
    <label>Nama anak<input value={kid.nama} onChange={(e) => setKid({ ...kid, nama: e.target.value })} /></label>
    <label>Tanggal lahir<input type="date" value={kid.tanggal_lahir} onChange={(e) => setKid({ ...kid, tanggal_lahir: e.target.value })} /></label>
    <label>Jenis kelamin<select value={kid.jenis_kelamin} onChange={(e) => setKid({ ...kid, jenis_kelamin: e.target.value })}><option value="P">Perempuan</option><option value="L">Laki-laki</option></select></label>
    <label>Berat lahir (kg, opsional)<input inputMode="decimal" value={kid.berat_lahir} onChange={(e) => setKid({ ...kid, berat_lahir: e.target.value.replace(",", ".") })} /></label>
    <h3>Ibu</h3>
    {mom ? <p><b>{mom.nama}</b> <span className="small">· NIK {mom.nik}</span> <button className="btn out sm" onClick={() => setMom(null)}>Ganti</button></p>
      : !newMom ? <>
        <input placeholder="Cari nama atau NIK ibu…" value={q} onChange={(e) => setQ(e.target.value)} />
        {moms.map((x) => <button key={x.id_ibu} className="pick" onClick={() => setMom(x)}><b>{x.nama}</b> <span className="small">· NIK {x.nik}</span></button>)}
        {q.trim() && !moms.length && <p className="sub">Ibu tidak ditemukan.</p>}
        <button className="btn out" onClick={() => setNewMom(true)}>+ Tambah data ibu baru</button></>
      : <>
        <label>NIK ibu (16 digit; dipakai ibu untuk mendaftar akun)<input inputMode="numeric" value={m.nik} onChange={(e) => setM({ ...m, nik: e.target.value.trim() })} /></label>
        <label>Nama ibu<input value={m.nama} onChange={(e) => setM({ ...m, nama: e.target.value })} /></label>
        <label>Tanggal lahir ibu<input type="date" value={m.tanggal_lahir} onChange={(e) => setM({ ...m, tanggal_lahir: e.target.value })} /></label>
        <label>No. HP (opsional)<input inputMode="tel" value={m.no_hp} onChange={(e) => setM({ ...m, no_hp: e.target.value })} /></label>
        <label>Alamat (opsional)<input value={m.alamat} onChange={(e) => setM({ ...m, alamat: e.target.value })} /></label>
        <button className="btn out sm" onClick={() => setNewMom(false)}>Cari ibu yang sudah ada</button></>}
    {err && <p className="note err">{err}</p>}
    <div className="btns"><button className="btn" disabled={busy} onClick={save}>Simpan dan lanjut</button><button className="btn out" onClick={onCancel}>Batal</button></div>
  </div>);
}

function Catat({ pos }) {
  const d0 = draft.get();
  const [jl] = useLoad(loadJadwal, []);
  const [vaks] = useLoad(() => api.get("/imunisasi").then((d) => d.data), []);
  const [lays] = useLoad(() => api.get("/layanan").then((d) => d.data), []);
  // shortcut: umur di tabel hanya untuk 100 balita pertama (batas paging backend); lebih dari itu umur tampil "-"
  const [kids, reloadKids] = useLoad(() => api.get("/balita?limit=100").then((d) => Object.fromEntries(d.data.map((a) => [a.id_anak, toKid(a)]))), []);
  const [jid, setJid] = useState(d0?.jid || null);
  const [kh, reloadKh, khErr] = useLoad(() => (jid ? api.get(`/jadwal/${jid}/kehadiran`).then((d) => d.data) : Promise.resolve(null)), [jid]);
  const [q, setQ] = useState(""), [c, setC] = useState(d0?.child || null), [f, setF] = useState(d0?.f || blank);
  const [nw, setNw] = useState(false);
  const [warn, setWarn] = useState([]), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { if (jl && !jl.some((j) => j.id === jid)) setJid(pickDefault(jl)?.id ?? null); }, [jl]);
  useEffect(() => { c ? draft.set({ child: c, f, jid }) : draft.set(null); }, [c, f, jid]);
  const pick = async (row) => {
    try { setC(kids?.[row.id_anak] || toKid((await api.get(`/balita/${row.id_anak}`)).data)); setF(blank); setMsg(null); }
    catch (e) { setMsg({ err: e.message }); }
  };
  const ql = q.trim().toLowerCase();
  const rows = (kh || []).filter((r) => !ql || r.nama.toLowerCase().includes(ql) || r.nama_ibu.toLowerCase().includes(ql));
  const j = (jl || []).find((x) => x.id === jid);
  const date = j?.date || today();
  const set = (k, v) => { setF({ ...f, [k]: v }); setWarn([]); setMsg(null); };
  const m = c ? ageMonths(c.dob, date) : 0, kg = parseFloat(f.kg), st = c && kg > 0 ? status(c.sex, m, kg) : null;
  const save = async (force) => {
    if (!j) return setMsg({ err: "Pilih jadwal posyandu dulu." });
    if (!(kg > 0)) return setMsg({ err: "Isi berat badan." });
    if (!(parseFloat(f.cm) > 0)) return setMsg({ err: "Isi tinggi/panjang badan." });
    setBusy(true);
    try {
      const riw = (await api.get(`/balita/${c.id}/riwayat`)).data;
      if (!force) {
        const prev = riw.penimbangan.map(toRec).filter((r) => r.kg && r.date < date).sort((a, b) => a.date.localeCompare(b.date)).pop();
        const w = anomaly(c, prev, m, kg, parseFloat(f.cm));
        if (w.length) { setWarn(w); return; }
      }
      const body = { berat_badan: kg, tinggi_badan: parseFloat(f.cm), lingkar_kepala: num(f.lk), catatan: f.note || null };
      let r, updated = false;
      try { r = await api.post("/pemeriksaan-anak", { ...body, id_anak: c.id, id_jadwal: j.id }); }
      catch (e) {
        if (e.status !== 409) throw e;
        // Sudah ada pemeriksaan anak ini di jadwal yang sama -> input ulang = koreksi
        const old = (await api.get(`/pemeriksaan-anak?id_jadwal=${j.id}&id_anak=${c.id}`)).data[0];
        if (!old) throw e;
        r = await api.put(`/pemeriksaan-anak/${old.id_periksa}`, body); updated = true;
      }
      const fail = [];
      for (const id of f.imun) {
        const dosis = riw.imunisasi.filter((x) => x.nama_imunisasi === vaks.find((v) => v.id_imunisasi === id)?.nama_imunisasi).length + 1;
        try { await api.post("/imunisasi/riwayat", { id_anak: c.id, id_imunisasi: id, id_jadwal: j.id, tanggal_diberikan: date, dosis_ke: dosis }); }
        catch (e) { fail.push(`${vaks.find((v) => v.id_imunisasi === id)?.nama_imunisasi}: ${e.message}`); }
      }
      for (const kode of f.lay || []) {
        try { await api.post("/layanan/riwayat", { id_anak: c.id, kode, id_jadwal: j.id, tanggal: date }); }
        catch (e) { fail.push(`${lays.find((l) => l.kode === kode)?.nama_layanan}: ${e.message}`); }
      }
      const g = GIZI[r.data.status_gizi];
      setMsg({ ok: `${updated ? "Data pada jadwal itu diperbarui" : "Tersimpan"}: ${c.name} (${short(date)})${g ? ` · ${g.label}` : ""}.`, err2: fail.length ? "Gagal dicatat — " + fail.join("; ") : "" });
      setC(null); setF(blank); setWarn([]); reloadKh();
    } catch (e) { setMsg({ err: e.message }); } finally { setBusy(false); }
  };
  return (<>
    <h2>Kehadiran</h2><p className="sub">Pilih jadwal, lalu isi hasil ukur anak yang hadir. Umur dan status gizi dihitung otomatis.</p>
    {msg && <p className={"note " + (msg.err ? "err" : "ok")}>{msg.err || msg.ok}</p>}
    {msg?.err2 && <p className="note err">{msg.err2}</p>}
    <div className="card pos form">
      <img className="illus" src="/img/ilustrasi-timbang.jpg" alt="" />
      <div><h3>{pos.name}</h3><p>{j?.place || pos.location}</p>
        <JadwalSelect list={jl || []} value={jid} onChange={setJid} label="Jadwal terkini" />
        {j && <p className="small">Hari: {long(j.date).split(",")[0]} · Tanggal: {short(j.date)} · {j.time} WIB{j.note ? ` · Pelayanan: ${j.note}` : ""}</p>}</div>
    </div>
    {!c && !nw && <>
      <div className="btns form"><input placeholder="Cari nama anak…" value={q} onChange={(e) => setQ(e.target.value)} style={{ margin: 0 }} />
        <button className="btn out" onClick={() => { setNw(true); setMsg(null); }}>+ Tambah data anak</button></div>
      {khErr && <p className="note err">{khErr}</p>}
      {rows.length ? <div className="scroll mt"><table className="resp"><thead><tr><th>Nama Anak</th><th>Umur</th><th>Nama Ibu</th><th>Kehadiran</th><th>Hasil Ukur</th></tr></thead>
        <tbody>{rows.map((r) => { const k = kids?.[r.id_anak]; return <tr key={r.id_anak}><td data-label="Nama anak">{r.nama}</td><td data-label="Umur">{k ? fmtAge(ageMonths(k.dob, j?.date)) : "-"}</td><td data-label="Nama ibu">{r.nama_ibu}</td>
          <td data-label="Kehadiran">{r.hadir ? <span className="tag green">Hadir</span> : <span className="small">Belum</span>}</td>
          <td data-label="Hasil ukur"><button className="btn out sm" onClick={() => pick(r)}>{r.hadir ? "Ubah data ukur" : "+ Tambah data ukur"}</button></td></tr>; })}</tbody></table></div>
        : kh && <p className="sub mt">{ql ? "Nama tidak ditemukan." : "Belum ada balita sasaran pada jadwal ini."}</p>}
      <p className="small mt">Anak tercatat hadir setelah hasil ukurnya disimpan. Tidak perlu diisi apabila tidak hadir.</p>
    </>}
    {nw && <DaftarAnak initialName={q} onCancel={() => setNw(false)} onDone={(k) => { setC(k); setNw(false); setQ(""); setF(blank); reloadKh(); reloadKids(); setMsg({ ok: `Anak ${k.name} terdaftar. Lanjutkan pencatatan.` }); }} />}
    {c && <div className="card form"><h3 style={{ marginTop: 0 }}>{c.name} <span className="small">· {fmtAge(m)} · Ibu {c.mother}</span></h3>
      <p className="small">Jadwal: {j ? `${short(j.date)} · ${j.title}` : "-"}</p>
      <label style={{ marginTop: 10 }}>Berat badan (kg)<input inputMode="decimal" value={f.kg} onChange={(e) => set("kg", e.target.value.replace(",", "."))} /></label>
      <label>Tinggi/panjang (cm)<input inputMode="decimal" value={f.cm} onChange={(e) => set("cm", e.target.value.replace(",", "."))} /></label>
      <label>Lingkar kepala (cm, opsional)<input inputMode="decimal" value={f.lk} onChange={(e) => set("lk", e.target.value.replace(",", "."))} /></label>
      {st && <p><span className={"tag " + st.tone}>Perkiraan: {st.label}</span></p>}
      <label>Imunisasi diberikan</label>
      <div className="chips">{(vaks || []).map((v) => <div className="chk" key={v.id_imunisasi}><input type="checkbox" id={"v" + v.id_imunisasi} checked={f.imun.includes(v.id_imunisasi)} onChange={(e) => set("imun", tog(f.imun, v.id_imunisasi, e.target.checked))} /><label htmlFor={"v" + v.id_imunisasi}>{v.nama_imunisasi}</label></div>)}</div>
      <label>Layanan / kasus</label>
      <div className="chips">{(lays || []).map((l) => <div className="chk" key={l.kode}><input type="checkbox" id={"l" + l.kode} checked={(f.lay || []).includes(l.kode)} onChange={(e) => set("lay", tog(f.lay || [], l.kode, e.target.checked))} /><label htmlFor={"l" + l.kode}>{l.nama_layanan}</label></div>)}</div>
      <label>Catatan (opsional)<input value={f.note} onChange={(e) => set("note", e.target.value)} /></label>
      {warn.map((w) => <p key={w} className="note"><b>Periksa lagi:</b> {w}</p>)}
      <div className="btns">
        {warn.length ? <><button className="btn" onClick={() => setWarn([])}>Perbaiki pengukuran</button><button className="btn out" onClick={() => save(true)}>Tetap simpan</button></> : <button className="btn" disabled={busy} onClick={() => save(false)}>Simpan</button>}
        <button className="btn out" onClick={() => { setMsg({ ok: "Draf tersimpan di perangkat ini." }); setC(null); }}>Simpan draf dan keluar</button>
        <button className="btn out" onClick={() => { setC(null); setF(blank); draft.set(null); }}>Batal</button>
      </div></div>}
  </>);
}

function Rekap() {
  const [jl] = useLoad(loadJadwal, []);
  const [jid, setJid] = useState(null);
  useEffect(() => { if (jl && jid == null) setJid(pickDefault(jl)?.id ?? null); }, [jl]);
  const [sent, setSent] = useState(null);
  const remind = () => api.post(`/notifikasi/pengingat/${jid}`).then((d) => setSent({ ok: `Pengingat dikirim ke ${d.jumlah_penerima} ibu.` })).catch((e) => setSent({ err: e.message }));
  const [data, , err] = useLoad(() => (jid ? Promise.all([api.get(`/rekap/jadwal/${jid}`), api.get(`/jadwal/${jid}/kehadiran`)]).then(([a, b]) => ({ sum: a.data, rows: b.data })) : Promise.resolve(null)), [jid]);
  const j = (jl || []).find((x) => x.id === jid);
  const rows = data?.rows || [];
  const csv = () => {
    const h = ["Nama", "Ibu", "Hadir", "BB (kg)", "TB (cm)", "Status gizi"];
    const b = rows.map((r) => [r.nama, r.nama_ibu, r.hadir ? "Ya" : "Tidak", r.berat_badan ?? "", r.tinggi_badan ?? "", r.status_gizi ?? ""]);
    const t = [h, ...b].map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + t], { type: "text/csv" })); a.download = `rekap-postumbuh-${j?.date || jid}.csv`; a.click();
  };
  const s = data?.sum;
  return (<>
    <h2>Rekap Bulanan</h2><p className="sub">Rekap tersusun otomatis dari data yang sudah dicatat.</p>
    <div className="card form noprint"><JadwalSelect list={jl || []} value={jid} onChange={setJid} label="Pilih bulan / kegiatan" /></div>
    {err && <p className="note err">{err}</p>}
    {s && <div className="card mt"><h3 style={{ marginTop: 0 }}>Laporan{j ? ` · ${j.title}, ${short(j.date)}` : ""}</h3>
      <div className="stats" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="stat"><small>Balita terdata</small><b>{s.balita_sasaran}</b></div>
        <div className="stat"><small>Hadir</small><b>{s.balita_hadir} ({s.persentase_kehadiran}%)</b></div>
        <div className="stat"><small>Tidak hadir</small><b>{s.balita_tidak_hadir}</b></div>
      </div>
      {j && <p className="small">Jam {j.time} WIB · Tempat {j.place || "-"}{j.note ? ` · Layanan: ${j.note}` : ""}</p>}
      <p className="small">Indikasi stunting: {s.stunting} · Imunisasi diberikan: {s.imunisasi_diberikan}{s.layanan_diberikan?.length ? ` · Layanan: ${s.layanan_diberikan.map((l) => `${l.kode} ${l.jumlah}`).join(", ")}` : ""}</p>
      <p className="mt">{Object.entries(s.distribusi_status_gizi || {}).map(([k, v]) => <span key={k} className={"tag " + (GIZI[k]?.tone || "")} style={{ marginRight: 6 }}>{GIZI[k]?.label || k}: {v}</span>)}</p>
    </div>}
    {rows.length ? <div className="scroll mt"><table className="resp"><thead><tr><th>Nama</th><th>Ibu</th><th>Hadir</th><th>BB</th><th>TB</th><th>Status gizi</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id_anak} className={r.hadir ? "" : "past"}><td data-label="Nama">{r.nama}</td><td data-label="Ibu">{r.nama_ibu}</td><td data-label="Kehadiran">{r.hadir ? "Hadir" : "Tidak hadir"}</td><td data-label="Berat (kg)">{r.berat_badan ?? "-"}</td><td data-label="Tinggi (cm)">{r.tinggi_badan ?? "-"}</td><td data-label="Status gizi">{r.status_gizi ? <Gizi s={r.status_gizi} /> : "-"}</td></tr>)}</tbody></table></div>
      : data && <p className="sub mt">Belum ada balita sasaran pada jadwal ini.</p>}
    {sent && <p className={"note noprint mt " + (sent.err ? "err" : "ok")}>{sent.err || sent.ok}</p>}
    <div className="btns noprint mt"><button className="btn out" onClick={() => window.print()} disabled={!rows.length}>Unduh PDF</button><button className="btn out" onClick={csv} disabled={!rows.length}>Unduh Excel</button>
      {s && s.balita_tidak_hadir > 0 && <button className="btn out" onClick={remind}>Kirim pengingat ke ibu yang belum hadir</button>}</div>
  </>);
}

function Kelola({ pos, user }) {
  const [list, load, err] = useLoad(loadJadwal, []);
  const [moms] = useLoad(() => api.get("/ibu?limit=100").then((d) => d.data), []);
  const empty = { nama_kegiatan: "Posyandu Balita", tanggal: "", jam_mulai: "08:00", jam_selesai: "11:00", lokasi: null, keterangan: "" };
  const [f, setF] = useState(empty), [e, setE] = useState("");
  const add = async () => {
    if (!f.tanggal || !f.nama_kegiatan.trim()) return setE("Isi nama kegiatan dan tanggal.");
    if (f.jam_selesai <= f.jam_mulai) return setE("Jam selesai harus setelah jam mulai.");
    try { await api.post("/jadwal", { ...f, lokasi: f.lokasi ?? pos.location }); setE(""); setF(empty); load(); } catch (x) { setE(x.message); }
  };
  const note = (id, v) => api.put("/jadwal/" + id, { keterangan: v }).then(load).catch((x) => setE(x.message));
  const del = (id) => api.del("/jadwal/" + id).then(load).catch((x) => setE(x.message));
  const [sent, setSent] = useState({});
  const notify = (x) => api.post("/notifikasi", { jenis: "jadwal", judul: x.title.slice(0, 100), isi: msg(x), id_jadwal: x.id, semua_ibu: true })
    .then((d) => setSent({ ...sent, [x.id]: { ok: `Notifikasi dikirim ke ${d.jumlah_penerima} akun ibu.` } })).catch((er) => setSent({ ...sent, [x.id]: { err: er.message } }));
  const msg = (x) => `Pengingat ${pos.name}: ${x.title}, ${long(x.date)}, ${x.time} WIB di ${x.place}.${x.note ? " Info: " + x.note : ""}`;
  const phones = (moms || []).filter((m) => m.no_hp);
  return (<>
    <h2>Jadwal Posyandu</h2><p className="sub">Buat jadwal, lalu bagikan ke ibu balita melalui WhatsApp. Notifikasi masuk ke dashboard ibu; pengingat H-1 dan hari-H juga tampil otomatis.</p>
    <div className="card form"><h3 style={{ marginTop: 0 }}>Buat Jadwal Baru</h3>
      <label>Nama kegiatan<input value={f.nama_kegiatan} onChange={(x) => setF({ ...f, nama_kegiatan: x.target.value })} /></label>
      <div className="cols2">
        <label>Tanggal<input type="date" value={f.tanggal} onChange={(x) => setF({ ...f, tanggal: x.target.value })} /></label>
        <div className="cols2">
          <label>Jam mulai<input type="time" value={f.jam_mulai} onChange={(x) => setF({ ...f, jam_mulai: x.target.value })} /></label>
          <label>Jam selesai<input type="time" value={f.jam_selesai} onChange={(x) => setF({ ...f, jam_selesai: x.target.value })} /></label>
        </div>
      </div>
      <label>Tempat<input value={f.lokasi ?? pos.location} onChange={(x) => setF({ ...f, lokasi: x.target.value })} /></label>
      <label>Layanan<input placeholder="mis. Timbang, imunisasi, Vitamin A" value={f.keterangan} onChange={(x) => setF({ ...f, keterangan: x.target.value })} /></label>
      {(e || err) && <p className="note err">{e || err}</p>}<div className="btns" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={add}>Simpan Jadwal</button></div></div>
    {upcoming(list || []).map((x) => <div className="card mt form" key={x.id}>
      <h3 style={{ marginTop: 0 }}>{long(x.date)}</h3><p>{x.title} · {x.time} WIB · {x.place || "-"}</p>
      <label style={{ marginTop: 10 }}>Layanan / pengumuman (tersimpan saat selesai mengetik)<input defaultValue={x.note} onBlur={(ev) => ev.target.value !== x.note && note(x.id, ev.target.value)} /></label>
      <details><summary className="btn out sm" style={{ listStyle: "none" }}>Bagikan ke WhatsApp ({phones.length} ibu)</summary>{phones.map((m) => <a key={m.id_ibu} className="pick" target="_blank" rel="noreferrer" href={wa(m.no_hp, msg(x))}>Ibu {m.nama}</a>)}</details>
      <div className="btns"><button className="btn out sm" onClick={() => notify(x)}>Kirim notifikasi ke semua ibu</button></div>
      {sent[x.id] && <p className={"note " + (sent[x.id].err ? "err" : "ok")}>{sent[x.id].err || sent[x.id].ok}</p>}
      {user.peran === "admin" && <div className="btns"><button className="btn out sm" onClick={() => del(x.id)}>Hapus</button></div>}</div>)}
    {list && !upcoming(list).length && <p className="sub mt">Belum ada jadwal mendatang.</p>}
  </>);
}

// Akun ibu dibuat petugas (backend menolak pendaftaran mandiri); ibu wajib ganti password saat pertama masuk
function AkunIbu({ ibu, onDone, onCancel }) {
  const [f, setF] = useState({ username: "ibu." + ibu.nama.split(" ")[0].toLowerCase(), password: "" }), [err, setErr] = useState("");
  const save = async () => {
    if (f.password.length < 6) return setErr("Password sementara minimal 6 karakter.");
    try { await api.post("/auth/register", { ...f, peran: "ibu", nik: ibu.nik }); onDone(f.username); }
    catch (e) { setErr(e.status === 409 ? "Username sudah dipakai, atau ibu ini sudah punya akun." : e.message); }
  };
  return (<div className="card form mt"><h3 style={{ marginTop: 0 }}>Buat akun untuk {ibu.nama}</h3>
    <label>Username ibu<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.trim() })} /></label>
    <label>Password sementara (min. 6 karakter)<input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
    <p className="small">Berikan username dan password ini ke ibu. Saat pertama masuk, ibu diminta mengganti password.</p>
    {err && <p className="note err">{err}</p>}
    <div className="btns"><button className="btn" disabled={!f.username} onClick={save}>Buat akun</button><button className="btn out" onClick={onCancel}>Batal</button></div></div>);
}

function DataIbu({ user }) {
  const [q, setQ] = useState("");
  const [rows, load, err] = useLoad(() => api.get("/ibu?limit=100&q=" + encodeURIComponent(q.trim())).then((d) => d.data), [q]);
  const [msg, setMsg] = useState(null);
  const empty = { nik: "", nama: "", tanggal_lahir: "", no_hp: "", alamat: "", nama_ayah: "" };
  const [f, setF] = useState(empty), [open, setOpen] = useState(false), [cek, setCek] = useState(null);
  const run = async (fn, text) => { try { await fn(); setMsg({ ok: text }); load(); return true; } catch (e) { setMsg({ err: e.message }); return false; } };
  const add = async () => {
    if (!/^\d{16}$/.test(f.nik)) return setMsg({ err: "NIK harus 16 digit angka." });
    if (await run(() => api.post("/ibu", { ...f, no_hp: f.no_hp || null, alamat: f.alamat || null, nama_ayah: f.nama_ayah || null }), `Data ibu ${f.nama} tersimpan. Buatkan akunnya lewat tombol "Buat akun".`)) { setF(empty); setOpen(false); }
  };
  return (<>
    <h2>Data Ibu</h2><p className="sub">Data ibu dan akun masuknya dikelola petugas. Ibu masuk dengan username dari petugas.</p>
    {(err || msg) && <p className={"note " + ((err || msg.err) ? "err" : "ok")}>{err || msg.err || msg.ok}</p>}
    <div className="btns form"><input placeholder="Cari nama atau NIK…" value={q} onChange={(e) => setQ(e.target.value)} style={{ margin: 0 }} /><button className="btn" onClick={() => setOpen(!open)}>+ Tambah ibu</button></div>
    {open && <div className="card form mt"><h3 style={{ marginTop: 0 }}>Tambah data ibu</h3>
      <label>NIK (16 digit)<input inputMode="numeric" value={f.nik} onChange={(e) => setF({ ...f, nik: e.target.value.trim() })} /></label>
      <label>Nama<input value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></label>
      <label>Tanggal lahir<input type="date" value={f.tanggal_lahir} onChange={(e) => setF({ ...f, tanggal_lahir: e.target.value })} /></label>
      <label>No. HP (opsional)<input inputMode="tel" value={f.no_hp} onChange={(e) => setF({ ...f, no_hp: e.target.value })} /></label>
      <label>Alamat (opsional)<input value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} /></label>
      <label>Nama ayah (opsional)<input value={f.nama_ayah} onChange={(e) => setF({ ...f, nama_ayah: e.target.value })} /></label>
      <div className="btns"><button className="btn" onClick={add}>Simpan</button><button className="btn out" onClick={() => setOpen(false)}>Batal</button></div></div>}
    {cek && <AkunIbu key={cek.id_ibu} ibu={cek} onCancel={() => setCek(null)} onDone={(u) => { setMsg({ ok: `Akun ${cek.nama} dibuat dengan username ${u}.` }); setCek(null); }} />}
    <div className="scroll mt"><table className="resp"><thead><tr><th>Nama</th><th>NIK</th><th>No. HP</th><th>Alamat</th><th></th></tr></thead>
      <tbody>{(rows || []).map((r) => <tr key={r.id_ibu}><td data-label="Nama">{r.nama}</td><td data-label="NIK">{r.nik}</td><td data-label="No. HP">{r.no_hp || "-"}</td>
        <td data-label="Alamat">{r.alamat || "-"}</td>
        <td><button className="btn out sm" onClick={() => { setCek(r); setMsg(null); }}>Buat akun</button></td></tr>)}</tbody></table></div>
    {rows && !rows.length && <p className="sub mt">Tidak ada data ibu.</p>}
    {user.peran === "admin" && <Petugas />}
  </>);
}

function Petugas() {
  const empty = { username: "", password: "", nama_petugas: "", jabatan: "kader", no_hp: "" };
  const [f, setF] = useState(empty), [msg, setMsg] = useState(null);
  const add = async () => {
    try { await api.post("/auth/register", { ...f, peran: "petugas", no_hp: f.no_hp || null }); setMsg({ ok: `Akun petugas ${f.username} dibuat.` }); setF(empty); }
    catch (e) { setMsg({ err: e.message }); }
  };
  return (<div className="card form mt"><h3 style={{ marginTop: 0 }}>Tambah akun petugas (khusus admin)</h3>
    {msg && <p className={"note " + (msg.err ? "err" : "ok")}>{msg.err || msg.ok}</p>}
    <label>Nama petugas<input value={f.nama_petugas} onChange={(e) => setF({ ...f, nama_petugas: e.target.value })} /></label>
    <label>Jabatan<select value={f.jabatan} onChange={(e) => setF({ ...f, jabatan: e.target.value })}><option value="kader">Kader</option><option value="bidan">Bidan</option><option value="ahli_gizi">Ahli gizi</option></select></label>
    <label>No. HP (opsional)<input inputMode="tel" value={f.no_hp} onChange={(e) => setF({ ...f, no_hp: e.target.value })} /></label>
    <label>Username<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.trim() })} /></label>
    <label>Password (min. 6 karakter)<input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
    <button className="btn" disabled={!f.username || !f.password || !f.nama_petugas} onClick={add}>Buat akun petugas</button></div>);
}

export default function Kader({ route, pos, user }) {
  const sub = route.split("/")[2] || "catat";
  const T = [["catat", "Kehadiran"], ["rekap", "Rekap Bulanan"], ["jadwal", "Buat Jadwal"], ["ibu", "Data Ibu"]];
  return (<>
    <div className="head" style={{ paddingBottom: 0 }}>
      <p className="small">Masuk sebagai {user.nama || user.username}{user.jabatan ? ` (${user.jabatan})` : ""} · peran {user.peran}</p>
      <div className="tabs">{T.map(([k, l]) => <a key={k} href={"#/kader/" + k} className={"tab" + (sub === k ? " on" : "")} style={{ textDecoration: "none" }}>{l}</a>)}</div></div>
    <div style={{ paddingBottom: 20 }}>{sub === "rekap" ? <Rekap /> : sub === "jadwal" ? <Kelola pos={pos} user={user} /> : sub === "ibu" ? <DataIbu user={user} /> : <Catat pos={pos} />}</div>
  </>);
}
