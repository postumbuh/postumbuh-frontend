import { api } from "./api.js";
const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
// [nama field dari backend, nomor kolom di template]: J = 10 ... AI = 35
const KOL = [["s", 10], ["k", 11], ["d", 12], ["n", 13], ["bgm", 14], ["vita", 15], ["kms_baru", 16], ["fe1", 17], ["fe2", 18], ["pmt", 19], ["bcg", 20],
  ["dpt1", 21], ["dpt2", 22], ["dpt3", 23], ["polio1", 24], ["polio2", 25], ["polio3", 26], ["polio4", 27], ["campak", 28],
  ["hep1", 29], ["hep2", 30], ["hep3", 31], ["diare", 34], ["oralit", 35]];
const CATATAN = ["Dibuat otomatis oleh PosTumbuh. Catatan pengisian:",
  "- K (punya KMS) = balita yang pernah ditimbang; BGM = berat menurut umur di bawah -3 SD; KMS baru = balita pertama kali ditimbang pada bulan itu.",
  "- Hepatitis B I-III diambil dari imunisasi DPT-HB-Hib; Polio I-IV dari polio tetes (OPV); Campak dari Campak-Rubella dosis 1.",
  "- Ibu hamil, ibu menyusui, peserta KB, dan TT tidak dicatat aplikasi, jadi dikosongkan (isi manual bila perlu).",
  "- Bulan tanpa kegiatan posyandu dibiarkan kosong."];

// Mengisi sheet 'Format 7' dari template. res = hasil GET /rekap/format7
export function isiFormat7(ws, { tahun, posyandu, data }) {
  [posyandu?.nama, posyandu?.desa, posyandu?.kecamatan, posyandu?.kabupaten].forEach((v, i) => { ws.getCell(3 + i, 5).value = v ?? null; });
  ws.getCell(7, 1).value = "Tahun " + tahun;
  for (let r = 12; r <= 23; r++) for (let c = 2; c <= 36; c++) ws.getCell(r, c).value = null; // hapus baris contoh
  data.forEach((m) => {
    if (!m.ada) return;
    const r = 11 + m.bulan;
    ws.getCell(r, 2).value = BLN[m.bulan - 1];
    KOL.forEach(([k, c]) => { ws.getCell(r, c).value = m[k] ?? 0; });
  });
  CATATAN.forEach((t, i) => { ws.getCell(29 + i, 1).value = t; });
}

export async function unduhFormat7(tahun) {
  const [res, tpl] = await Promise.all([api.get("/rekap/format7?tahun=" + tahun), fetch("/format7-template.xlsx")]);
  if (!tpl.ok) throw new Error("File template Format 7 tidak ditemukan di folder public.");
  const { default: ExcelJS } = await import("exceljs"); // dimuat hanya saat tombol ditekan
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await tpl.arrayBuffer());
  isiFormat7(wb.getWorksheet("Format 7"), { ...res, tahun });
  wb.calcProperties.fullCalcOnLoad = true; // Indikator SKDN dihitung ulang saat dibuka
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  a.download = `format7-posyandu-${tahun}.xlsx`; a.click();
}
