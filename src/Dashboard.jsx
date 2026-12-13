
import { useState } from "react";
import { api, toSch, GIZI, num } from "./api.js";
import { ageMonths, fmtAge, status } from "./anthro.js";
import { useLoad, short, dayDiff } from "./util.js";

const SAY = {
  baik: "Berat badan anak sesuai untuk umurnya. Pertahankan pola makan dan timbang rutin.",
  kurang: "Berat badan anak sedikit di bawah yang diharapkan. Perbaiki asupan makan dan pantau tiap bulan.",
  buruk: "Berat badan anak jauh di bawah yang diharapkan. Segera konsultasikan ke kader/Puskesmas.",
  lebih: "Berat badan anak di atas rata-rata untuk umurnya. Jaga pola makan dan pantau tiap bulan.",
};

export default function Dashboard({ pos }) {
  const [data, , err] = useLoad(
    () => api.get("/ibu/saya").then((d) => d.data),
    []
  );

  const [sel, setSel] = useState(0);
  const [pop, setPop] = useState(false);

  if (err) return <p className="note err">{err}</p>;
  if (!data) return <p className="sub" style={{ padding: 40 }}>Memuat…</p>;

  const ibu = data.ibu;
  const children = data.anak || [];
  const sch = (data.jadwal_mendatang || []).map(toSch);
  const nx = sch[0];
  const d = nx ? dayDiff(nx.date) : null;

  const c = children[sel] || children[0];

  const kg = num(c?.berat_badan);
  const cm = num(c?.tinggi_badan);

  const g = c?.status_gizi
    ? { ...GIZI[c.status_gizi], say: SAY[c.status_gizi] }
    : null;

  const st = g || (
    c && kg
      ? { ...status(c.jenis_kelamin, ageMonths(c.tanggal_lahir, c.tanggal_timbang), kg),
          say: "Pantau pertumbuhan anak secara rutin di posyandu." }
      : null
  );

  const head = (
    <div className="head" style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <img src="/img/logo.png" alt="" style={{ height: 48 }} />
      <div>
        <h2 style={{ margin: 0 }}>Dashboard Ibu</h2>
        <p className="sub" style={{ margin: 0 }}>
          Selamat datang kembali, Bu {ibu.nama?.split(" ")[0]}.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {head}

      {nx && d <= 1 && (
        <div className="remind" role="status">
          <b>Pengingat:</b> {nx.title} {d === 0 ? "HARI INI" : "BESOK"},
          {" "}{nx.time} WIB di {nx.place || pos.location}.
          {nx.note ? ` Info: ${nx.note}` : ""}
        </div>
      )}

      {children.length > 1 && (
        <div className="tabs">
          {children.map((k, i) => (
            <button
              key={k.id_anak}
              className={"tab" + (i === sel ? " on" : "")}
              onClick={() => {
                setSel(i);
                setPop(false);
              }}
            >
              {k.nama}
            </button>
          ))}
        </div>
      )}

      <div className="dash">
        <aside className="card prof">
          <img className="illus" src="/img/ilustrasi-anak.jpg" alt="" />
          <h3 style={{ color: "var(--g-d)" }}>{ibu.nama}</h3>
          <p>{pos.name} · {pos.location}</p>

          <div style={{ marginTop: 14, textAlign: "left" }}>
            <div className="row">
              <span>NIK</span><b>{ibu.nik || "-"}</b>
            </div>

            {ibu.no_hp && (
              <div className="row">
                <span>No. HP</span><b>{ibu.no_hp}</b>
              </div>
            )}

            <div className="row">
              <span>Jumlah Anak</span><b>{children.length}</b>
            </div>
          </div>
        </aside>

        <div>
          {!c ? (
            <p>Belum ada data anak yang terdaftar. Hubungi petugas posyandu.</p>
          ) : (
            <>
              <div className="stats">
                <div className="stat">
                  <small>Umur Anak</small>
                  <b>{fmtAge(ageMonths(c.tanggal_lahir))}</b>
                </div>

                <div className="stat">
                  <small>Berat Terakhir</small>
                  <b>{kg !== null ? `${kg} kg` : "-"}</b>
                </div>

                <div className="stat">
                  <small>Tinggi Terakhir</small>
                  <b>{cm !== null ? `${cm} cm` : "-"}</b>
                </div>

                <div className="stat">
                  <small>Posyandu Berikut</small>
                  <b>{nx ? short(nx.date).slice(0, -5) : "-"}</b>
                </div>
              </div>

              <div className="card">
                <h3 style={{ marginTop: 0 }}>
                  Pertumbuhan {c.nama.split(" ")[0]} ({fmtAge(ageMonths(c.tanggal_lahir))})
                </h3>

                {c.tanggal_timbang ? (
                  <>
                    <p>
                      Penimbangan terakhir: {short(c.tanggal_timbang)}
                      {" · "}BB {kg ?? "-"} kg
                      {cm !== null ? ` · TB ${cm} cm` : ""}
                    </p>

                    {st && (
                      <>
                        <button
                          className={"tag " + st.tone}
                          onClick={() => setPop(!pop)}
                        >
                          Status: {st.label} · {pop ? "Tutup" : "Penjelasan"}
                        </button>

                        {pop && <p className="status-say">{st.say}</p>}
                      </>
                    )}
                  </>
                ) : (
                  <p>Belum ada riwayat penimbangan.</p>
                )}

                <p className="small mt">
                  Data yang ditampilkan merupakan hasil penimbangan terakhir
                  yang tersedia dari sistem.
                </p>
              </div>
            </>
          )}

          <div className="card mt">
            <h3 style={{ marginTop: 0 }}>Riwayat Pemeriksaan Ibu</h3>
            <p>
              Informasi pemeriksaan ibu belum tersedia melalui layanan
              dashboard saat ini. Silakan tanyakan kepada petugas posyandu.
            </p>
          </div>

          <div className="card mt">
            <h3 style={{ marginTop: 0 }}>Jadwal Mendatang</h3>

            {sch.length ? (
              sch.map((x) => (
                <div className="row" key={x.id}>
                  <span>{short(x.date)}</span>
                  <span>
                    {x.title} · {x.time} WIB · {x.place || pos.location}
                  </span>
                </div>
              ))
            ) : (
              <p>Belum ada jadwal mendatang.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
