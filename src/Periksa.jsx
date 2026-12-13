import { useState, useEffect } from "react";
import { api, toSch, toKid, toRec, GIZI, num } from "./api.js";
import { ageMonths, fmtAge, anomaly, giziWho, zScore, today } from "./anthro.js";
import { useLoad, short, long, fmt } from "./util.js";
import Kms from "./Kms.jsx";

const DKEY = "postumbuh-draft";
const draft = { get: () => { try { return JSON.parse(localStorage.getItem(DKEY)); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem(DKEY, JSON.stringify(v)) : localStorage.removeItem(DKEY); } catch {} } };
const blank = { kg: "", cm: "", lk: "", lila: "", note: "", imun: [], lay: [] };
const tog = (arr, v, on) => (on ? [...arr, v] : arr.filter((x) => x !== v));
const dec = (e) => e.target.value.replace(",", ".");
export const loadJadwal = () => api.get("/jadwal").then((d) => d.data.map(toSch).sort((a, b) => a.date.localeCompare(b.date)));
// Jadwal bawaan: hari ini, atau jadwal terakhir yang sudah lewat, atau yang paling dekat berikutnya
export const pickDefault = (list) => list.find((j) => j.date === today()) || [...list].reverse().find((j) => j.date < today()) || list[0] || null;
export const Gizi = ({ s }) => (GIZI[s] ? <span className={"tag " + GIZI[s].tone}>{GIZI[s].label}</span> : null);
export const Head = ({ title, sub, children }) => <header className="phead"><div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>{children}</header>;
export const Note = ({ m }) => (m ? <p className={"note " + (m.err ? "err" : "ok")} role="status">{m.err || m.ok}</p> : null);

export function JadwalSelect({ list, value, onChange, label = "Jadwal posyandu" }) {
  return <label>{label}<select value={value || ""} onChange={(e) => onChange(Number(e.target.value))}>
    {!list.length && <option value="">Belum ada jadwal, buat dulu di menu Jadwal</option>}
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
  return (<div className="card form"><h2>Tambah Daftar Anak</h2>
    <div className="cols2">
      <label>Nama anak<input value={kid.nama} onChange={(e) => setKid({ ...kid, nama: e.target.value })} /></label>
      <label>Tanggal lahir<input type="date" value={kid.tanggal_lahir} onChange={(e) => setKid({ ...kid, tanggal_lahir: e.target.value })} /></label>
      <label>Jenis kelamin<select value={kid.jenis_kelamin} onChange={(e) => setKid({ ...kid, jenis_kelamin: e.target.value })}><option value="P">Perempuan</option><option value="L">Laki-laki</option></select></label>
      <label>Berat lahir (kg, opsional)<input inputMode="decimal" value={kid.berat_lahir} onChange={(e) => setKid({ ...kid, berat_lahir: dec(e) })} /></label>
    </div>
    <h3>Ibu</h3>
    {mom ? <p><b>{mom.nama}</b> <span className="small">· NIK {mom.nik}</span> <button className="btn ghost sm" onClick={() => setMom(null)}>Ganti</button></p>
      : !newMom ? <>
        <input aria-label="Cari ibu" placeholder="Cari nama atau NIK ibu…" value={q} onChange={(e) => setQ(e.target.value)} />
        {moms.map((x) => <button key={x.id_ibu} className="pick" onClick={() => setMom(x)}><b>{x.nama}</b> <span className="small">· NIK {x.nik}</span></button>)}
        {q.trim() && !moms.length && <p className="sub">Ibu tidak ditemukan.</p>}
        <button className="btn out" onClick={() => setNewMom(true)}>Tambah data ibu baru</button></>
      : <div className="cols2">
        <label>NIK ibu (16 digit)<input inputMode="numeric" value={m.nik} onChange={(e) => setM({ ...m, nik: e.target.value.trim() })} /></label>
        <label>Nama ibu<input value={m.nama} onChange={(e) => setM({ ...m, nama: e.target.value })} /></label>
        <label>Tanggal lahir ibu<input type="date" value={m.tanggal_lahir} onChange={(e) => setM({ ...m, tanggal_lahir: e.target.value })} /></label>
        <label>No. HP (opsional)<input inputMode="tel" value={m.no_hp} onChange={(e) => setM({ ...m, no_hp: e.target.value })} /></label>
        <label>Alamat (opsional)<input value={m.alamat} onChange={(e) => setM({ ...m, alamat: e.target.value })} /></label>
        <div><button className="btn ghost sm" onClick={() => setNewMom(false)}>Cari ibu yang sudah ada</button></div></div>}
    {err && <p className="note err">{err}</p>}
    <div className="btns"><button className="btn" disabled={busy} onClick={save}>Simpan dan lanjut</button><button className="btn out" onClick={onCancel}>Batal</button></div>
  </div>);
}

