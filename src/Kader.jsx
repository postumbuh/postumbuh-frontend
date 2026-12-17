import { useState, useEffect } from "react";
import { api, GIZI } from "./api.js";
import { today } from "./anthro.js";
import { useLoad, upcoming, short, long, wa, fmt, BULAN } from "./util.js";
import { Catat, JadwalSelect, loadJadwal, pickDefault, Gizi, Head, Note } from "./Periksa.jsx";
import DaftarAnak from "./DaftarAnak.jsx";
import { unduhFormat7 } from "./format7.js";

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function Ringkas({ pos, user }) {
  const [jl] = useLoad(loadJadwal, []);
  const j = jl && pickDefault(jl), nx = upcoming(jl || [])[0];
  const [kh] = useLoad(() => (j ? api.get(`/jadwal/${j.id}/kehadiran`) : Promise.resolve(null)), [j?.id]);
  const r = kh?.ringkasan, act = (kh?.data || []).filter((x) => x.hadir);
  return (<>
    <Head title={`Selamat Datang, ${user.nama || user.username}`} sub={`${user.jabatan ? user.jabatan[0].toUpperCase() + user.jabatan.slice(1).replace("_", " ") : "Petugas"} ${pos.name} • ${long(today())}`} />
    <div className="stats">
      <div className="stat"><small>Balita Terdaftar</small><b>{r ? `${r.total} Anak` : "-"}</b><span>Sasaran {pos.name}</span></div>
      <div className="stat"><small>Hadir{j ? ` (${short(j.date)})` : ""}</small><b>{r ? `${r.hadir} Anak` : "-"}</b><span className="ok">{pct(r?.hadir, r?.total)}% dari total balita terdaftar</span></div>
      <div className="stat"><small>Jadwal Berikutnya</small><b className="md">{nx ? long(nx.date) : "Belum ada"}</b>{nx && <span>{nx.time} WIB • {nx.place || pos.location}</span>}</div>
    </div>
    <div className="sec mt"><h2>Aktivitas Terbaru</h2><a href="#/kader/rekap">Lihat Semua Rekap</a></div>
    {act.length ? <div className="tbl"><table className="resp"><thead><tr><th>Nama Balita</th><th>Kegiatan</th><th>Catatan</th><th>Waktu</th></tr></thead>
      <tbody>{act.map((x) => <tr key={x.id_anak}><td data-label="Nama balita"><b>{x.nama}</b></td>
        <td data-label="Kegiatan">{x.diperiksa ? "Penimbangan & pengukuran" : "Hadir, menunggu pemeriksaan"}</td>
        <td data-label="Catatan">{x.diperiksa ? `${fmt(x.berat_badan)} kg • ${fmt(x.tinggi_badan)} cm` : <span className="tag teal">Hadir</span>}</td>
        <td data-label="Waktu">{short(j.date)}</td></tr>)}</tbody></table></div>
      : <p className="sub">{kh ? "Belum ada balita yang hadir pada jadwal terakhir." : "Memuat…"}</p>}
  </>);
}

