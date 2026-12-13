import { fmt } from "./util.js";
// Grafik KMS: pita WHO (dari /standar-who/kurva) + titik berat anak. band: [{acuan, sd_min3, sd_min2, median, sd_plus2, sd_plus3}], pts: [{m, kg}]
const T = 16, B = 32;
export default function Kms({ band, pts, label }) {
  // Di HP kanvas digambar lebih sempit agar teks tetap terbaca setelah diperkecil.
  // shortcut: dicek sekali saat render, tidak mengikuti rotasi/resize; pakai listener matchMedia bila perlu
  const narrow = typeof matchMedia === "function" && matchMedia("(max-width: 640px)").matches;
  const W = narrow ? 360 : 640, H = narrow ? 280 : 260, L = narrow ? 40 : 48, R = narrow ? 20 : 28;
  if (!band?.length) return <p className="small">Grafik belum tersedia (tabel standar WHO belum ada di server).</p>;
  const m0 = band[0].acuan, m1 = band[band.length - 1].acuan;
  const vals = [...band.flatMap((b) => [b.sd_min3, b.sd_plus3]), ...pts.map((p) => p.kg)];
  const lo = Math.floor(Math.min(...vals)) - 1, hi = Math.ceil(Math.max(...vals)) + 1;
  const x = (m) => L + ((m - m0) / Math.max(m1 - m0, 1)) * (W - L - R), y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const area = (a, b) => band.map((r) => `${x(r.acuan)},${y(r[a])}`).concat([...band].reverse().map((r) => `${x(r.acuan)},${y(r[b])}`)).join(" ");
  const step = Math.max(1, Math.round((hi - lo) / 4));
  const ticks = []; for (let v = lo + 1; v < hi; v += step) ticks.push(v);
  const every = Math.ceil(band.length / (narrow ? 5 : 12)); // label bulan dijarangkan bila rentangnya panjang
  const p = pts.filter((q) => q.m >= m0 && q.m <= m1 && q.kg > 0).sort((a, b) => a.m - b.m);
  return (
    <svg className="kms" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <polygon points={area("sd_plus2", "sd_plus3")} className="k-over" />
      <polygon points={area("sd_min2", "sd_plus2")} className="k-ok" />
      <polygon points={area("sd_min3", "sd_min2")} className="k-low" />
      {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="k-grid" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v} kg</text></g>)}
      <polyline points={band.map((r) => `${x(r.acuan)},${y(r.median)}`).join(" ")} className="k-med" />
      {band.filter((r, i) => i % every === 0).map((r) => <text key={r.acuan} x={x(r.acuan)} y={H - 10} textAnchor="middle">{r.acuan} bln</text>)}
      {p.length > 1 && <polyline points={p.map((q) => `${x(q.m)},${y(q.kg)}`).join(" ")} className="k-line" />}
      {p.map((q, i) => <g key={q.m}><circle cx={x(q.m)} cy={y(q.kg)} r={i === p.length - 1 ? 6 : 4.5} className={i === p.length - 1 ? "k-now" : "k-pt"} />
        {(i === p.length - 1 || p.length <= (narrow ? 4 : 8)) && <text x={x(q.m)} y={y(q.kg) - 12} textAnchor="middle" className="k-val">{fmt(q.kg)} kg</text>}</g>)}
    </svg>
  );
}