// Halaman Kehadiran: Belum Hadir -> Tandai Hadir (POST /kehadiran) -> Input Pemeriksaan -> Sudah Diperiksa
export function Catat({ pos }) {
  const d0 = draft.get();
  const [jl] = useLoad(loadJadwal, []);
  const [jid, setJid] = useState(d0?.jid || null);
  const [kh, reloadKh, khErr] = useLoad(() => (jid ? api.get(`/jadwal/${jid}/kehadiran`).then((d) => d.data) : Promise.resolve(null)), [jid]);
  const [q, setQ] = useState(""), [c, setC] = useState(d0?.child || null), [nw, setNw] = useState(false), [msg, setMsg] = useState(null);
  useEffect(() => { if (jl && !jl.some((j) => j.id === jid)) setJid(pickDefault(jl)?.id ?? null); }, [jl]);
  const j = (jl || []).find((x) => x.id === jid);
  const run = (p) => p.then(reloadKh).catch((e) => setMsg({ err: e.message }));
  const hadir = (id) => run(api.post("/kehadiran", { id_anak: id, id_jadwal: jid }));
  const batal = (id) => run(api.del(`/kehadiran?id_anak=${id}&id_jadwal=${jid}`));
  if (c && j) return <Periksa kid={c} j={j} onBack={(m) => { draft.set(null); setC(null); setMsg(m || null); reloadKh(); }} />;
  const ql = q.trim().toLowerCase();
  const all = kh || [], rows = all.filter((r) => !ql || r.nama.toLowerCase().includes(ql) || r.nama_ibu.toLowerCase().includes(ql));
  return (<>
    <Head title="Kehadiran Posyandu" sub={j ? `Tanggal Pemeriksaan: ${long(j.date)} • ${pos.name}` : pos.name}>
      {!nw && <button className="btn" onClick={() => { setNw(true); setMsg(null); }}>Tambah Daftar Anak</button>}
    </Head>
    <Note m={msg} />{msg?.err2 && <p className="note err">{msg.err2}</p>}
    {nw ? <DaftarAnak initialName={q} onCancel={() => setNw(false)} onDone={async (k) => {
      setNw(false); setQ("");
      try { await api.post("/kehadiran", { id_anak: k.id, id_jadwal: jid }); } catch {}
      setC(k);
    }} /> : <>
      <div className="filters">
        <JadwalSelect list={jl || []} value={jid} onChange={setJid} />
        <label>Cari Nama Anak<input type="search" placeholder="Ketik nama lengkap balita…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <p className="small count">Menampilkan {rows.length} dari {all.length} balita terdaftar</p>
      </div>
      {khErr && <p className="note err">{khErr}</p>}
      {rows.length ? <div className="tbl"><table className="resp"><thead><tr><th>Nama Anak</th><th>Usia</th><th>Nama Ibu</th><th>Status Kehadiran</th><th className="r">Aksi</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id_anak}>
          <td data-label="Nama anak"><b>{r.nama}</b></td>
          <td data-label="Usia">{fmtAge(ageMonths(r.tanggal_lahir, j?.date))}</td>
          <td data-label="Nama ibu">Ibu {r.nama_ibu}</td>
          <td data-label="Status">{r.diperiksa ? <span className="tag green">Sudah Diperiksa</span> : r.hadir ? <span className="tag teal">Hadir</span> : <span className="tag">Belum Hadir</span>}</td>
          <td data-label="Aksi" className="r act">{r.diperiksa ? <button className="btn ghost sm" onClick={() => setC({ ...toKid(r), pre: { kg: r.berat_badan, cm: r.tinggi_badan } })}>Perbarui Data</button>
            : r.hadir ? <><button className="btn link sm" onClick={() => batal(r.id_anak)}>Batal hadir</button><button className="btn out sm" onClick={() => setC(toKid(r))}>Input Pemeriksaan</button></>
            : <button className="btn sm" onClick={() => hadir(r.id_anak)}>Tandai Hadir</button>}</td>
        </tr>)}</tbody></table></div>
        : kh && <p className="sub mt">{ql ? "Nama tidak ditemukan." : "Belum ada balita sasaran pada jadwal ini."}</p>}
    </>}
  </>);
}