function Rekap({ pos }) {
  const [jl] = useLoad(loadJadwal, []);
  const [ym, setYm] = useState(null), [jid, setJid] = useState(null), [q, setQ] = useState(""), [sent, setSent] = useState(null);
  useEffect(() => { if (jl && !ym) setYm((pickDefault(jl)?.date || today()).slice(0, 7)); }, [jl]);
  const [y, mo] = (ym || today().slice(0, 7)).split("-");
  const inMonth = (jl || []).filter((x) => x.date.startsWith(ym));
  const j = inMonth.find((x) => x.id === jid) || inMonth[0];
  const years = [...new Set([...(jl || []).map((x) => x.date.slice(0, 4)), today().slice(0, 4)])].sort();
  const [data, , err] = useLoad(async () => {
    if (!j) return null;
    const [a, b, l] = await Promise.all([api.get(`/rekap/jadwal/${j.id}`), api.get(`/jadwal/${j.id}/kehadiran`), api.get(`/layanan/riwayat?id_jadwal=${j.id}&limit=100`)]);
    const rows = b.data.filter((r) => r.hadir);
    // shortcut: imunisasi per anak diambil dari riwayat tiap anak (backend belum punya daftar imunisasi per jadwal); ganti bila endpointnya ada
    const imun = await Promise.all(rows.map((r) => api.get(`/balita/${r.id_anak}/riwayat`).then((d) => d.data.imunisasi.filter((x) => x.tanggal_diberikan === j.date)).catch(() => [])));
    return { sum: a.data, rows: rows.map((r, i) => ({ ...r, vaks: imun[i].map((x) => `${x.nama_imunisasi} ${x.dosis_ke}`).join(", "), lay: l.data.filter((x) => x.id_anak === r.id_anak).map((x) => x.nama_layanan).join(", ") })) };
  }, [j?.id]);
  const s = data?.sum, ql = q.trim().toLowerCase();
  const rows = (data?.rows || []).filter((r) => !ql || r.nama.toLowerCase().includes(ql));
  const remind = () => api.post(`/notifikasi/pengingat/${j.id}`).then((d) => setSent({ ok: `Pengingat dikirim ke ${d.jumlah_penerima} ibu.` })).catch((e) => setSent({ err: e.message }));
  const downloadFormat7 = async () => {
  try {
    await unduhFormat7(Number(y));
    setSent({ ok: `Format 7 tahun ${y} berhasil diunduh.` });
  } catch (e) {
    setSent({ err: e.message || "Gagal mengunduh Format 7." });
  }
};
  const csv = () => {
    const h = ["No", "Nama Anak", "Ibu", "Tanggal", "BB (kg)", "TB (cm)", "Status gizi", "Vaksinasi", "Vitamin & layanan"];
    const b = rows.map((r, i) => [i + 1, r.nama, r.nama_ibu, r.diperiksa ? j.date : "", r.berat_badan ?? "", r.tinggi_badan ?? "", GIZI[r.status_gizi]?.label ?? "", r.vaks, r.lay]);
    const t = [h, ...b].map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + t], { type: "text/csv" })); a.download = `rekap-postumbuh-${j.date}.csv`; a.click();
  };
  return (<>
    <Head title="Rekap Pemeriksaan Bulanan" sub={`Laporan administrasi penimbangan, vaksinasi, dan vitamin balita ${pos.name}.`} />
    <div className="card filters noprint">
      <label>Bulan<select value={mo} onChange={(e) => { setYm(`${y}-${e.target.value}`); setJid(null); }}>{BULAN.map((b, i) => <option key={b} value={String(i + 1).padStart(2, "0")}>{b}</option>)}</select></label>
      <label>Tahun<select value={y} onChange={(e) => { setYm(`${e.target.value}-${mo}`); setJid(null); }}>{years.map((t) => <option key={t}>{t}</option>)}</select></label>
      {inMonth.length > 1 && <JadwalSelect list={inMonth} value={j?.id} onChange={setJid} label="Kegiatan" />}
      <label className="grow">Cari Nama Anak<input type="search" placeholder="Ketik nama anak…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    </div>
    {err && <p className="note err">{err}</p>}
    {jl && !j && <p className="sub mt">Tidak ada jadwal posyandu pada {BULAN[mo - 1]} {y}.</p>}
    {s && <div className="stats five mt">
      <div className="stat"><small>Balita terdata</small><b>{s.balita_sasaran}</b></div>
      <div className="stat"><small>Hadir</small><b>{s.balita_hadir}</b><span>{s.persentase_kehadiran}% kehadiran</span></div>
      <div className="stat"><small>Diperiksa</small><b>{s.balita_diperiksa ?? s.balita_hadir}</b></div>
      <div className="stat"><small>Tidak hadir</small><b>{s.balita_tidak_hadir}</b></div>
      <div className="stat"><small>Indikasi stunting</small><b>{s.stunting}</b></div>
    </div>}
    {j && <div className="sec mt"><h2>Data Pemeriksaan: {BULAN[mo - 1]} {y}</h2><span className="small">{rows.length} data · {j.title}</span></div>}
    {rows.length > 0 && <div className="tbl"><table className="resp"><thead><tr><th>No.</th><th>Nama Anak</th><th>Tanggal Pemeriksaan</th><th>Berat Badan</th><th>Tinggi Badan</th><th>Status Gizi</th><th>Vaksinasi</th><th>Vitamin &amp; Layanan</th></tr></thead>
      <tbody>{rows.map((r, i) => <tr key={r.id_anak}><td data-label="No.">{i + 1}</td><td data-label="Nama anak"><b>{r.nama}</b></td>
        <td data-label="Tanggal">{r.diperiksa ? short(j.date) : "Hadir, belum diperiksa"}</td>
        <td data-label="Berat">{r.berat_badan ? `${fmt(r.berat_badan)} kg` : "-"}</td><td data-label="Tinggi">{r.tinggi_badan ? `${fmt(r.tinggi_badan)} cm` : "-"}</td>
        <td data-label="Status gizi">{r.status_gizi ? <Gizi s={r.status_gizi} /> : "-"}</td>
        <td data-label="Vaksinasi">{r.vaks || "Tidak ada"}</td><td data-label="Vitamin & layanan">{r.lay || "Tidak ada"}</td></tr>)}</tbody></table></div>}
    {data && !rows.length && <p className="sub">{ql ? "Nama tidak ditemukan." : "Belum ada balita yang hadir pada jadwal ini."}</p>}
    <Note m={sent} />
    <div className="btns end noprint mt">
      {s?.balita_tidak_hadir > 0 && <button className="btn ghost" onClick={remind}>Kirim pengingat ke ibu yang belum hadir</button>}
      <button className="btn out" onClick={csv} disabled={!rows.length}>Download Excel (.csv)</button>
      <button className="btn" onClick={downloadFormat7} disabled={!jl}>
  Unduh Format 7 (.xlsx)
</button>
      <button className="btn out" onClick={() => window.print()} disabled={!rows.length}>Download PDF</button>
    </div>
  </>);
}

