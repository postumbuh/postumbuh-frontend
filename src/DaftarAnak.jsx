import { useState, useEffect, useRef } from "react";
import { api } from "./api.js";
import { useLoad, short, fmt } from "./util.js";
import { Head, Note } from "./Periksa.jsx";

const css = `dialog.dlg{border:0;border-radius:14px;padding:0;width:min(720px,94vw);max-height:90vh;color:var(--tx)}
dialog.dlg::backdrop{background:rgba(0,0,0,.4)}
.dlg .body{padding:24px;overflow:auto;max-height:calc(90vh - 8px)}
.dlg fieldset{border:1px solid var(--bd);border-radius:10px;padding:4px 18px 18px;margin:16px 0;background:var(--bg)}
.dlg legend{font-weight:700;padding:0 6px}
.dlg .head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}`;
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null));
const dec = (e) => e.target.value.replace(",", ".");
const M0 = { nik: "", nama: "", tanggal_lahir: "", no_hp: "", alamat: "", nama_ayah: "", nik_ayah: "" };
const K0 = { nama: "", nik: "", tempat_lahir: "", tanggal_lahir: "", jenis_kelamin: "L", punya_buku_kia: "true", berat_lahir: "" };
const JK = { L: "Laki-laki", P: "Perempuan" };

// Popup pendaftaran (edit = baris anak yang diubah; tanpa edit = daftar baru beserta data ibu)
function Formulir({ edit, onDone, onCancel }) {
  const ref = useRef(null);
  const [m, setM] = useState(M0);
  const [k, setK] = useState(edit ? { nama: edit.nama, nik: edit.nik || "", tempat_lahir: edit.tempat_lahir || "", tanggal_lahir: edit.tanggal_lahir, jenis_kelamin: edit.jenis_kelamin, punya_buku_kia: String(edit.punya_buku_kia), berat_lahir: edit.berat_lahir ?? "" } : K0);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { ref.current.showModal(); }, []);
  const save = async () => {
    setErr("");
    try {
      if (!k.nama.trim() || !k.tanggal_lahir) throw new Error("Isi nama anak dan tanggal lahir anak.");
      if (k.nik && !/^\d{16}$/.test(k.nik)) throw new Error("NIK anak harus 16 digit angka.");
      const bb = k.berat_lahir === "" ? null : Number(k.berat_lahir);
      if (bb != null && !(bb > 0 && bb < 10)) throw new Error("Berat lahir tidak wajar. Isi dalam kg, contoh 3.1.");
      let id_ibu = edit?.id_ibu;
      if (!edit) {
        if (!/^\d{16}$/.test(m.nik)) throw new Error("NIK ibu harus 16 digit angka.");
        if (!m.nama.trim() || !m.tanggal_lahir) throw new Error("Isi nama dan tanggal lahir ibu.");
        if (m.nik_ayah && !/^\d{16}$/.test(m.nik_ayah)) throw new Error("NIK ayah harus 16 digit angka.");
      }
      setBusy(true);
      if (!edit) { // NIK ibu sudah terdaftar -> pakai data ibu yang ada
        const ada = (await api.get("/ibu?limit=5&q=" + m.nik)).data.find((x) => x.nik === m.nik);
        id_ibu = ada ? ada.id_ibu : (await api.post("/ibu", clean(m))).data.id_ibu;
      }
      const body = { ...clean({ nama: k.nama.trim(), nik: k.nik, tempat_lahir: k.tempat_lahir, tanggal_lahir: k.tanggal_lahir, jenis_kelamin: k.jenis_kelamin, berat_lahir: bb }), punya_buku_kia: k.punya_buku_kia === "true" };
      await (edit ? api.put("/balita/" + edit.id_anak, body) : api.post("/balita", { ...body, id_ibu }));
      onDone(edit ? `Data ${k.nama} diperbarui.` : `${k.nama} berhasil didaftarkan.`);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  const fm = (k2, lbl, type = "text", ph = "", mode) => <label>{lbl}<input type={type} inputMode={mode} placeholder={ph} value={m[k2]} onChange={(e) => setM({ ...m, [k2]: e.target.value })} /></label>;
  const fk = (k2, lbl, type = "text", ph = "", mode) => <label>{lbl}<input type={type} inputMode={mode} placeholder={ph} value={k[k2]} onChange={(e) => setK({ ...k, [k2]: k2 === "berat_lahir" ? dec(e) : e.target.value })} /></label>;
  return (<dialog ref={ref} className="dlg" onClose={onCancel}><div className="body form">
    <style>{css}</style>
    <div className="head"><div><h2>{edit ? "Edit Data Anak" : "Pendaftaran Ibu & Anak"}</h2><p className="sub">{edit ? `Ibu: ${edit.nama_ibu}` : "Isi data ibu/orang tua terlebih dahulu, lalu lanjutkan data anak."}</p></div>
      <button className="btn out sm" onClick={onCancel} aria-label="Tutup">X</button></div>
    {!edit && <fieldset><legend>1. Data Ibu / Orang Tua</legend>
      <div className="cols2">{fm("nik", "NIK Ibu *", "text", "16 digit NIK Ibu", "numeric")}{fm("nama", "Nama Ibu *", "text", "Contoh: Ibu Dewi Lestari")}
        {fm("tanggal_lahir", "Tanggal Lahir Ibu *", "date")}{fm("no_hp", "Nomor HP", "tel", "Contoh: 081234567890", "tel")}
        {fm("nama_ayah", "Nama Ayah (opsional)", "text", "Contoh: Bapak Hendra Wijaya")}{fm("nik_ayah", "NIK Ayah (opsional)", "text", "16 digit NIK Ayah", "numeric")}</div>
      {fm("alamat", "Alamat", "text", "Contoh: Jl. Melati No. 12, RT 02 / RW 04")}
      <label>Posyandu<select disabled><option>Posyandu Melati</option></select></label>
      <p className="small mt">Kalau NIK ibu sudah terdaftar, anak otomatis ditambahkan ke ibu tersebut.</p></fieldset>}
    <fieldset><legend>{edit ? "Data Anak" : "2. Data Anak"}</legend>
      <div className="cols2">{fk("nama", "Nama Anak *", "text", "Contoh: Zahra Amelia")}{fk("nik", "NIK Anak (16 digit, opsional)", "text", "unik jika diisi", "numeric")}
        {fk("tempat_lahir", "Tempat Lahir", "text", "Contoh: Bandung")}{fk("tanggal_lahir", "Tanggal Lahir *", "date")}
        <label>Jenis Kelamin<select value={k.jenis_kelamin} onChange={(e) => setK({ ...k, jenis_kelamin: e.target.value })}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label>
        <label>Kepemilikan Buku KIA<select value={k.punya_buku_kia} onChange={(e) => setK({ ...k, punya_buku_kia: e.target.value })}><option value="true">Ya</option><option value="false">Tidak</option></select></label></div>
      {fk("berat_lahir", "Berat Badan Lahir (kg)", "text", "Contoh: 3.1", "decimal")}</fieldset>
    {err && <p className="note err" role="alert">{err}</p>}
    <div className="btns end"><button className="btn out" onClick={onCancel}>Batal</button><button className="btn" disabled={busy} onClick={save}>{busy ? "Menyimpan…" : "Simpan"}</button></div>
  </div></dialog>);
}

export default function DaftarAnak() {
  const [q, setQ] = useState("");
  const [d, load, err] = useLoad(() => api.get("/balita?limit=100&q=" + encodeURIComponent(q.trim())), [q]);
  const [f, setF] = useState(null), [msg, setMsg] = useState(null);
  const rows = d?.data || [];
  const del = async (r) => {
    if (!confirm(`Hapus ${r.nama}? Semua data pemeriksaan, kehadiran, imunisasi, dan layanan anak ini ikut terhapus dan tidak bisa dikembalikan.`)) return;
    try { await api.del("/balita/" + r.id_anak); setMsg({ ok: `Data ${r.nama} dihapus.` }); load(); }
    catch (e) { setMsg({ err: e.status === 403 ? "Hanya admin yang boleh menghapus data anak." : e.message }); }
  };
  return (<>
    <Head title="Daftar Anak dan Data Orang Tua" sub="Menampilkan daftar anak yang sudah terdaftar. Klik tombol Daftarkan Anak untuk mengisi data ibu dan anak.">
      <button className="btn" onClick={() => { setF({}); setMsg(null); }}>Daftarkan Anak</button>
    </Head>
    <Note m={err ? { err } : msg} />
    {f && <Formulir edit={f.id_anak ? f : null} onCancel={() => setF(null)} onDone={(ok) => { setF(null); setMsg({ ok }); load(); }} />}
    <div className="sec mt"><h2>Daftar Anak Terdaftar</h2><span className="small">{d ? `${d.total} anak terdaftar` : "Memuat…"}</span></div>
    <div className="filters"><label className="grow">Cari anak atau ibu<input type="search" placeholder="Ketik nama anak atau ibu…" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
    {rows.length > 0 && <div className="tbl"><table className="resp"><thead><tr><th>ID Ibu</th><th>Nama Anak</th><th>Jenis Kelamin</th><th>Tanggal Lahir</th><th>Nama Ibu</th><th>Buku KIA</th><th>BB Lahir</th><th className="r">Aksi</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id_anak}>
        <td data-label="ID Ibu"><span className="tag">IBU-{String(r.id_ibu).padStart(3, "0")}</span></td><td data-label="Nama anak"><b>{r.nama}</b></td>
        <td data-label="Jenis kelamin">{JK[r.jenis_kelamin]}</td><td data-label="Tanggal lahir">{short(r.tanggal_lahir)}</td><td data-label="Nama ibu">Ibu {r.nama_ibu}</td>
        <td data-label="Buku KIA"><span className={"tag" + (r.punya_buku_kia ? " green" : "")}>{r.punya_buku_kia ? "Ya" : "Tidak"}</span></td>
        <td data-label="BB lahir">{r.berat_lahir ? `${fmt(r.berat_lahir)} kg` : "-"}</td>
        <td data-label="Aksi" className="r act"><button className="btn out sm" onClick={() => { setF(r); setMsg(null); }}>Edit</button><button className="btn danger sm" onClick={() => del(r)}>Hapus</button></td>
      </tr>)}</tbody></table></div>}
    {d && !rows.length && <p className="sub">{q.trim() ? "Nama tidak ditemukan." : "Belum ada anak terdaftar."}</p>}
  </>);
}