function Periksa({ kid: c, j, onBack }) {
  const d0 = draft.get();
  const [f, setF] = useState((d0?.child?.id === c.id && d0.jid === j.id && d0.f) || { ...blank, kg: c.pre?.kg ?? "", cm: c.pre?.cm ?? "" });
  const [step, setStep] = useState(1), [ack, setAck] = useState(false), [warn, setWarn] = useState([]);
  const [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  const m = ageMonths(c.dob, j.date), kg = parseFloat(f.kg), cm = parseFloat(f.cm);
  const [vaks] = useLoad(() => api.get("/imunisasi").then((d) => d.data), []);
  const [lays] = useLoad(() => api.get("/layanan").then((d) => d.data), []);
  const [riw] = useLoad(() => api.get(`/balita/${c.id}/riwayat`).then((d) => d.data).catch(() => null), [c.id]);
  // Acuan WHO; BB/TB butuh tinggi, jadi dimuat ulang saat masuk ringkasan. Gagal (backend lama) = tanpa rentang.
  const [who] = useLoad(() => api.get(`/standar-who/anak?id_anak=${c.id}&id_jadwal=${j.id}${step === 3 && cm > 0 ? "&tinggi=" + cm : ""}`).then((d) => d.data).catch(() => null), [c.id, j.id, step === 3 && cm]);
  const [band] = useLoad(() => api.get(`/standar-who/kurva?indeks=BBU&jk=${c.sex}&dari=${Math.max(0, m - 6)}&sampai=${Math.min(60, m)}`).then((d) => d.data).catch(() => null), [c.sex, m]);
  useEffect(() => { draft.set({ child: c, f, jid: j.id }); }, [f]);
  const hist = (riw?.penimbangan || []).filter((p) => p.tanggal < j.date);
  const prev = hist.length ? toRec(hist[hist.length - 1]) : null;
  const set = (k, v) => { setF({ ...f, [k]: v }); setMsg(null); if (["kg", "cm", "lk", "lila"].includes(k)) { setAck(false); setWarn([]); } };
  const go = (n, force) => {
    if (n > 1) {
      if (!(kg > 0)) { setStep(1); return setMsg({ err: "Isi berat badan." }); }
      if (!(cm > 0)) { setStep(1); return setMsg({ err: "Isi tinggi/panjang badan." }); }
      if (!force && !ack) { const w = anomaly(who, prev, kg, cm); if (w.length) { setStep(1); return setWarn(w); } }
      setAck(true); setWarn([]);
    }
    setMsg(null); setStep(n);
  };
  const range = (w, u) => (w ? `Rentang wajar usia ${m} bln (${c.sex}): ${fmt(w.sd_min2)} – ${fmt(w.sd_plus2)} ${u}` : "");
  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const body = { berat_badan: kg, tinggi_badan: cm, lingkar_kepala: num(f.lk), lila: num(f.lila), catatan: f.note || null };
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
        const v = vaks.find((x) => x.id_imunisasi === id);
        const dosis = (riw?.imunisasi || []).filter((x) => x.nama_imunisasi === v?.nama_imunisasi).length + 1;
        try { await api.post("/imunisasi/riwayat", { id_anak: c.id, id_imunisasi: id, id_jadwal: j.id, tanggal_diberikan: j.date, dosis_ke: dosis }); }
        catch (e) { fail.push(`${v?.nama_imunisasi}: ${e.message}`); }
      }
      for (const kode of f.lay) {
        try { await api.post("/layanan/riwayat", { id_anak: c.id, kode, id_jadwal: j.id, tanggal: j.date }); }
        catch (e) { fail.push(`${lays.find((l) => l.kode === kode)?.nama_layanan}: ${e.message}`); }
      }
      const g = GIZI[r.data.status_gizi];
      onBack({ ok: `${updated ? "Data pada jadwal itu diperbarui" : "Tersimpan"}: ${c.name} (${short(j.date)})${g ? ` · ${g.label}` : ""}.`, err2: fail.length ? "Gagal dicatat: " + fail.join("; ") : "" });
    } catch (e) { setMsg({ err: e.message }); setBusy(false); }
  };
  const est = giziWho(who?.bbtb, kg), z = zScore(who?.bbu, kg);
  const sel = (list, key, name, ids) => (list || []).filter((x) => ids.includes(x[key])).map((x) => x[name]).join(", ") || "Tidak ada";
  const field = (k, lbl, unit, hint) => <label>{lbl}<span className="unit"><input inputMode="decimal" value={f[k]} onChange={(e) => set(k, dec(e))} /><i aria-hidden="true">{unit}</i></span>{hint && <small>{hint}</small>}</label>;
  const opt = (id, on, onChange, title, desc) => <label key={id} className={"opt" + (on ? " on" : "")}><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /><span><b>{title}</b>{desc && <small>{desc}</small>}</span></label>;
  return (<>
    <button className="btn link back" onClick={() => onBack(null)}>Kembali ke Daftar Kehadiran</button>
    <Head title="Input Hasil Pemeriksaan"><span className="tag green">Tanggal Pemeriksaan: {long(j.date)}</span></Head>
    <div className="card kidinfo">
      <div className="facts">
        <div><small>Nama Anak</small><b>{c.name}</b></div><div><small>Tanggal Lahir</small>{short(c.dob)}</div>
        <div><small>Usia</small>{fmtAge(m)}</div><div><small>Jenis Kelamin</small>{c.sex === "L" ? "Laki-laki" : "Perempuan"}</div>
      </div>
      <p className="prev"><span>Pemeriksaan Sebelumnya{prev ? ` (${short(prev.date)})` : ""}:</span>
        <span>{prev ? `BB ${fmt(prev.kg)} kg • TB ${fmt(prev.cm)} cm${prev.lk ? ` • LK ${fmt(prev.lk)} cm` : ""}` : "Belum ada"}</span></p>
    </div>
    <div className="card steps-card">
      <div className="steps" role="tablist">{["Pengukuran", "Vitamin dan Imunisasi", "Ringkasan"].map((t, i) =>
        <button key={t} role="tab" aria-selected={step === i + 1} className={step === i + 1 ? "on" : ""} onClick={() => go(i + 1)}>{i + 1}. {t}</button>)}</div>
      <div className="step-body form">
        {step === 1 && <>
          <h2>Data Pengukuran Anak</h2><p className="sub">Masukkan hasil pengukuran hari ini sesuai alat ukur Posyandu.</p>
          <div className="cols2">
            {field("kg", "Berat Badan (kg)", "kg", range(who?.bbu, "kg"))}
            {field("cm", "Tinggi / Panjang Badan (cm)", "cm", range(who?.tbu, "cm"))}
            {field("lk", "Lingkar Kepala (cm)", "cm", range(who?.lku, "cm"))}
            {field("lila", "Lingkar Lengan Atas (cm), opsional", "cm", "Isi bila dilakukan pengukuran LILA.")}
          </div>
          {warn.map((w) => <p key={w} className="note"><b>Periksa lagi:</b> {w}</p>)}
          <Note m={msg} />
          <div className="btns end">{warn.length ? <><button className="btn out" onClick={() => setWarn([])}>Perbaiki pengukuran</button><button className="btn" onClick={() => go(2, true)}>Tetap lanjut</button></>
            : <button className="btn" onClick={() => go(2)}>Lanjut ke Vitamin dan Imunisasi</button>}</div>
        </>}
        {step === 2 && <>
          <h2>Pemberian Vitamin &amp; Layanan</h2><p className="sub">Centang vitamin atau layanan yang diberikan hari ini ({short(j.date)}).</p>
          <div className="opts">{(lays || []).map((l) => opt(l.kode, f.lay.includes(l.kode), (on) => set("lay", tog(f.lay, l.kode, on)), l.nama_layanan, l.jenis === "kasus" ? "Dicatat sebagai kasus" : null))}</div>
          <h2 className="mt">Imunisasi Anak</h2><p className="sub">Centang jenis imunisasi yang diberikan pada kunjungan ini.</p>
          <div className="opts three">{(vaks || []).map((v) => opt(v.id_imunisasi, f.imun.includes(v.id_imunisasi), (on) => set("imun", tog(f.imun, v.id_imunisasi, on)), v.nama_imunisasi))}
            {opt("none", !f.imun.length, (on) => on && set("imun", []), "Tidak ada imunisasi hari ini")}</div>
          <label className="mt">Catatan (opsional)<input placeholder="Contoh: imunisasi ditunda karena anak demam" value={f.note} onChange={(e) => set("note", e.target.value)} /></label>
          <div className="btns end"><button className="btn out" onClick={() => go(1)}>Kembali</button><button className="btn" onClick={() => go(3)}>Lanjut ke Ringkasan</button></div>
        </>}
        {step === 3 && <>
          <h2>Ringkasan Hasil Pemeriksaan</h2><p className="sub">Pastikan berat badan, tinggi badan, layanan, dan imunisasi sudah benar sebelum disimpan.</p>
          <div className="stats">
            <div className="stat"><small>Berat Badan</small><b>{fmt(kg)} kg</b>{prev?.kg && <span>Sebelumnya: {fmt(prev.kg)} kg ({kg >= prev.kg ? "+" : ""}{fmt(kg - prev.kg)} kg)</span>}</div>
            <div className="stat"><small>Tinggi Badan</small><b>{fmt(cm)} cm</b>{prev?.cm && <span>Sebelumnya: {fmt(prev.cm)} cm ({cm >= prev.cm ? "+" : ""}{fmt(cm - prev.cm)} cm)</span>}</div>
            <div className="stat"><small>Perkiraan Status Gizi (WHO)</small>{est ? <Gizi s={est} /> : <span>Dihitung server saat disimpan</span>}{z != null && <span>Z-Score BB/U: {z >= 0 ? "+" : ""}{fmt(z)} SD</span>}</div>
          </div>
          <div className="cols2 mt">
            <div className="stat"><small>Layanan &amp; Vitamin</small>{sel(lays, "kode", "nama_layanan", f.lay)}</div>
            <div className="stat"><small>Imunisasi</small>{sel(vaks, "id_imunisasi", "nama_imunisasi", f.imun)}</div>
          </div>
          <div className="card mt"><div className="sec"><div><h3>Grafik KMS (Kartu Menuju Sehat)</h3><p className="small">Posisi berat badan {c.name} ({c.sex === "L" ? "laki-laki" : "perempuan"}, {fmtAge(m)}) terhadap pita standar WHO BB/U.</p></div>
            <span className="legend"><span className="tag green">Pita normal (-2 s/d +2 SD)</span><span className="tag teal">Kurva anak</span></span></div>
            <Kms band={band} pts={[...hist.map((p) => ({ m: p.umur_bulan, kg: num(p.berat_badan) })), { m, kg }]} label={`Berat ${c.name} ${fmt(kg)} kg pada usia ${m} bulan`} />
          </div>
          <Note m={msg} />
          <div className="btns end"><button className="btn out" onClick={() => go(2)}>Kembali</button><button className="btn" disabled={busy} onClick={save}>{busy ? "Menyimpan…" : "Simpan Hasil Pemeriksaan"}</button></div>
        </>}
      </div>
    </div>
    {riw?.penimbangan?.length > 0 && <><h2 className="mt">Riwayat Pemeriksaan Anak</h2>
      <div className="tbl"><table className="resp"><thead><tr><th>Tanggal</th><th>Berat Badan</th><th>Tinggi Badan</th><th>Lingkar Kepala</th><th>Status Gizi</th><th>Vaksinasi</th><th>Layanan</th></tr></thead>
        <tbody>{[...riw.penimbangan].reverse().map((p) => <tr key={p.tanggal}>
          <td data-label="Tanggal"><b>{short(p.tanggal)}</b></td><td data-label="Berat">{fmt(p.berat_badan)} kg</td><td data-label="Tinggi">{fmt(p.tinggi_badan)} cm</td>
          <td data-label="Lingkar kepala">{p.lingkar_kepala ? `${fmt(p.lingkar_kepala)} cm` : "-"}</td><td data-label="Status gizi"><Gizi s={p.status_gizi} /></td>
          <td data-label="Vaksinasi">{riw.imunisasi.filter((x) => x.tanggal_diberikan === p.tanggal).map((x) => `${x.nama_imunisasi} ${x.dosis_ke}`).join(", ") || "Tidak ada"}</td>
          <td data-label="Layanan">{(riw.layanan || []).filter((x) => x.tanggal === p.tanggal).map((x) => x.nama_layanan).join(", ") || "Tidak ada"}</td>
        </tr>)}</tbody></table></div></>}
  </>);
}