function Kelola({ pos, user }) {
  const [list, load, err] = useLoad(loadJadwal, []);
  const [moms] = useLoad(() => api.get("/ibu?limit=100").then((d) => d.data), []);
  const empty = { nama_kegiatan: "Posyandu Balita", tanggal: "", jam_mulai: "08:00", jam_selesai: "11:00", lokasi: pos.location, keterangan: "" };
  const [f, setF] = useState(null), [msg, setMsg] = useState(null);
  const up = upcoming(list || []), nx = up[0];
  const text = (x) => `Halo Bunda, pengingat jadwal ${pos.name}: ${x.title}, ${long(x.date)} pukul ${x.time} WIB di ${x.place || pos.location}.${x.note ? " Layanan: " + x.note + "." : ""}`;
  const save = async () => {
    if (!f.tanggal || !f.nama_kegiatan.trim()) return setMsg({ err: "Isi nama kegiatan dan tanggal." });
    if (f.jam_selesai <= f.jam_mulai) return setMsg({ err: "Jam selesai harus setelah jam mulai." });
    const { id, ...body } = f;
    try { await (id ? api.put("/jadwal/" + id, body) : api.post("/jadwal", body)); setMsg({ ok: id ? "Jadwal diperbarui." : "Jadwal tersimpan." }); setF(null); load(); } catch (x) { setMsg({ err: x.message }); }
  };
  const del = (id) => api.del("/jadwal/" + id).then(load).catch((x) => setMsg({ err: x.message }));
  const notify = (x) => api.post("/notifikasi", { jenis: "jadwal", judul: x.title.slice(0, 100), isi: text(x), id_jadwal: x.id, semua_ibu: true })
    .then((d) => setMsg({ ok: `Pengingat dikirim ke ${d.jumlah_penerima} akun ibu.` })).catch((er) => setMsg({ err: er.message }));
  const phones = (moms || []).filter((m) => m.no_hp);
  const inp = (k, lbl, type = "text") => <label>{lbl}<input type={type} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (<>
    <Head title="Jadwal dan Pengingat" sub={`Kelola jadwal kegiatan ${pos.name} agar kader dan orang tua siap sebelum hari pelaksanaan.`}>
      {!f && <button className="btn" onClick={() => { setF(empty); setMsg(null); }}>Tambah Jadwal</button>}
    </Head>
    <Note m={msg} />{err && <p className="note err">{err}</p>}
    {f && <div className="card form mb"><h2>{f.id ? "Edit Jadwal" : "Tambah Jadwal"}</h2>
      <div className="cols2">{inp("nama_kegiatan", "Nama kegiatan")}{inp("tanggal", "Tanggal", "date")}{inp("jam_mulai", "Jam mulai", "time")}{inp("jam_selesai", "Jam selesai", "time")}{inp("lokasi", "Tempat")}{inp("keterangan", "Jenis layanan")}</div>
      <div className="btns end"><button className="btn out" onClick={() => setF(null)}>Batal</button><button className="btn" onClick={save}>Simpan Jadwal</button></div></div>}
    {nx && <div className="banner"><div><small>Jadwal Posyandu Berikutnya</small><h2>{nx.title}</h2><p>{long(nx.date)} • {nx.time} WIB • {nx.place || pos.location}</p></div>{nx.note && <span className="tag white">{nx.note}</span>}</div>}
    {nx && <div className="card mt"><h2>Pengingat ke Ibu Balita</h2><p className="sub">Kirim notifikasi ke beranda semua ibu, atau bagikan lewat WhatsApp. Pengingat H-1 dan hari-H juga tampil otomatis di beranda ibu.</p>
      <div className="remind-grid">
        <div><b className="lbl">Pratinjau Pesan Pengingat</b><p className="preview">{text(nx)}</p></div>
        <div className="btns end">
          <details><summary className="btn out">Bagikan ke WhatsApp ({phones.length} ibu)</summary><div className="picks">{phones.map((m) => <a key={m.id_ibu} className="pick" target="_blank" rel="noreferrer" href={wa(m.no_hp, text(nx))}>Ibu {m.nama}</a>)}</div></details>
          <button className="btn" onClick={() => notify(nx)}>Kirim Pengingat Sekarang</button>
        </div>
      </div></div>}
    <h2 className="mt">Daftar Jadwal Kegiatan</h2>
    {list?.length ? <div className="tbl"><table className="resp"><thead><tr><th>Nama Kegiatan</th><th>Tanggal</th><th>Jam</th><th>Tempat</th><th>Jenis Layanan</th><th className="r">Aksi</th></tr></thead>
      <tbody>{[...list].reverse().map((x) => <tr key={x.id} className={x.date < today() ? "past" : ""}><td data-label="Kegiatan"><b>{x.title}</b>{x.date < today() && <span className="small"> (selesai)</span>}</td><td data-label="Tanggal">{long(x.date)}</td><td data-label="Jam">{x.time} WIB</td>
        <td data-label="Tempat">{x.place || "-"}</td><td data-label="Layanan">{x.note || "-"}</td>
        <td data-label="Aksi" className="r act"><button className="btn out sm" onClick={() => { setF({ id: x.id, nama_kegiatan: x.title, tanggal: x.date, jam_mulai: x.start, jam_selesai: x.end, lokasi: x.place, keterangan: x.note }); scrollTo(0, 0); }}>Edit</button>
          {user.peran === "admin" && <button className="btn danger sm" onClick={() => confirm(`Hapus jadwal ${x.title}?`) && del(x.id)}>Hapus</button>}</td></tr>)}</tbody></table></div>
      : list && <p className="sub">Belum ada jadwal.</p>}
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
  return (<div className="card form mb"><h2>Buat akun untuk {ibu.nama}</h2>
    <div className="cols2">
      <label>Username ibu<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.trim() })} /></label>
      <label>Password sementara (min. 6 karakter)<input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
    </div>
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
  const add = async () => {
    if (!/^\d{16}$/.test(f.nik)) return setMsg({ err: "NIK harus 16 digit angka." });
    try {
      await api.post("/ibu", { ...f, no_hp: f.no_hp || null, alamat: f.alamat || null, nama_ayah: f.nama_ayah || null });
      setMsg({ ok: `Data ibu ${f.nama} tersimpan. Buatkan akunnya lewat tombol "Buat akun".` }); setF(empty); setOpen(false); load();
    } catch (e) { setMsg({ err: e.message }); }
  };
  const inp = (k, lbl, type = "text", mode) => <label>{lbl}<input type={type} inputMode={mode} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (<>
    <Head title="Data Ibu" sub="Data ibu dan akun masuknya dikelola petugas. Ibu masuk dengan username dari petugas.">
      <button className="btn" onClick={() => setOpen(!open)}>Tambah Ibu</button>
    </Head>
    <Note m={err ? { err } : msg} />
    {open && <div className="card form mb"><h2>Tambah data ibu</h2>
      <div className="cols2">{inp("nik", "NIK (16 digit)", "text", "numeric")}{inp("nama", "Nama")}{inp("tanggal_lahir", "Tanggal lahir", "date")}{inp("no_hp", "No. HP (opsional)", "tel", "tel")}{inp("alamat", "Alamat (opsional)")}{inp("nama_ayah", "Nama ayah (opsional)")}</div>
      <div className="btns"><button className="btn" onClick={add}>Simpan</button><button className="btn out" onClick={() => setOpen(false)}>Batal</button></div></div>}
    {cek && <AkunIbu key={cek.id_ibu} ibu={cek} onCancel={() => setCek(null)} onDone={(u) => { setMsg({ ok: `Akun ${cek.nama} dibuat dengan username ${u}.` }); setCek(null); }} />}
    <div className="filters"><label className="grow">Cari Ibu<input type="search" placeholder="Cari nama atau NIK…" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
    <div className="tbl"><table className="resp"><thead><tr><th>Nama</th><th>NIK</th><th>No. HP</th><th>Alamat</th><th className="r">Aksi</th></tr></thead>
      <tbody>{(rows || []).map((r) => <tr key={r.id_ibu}><td data-label="Nama"><b>{r.nama}</b></td><td data-label="NIK">{r.nik}</td><td data-label="No. HP">{r.no_hp || "-"}</td>
        <td data-label="Alamat">{r.alamat || "-"}</td>
        <td data-label="Aksi" className="r"><button className="btn out sm" onClick={() => { setCek(r); setMsg(null); }}>Buat akun</button></td></tr>)}</tbody></table></div>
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
  return (<div className="card form mt"><h2>Tambah akun petugas (khusus admin)</h2>
    <Note m={msg} />
    <div className="cols2">
      <label>Nama petugas<input value={f.nama_petugas} onChange={(e) => setF({ ...f, nama_petugas: e.target.value })} /></label>
      <label>Jabatan<select value={f.jabatan} onChange={(e) => setF({ ...f, jabatan: e.target.value })}><option value="kader">Kader</option><option value="bidan">Bidan</option><option value="ahli_gizi">Ahli gizi</option></select></label>
      <label>No. HP (opsional)<input inputMode="tel" value={f.no_hp} onChange={(e) => setF({ ...f, no_hp: e.target.value })} /></label>
      <label>Username<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.trim() })} /></label>
      <label>Password (min. 6 karakter)<input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
    </div>
    <div className="btns"><button className="btn" disabled={!f.username || !f.password || !f.nama_petugas} onClick={add}>Buat akun petugas</button></div></div>);
}


