// Acuan pertumbuhan diambil dari backend (/standar-who, tabel WHO/Permenkes 2/2020); file ini hanya menghitung.
export const today = () => new Date().toISOString().slice(0, 10);
export const ageMonths = (dob, on = today()) => {
  const a = new Date(dob), b = new Date(on);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) m--;
  return Math.max(m, 0);
};
export const fmtAge = (m) => `${m} bulan`;
// Perkiraan z-score dari baris standar (dua sisi median memakai jarak 1 SD masing-masing)
export const zScore = (w, v) => (w && v > 0 ? (v >= w.median ? (v - w.median) / (w.sd_plus1 - w.median) : (v - w.median) / (w.median - w.sd_min1)) : null);
// Status gizi BB/TB (Permenkes 2/2020), dipetakan ke kategori status_gizi backend: buruk | kurang | baik | lebih
export const giziWho = (w, kg) => (!w || !(kg > 0) ? null : kg < w.sd_min3 ? "buruk" : kg < w.sd_min2 ? "kurang" : kg > w.sd_plus2 ? "lebih" : "baik");
export const drastic = (prev, kg) => !!prev && (kg < prev.kg * 0.9 || kg > prev.kg * 1.25);
// who = data /standar-who/anak (boleh null bila backend belum punya tabelnya)
export function anomaly(who, prev, kg, cm) {
  const w = [], b = who?.bbu;
  if (b && (kg < b.sd_min3 * 0.8 || kg > b.sd_plus3 * 1.2)) w.push("Berat badan tampak tidak wajar untuk umur anak. Mohon cek ulang timbangan.");
  if (cm && (cm < 40 || cm > 125)) w.push("Tinggi/panjang badan di luar rentang wajar balita (40–125 cm).");
  if (drastic(prev, kg)) w.push(`Berat berubah drastis dari ${prev.kg} kg pada pengukuran sebelumnya. Periksa ulang ukuran.`);
  return w;
}
