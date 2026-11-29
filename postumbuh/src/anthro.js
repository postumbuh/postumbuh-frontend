// PROTOTIPE: tabel BB/U di bawah adalah perkiraan [median, -2SD, -3SD] (kg), diinterpolasi linear.
// WAJIB diganti tabel resmi Permenkes No. 2 Tahun 2020 sebelum dipakai nyata.
const AGES = [0,1,2,3,4,5,6,7,8,9,10,11,12,18,24,36,48,60];
const T = {
  L: [[3.3,2.5,2.1],[4.5,3.4,2.9],[5.6,4.3,3.8],[6.4,5.0,4.4],[7.0,5.6,4.9],[7.5,6.0,5.3],[7.9,6.4,5.7],[8.3,6.7,5.9],[8.6,6.9,6.2],[8.9,7.1,6.4],[9.2,7.4,6.6],[9.4,7.6,6.8],[9.6,7.7,6.9],[10.9,8.8,7.9],[12.2,9.7,8.6],[14.3,11.3,10.0],[16.3,12.7,11.2],[18.3,14.1,12.4]],
  P: [[3.2,2.4,2.0],[4.2,3.2,2.7],[5.1,3.9,3.4],[5.8,4.5,4.0],[6.4,5.0,4.4],[6.9,5.4,4.8],[7.3,5.7,5.1],[7.6,6.0,5.3],[7.9,6.3,5.6],[8.2,6.5,5.8],[8.5,6.7,5.9],[8.7,6.9,6.1],[8.9,7.0,6.2],[10.2,8.1,7.2],[11.5,9.0,8.2],[13.9,10.8,9.6],[15.9,12.3,10.8],[17.9,13.7,12.0]],
};
const mk = ([med, d2, d3]) => ({ med, d2, d3, p1: med * 1.12 });
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const today = () => iso(new Date()); // tanggal lokal perangkat
export const ageMonths = (dob, on = today()) => {
  const a = new Date(dob), b = new Date(on);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) m--;
  return Math.max(m, 0);
};
export const fmtAge = (m) => (m < 24 ? `${m} bln` : `${Math.floor(m / 12)} th ${m % 12} bln`);
export function ref(sex, m) {
  const t = T[sex], i = AGES.filter((a) => a <= m).length - 1;
  if (i >= AGES.length - 1) return mk(t[AGES.length - 1]);
  const f = (m - AGES[i]) / (AGES[i + 1] - AGES[i]);
  return mk(t[i].map((v, k) => v + (t[i + 1][k] - v) * f));
}
export function status(sex, m, kg) {
  const r = ref(sex, m);
  if (kg < r.d3) return { k: "sangat", tone: "red", label: "Berat badan sangat kurang", say: "Berat badan anak jauh di bawah yang diharapkan untuk umurnya. Segera konsultasikan ke kader/Puskesmas." };
  if (kg < r.d2) return { k: "kurang", tone: "orange", label: "Berat badan kurang", say: "Berat badan anak sedikit di bawah yang diharapkan. Perbaiki asupan makan dan pantau tiap bulan." };
  if (kg > r.p1) return { k: "lebih", tone: "yellow", label: "Berisiko berat badan lebih", say: "Berat badan anak di atas rata-rata untuk umurnya. Jaga pola makan dan pantau tiap bulan." };
  return { k: "normal", tone: "green", label: "Berat badan normal", say: "Berat badan anak sesuai untuk umurnya. Pertahankan pola makan dan timbang rutin." };
}
export const drastic = (prev, kg) => !!prev && (kg < prev.kg * 0.9 || kg > prev.kg * 1.25);
export function anomaly(child, prev, m, kg, cm) {
  const w = [], r = ref(child.sex, m);
  if (kg < r.med * 0.5 || kg > r.med * 1.6) w.push("Berat badan tampak tidak wajar untuk umur anak. Mohon cek ulang timbangan.");
  if (cm && (cm < 40 || cm > 125)) w.push("Tinggi/panjang badan di luar rentang wajar balita (40–125 cm).");
  if (drastic(prev, kg)) w.push(`Berat berubah drastis dari ${prev.kg} kg pada pengukuran sebelumnya. Periksa ulang ukuran.`);
  return w;
}