const NAV = [
  ["dashboard", "Dashboard", "▦"],
  ["catat", "Kehadiran", "◷"],
  ["anak", "Daftar Anak", "♧"],
  ["rekap", "Rekap Bulanan", "▤"],
  ["jadwal", "Jadwal", "▣"],
  ["ibu", "Data Ibu", "♙"]
];

export default function Kader({ route, pos, user, logout }) {
  const sub = route.split("/")[2] || "dashboard";
  const Page = { catat: Catat, anak: DaftarAnak, rekap: Rekap, jadwal: Kelola, ibu: DataIbu }[sub] || Ringkas;
  return (<div className="portal">
    <aside className="side noprint">
      <a className="logo" href="#/"><img src="/img/logo.png" alt="" /><span>PosTumbuh<small>Portal Kader</small></span></a>
      
<nav aria-label="Menu portal kader">
  <a href="#/">Beranda</a>
  {NAV.map(([k, l, icon]) => (
    <a
      key={k}
      href={"#/kader/" + k}
      className={sub === k ? "on" : ""}
      aria-current={sub === k ? "page" : undefined}
    >
      <span className="nav-icon">{icon}</span>
      {l}
    </a>
  ))}
</nav>
      <div className="who"><b>{user.nama || user.username}</b><span>{user.jabatan || user.peran}</span><a href="#/" onClick={(e) => { e.preventDefault(); logout(); }}>Keluar</a></div>
    </aside>
    <main className="main"><Page pos={pos} user={user} /></main>
  </div>);
}
