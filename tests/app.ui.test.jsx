// Tes UI: render <App/> (jsdom) dengan backend tiruan yang meniru bentuk respons postumbuh-backend
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import App from "../src/App.jsx";

const iso = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().slice(0, 10); };
const USERS = {
  admin: { pw: "password123", user: { id_akun: 1, username: "admin", peran: "admin", id_petugas: 1, nama: "Siti Rahmawati", jabatan: "admin" } },
  "ibu.sari": { pw: "ibu12345", user: { id_akun: 9, username: "ibu.sari", peran: "ibu", id_petugas: null, id_ibu: 1, nama: "Sari Wulandari", jabatan: null, wajib_ganti_password: false } },
  "ibu.baru": { pw: "sementara", user: { id_akun: 10, username: "ibu.baru", peran: "ibu", id_petugas: null, id_ibu: 1, nama: "Sari Wulandari", jabatan: null, wajib_ganti_password: true } },
};
const JADWAL = [{ id_jadwal: 1, nama_kegiatan: "Posyandu Balita", tanggal: iso(0), jam_mulai: "08:00:00", jam_selesai: "11:00:00", lokasi: "Balai RW 05", keterangan: null }];
const ANAK = { id_anak: 1, id_ibu: 1, nama: "Aisyah Putri", jenis_kelamin: "P", tanggal_lahir: iso(-500), berat_lahir: "3.10", nama_ibu: "Sari Wulandari", usia_bulan: 16 };
let calls = [], existing = false, hadir = false;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
globalThis.fetch = async (url, init = {}) => {
  const method = init.method || "GET", body = init.body ? JSON.parse(init.body) : null;
  const auth = init.headers?.Authorization;
  const p = url.replace(/^\/api/, "");
  calls.push({ method, p, body });
  if (p === "/auth/login") {
    const u = USERS[body.username];
    return u && u.pw === body.password ? json(200, { status: "success", token: "tok-" + body.username, user: u.user }) : json(401, { status: "error", message: "Username atau kata sandi salah" });
  }
  if (!auth) return json(401, { status: "error", message: "Token tidak ditemukan" });
  const who = USERS[auth.replace("Bearer tok-", "")]?.user;
  if (p === "/auth/me") return json(200, { status: "success", data: who });
  if (p === "/jadwal/1/kehadiran") { const h = hadir || existing; return json(200, { status: "success", ringkasan: { total: 1, hadir: +h, diperiksa: +existing, tidak_hadir: +!h }, data: [{ id_anak: 1, nama: ANAK.nama, tanggal_lahir: ANAK.tanggal_lahir, jenis_kelamin: "P", nama_ibu: ANAK.nama_ibu, hadir: h, diperiksa: existing, berat_badan: null, tinggi_badan: null, status_gizi: null }] }); }
  if (p === "/kehadiran" && method === "POST") { hadir = true; return json(201, { status: "success", data: { id_kehadiran: 1 } }); }
  if (p === "/balita/1") return json(200, { status: "success", data: ANAK });
  if (p.startsWith("/jadwal")) return json(200, { status: "success", data: JADWAL });
  if (p === "/auth/ganti-password") return body.password_lama === USERS[who.username].pw ? json(200, { status: "success", message: "Kata sandi diubah" }) : json(401, { status: "error", message: "Kata sandi lama salah" });
  if (p === "/auth/register") return json(201, { status: "success", data: { id_akun: 11, username: body.username, peran: body.peran } });
  if (p === "/layanan") return json(200, { status: "success", data: [{ id_layanan: 1, kode: "VITA", nama_layanan: "Vitamin A", jenis: "layanan" }] });
  if (p === "/layanan/riwayat") return json(201, { status: "success", data: { id_riwayat_layanan: 1 } });
  if (p.startsWith("/notifikasi?")) return json(200, { status: "success", page: 1, limit: 5, total: 1, belum_dibaca: 1, data: [{ id_notifikasi: 1, judul: "Posyandu Balita", isi: "Datang ya Bu", dibaca: false, dikirim_pada: iso(-1) + "T02:00:00.000Z" }] });
  if (p === "/imunisasi") return json(200, { status: "success", data: [{ id_imunisasi: 1, nama_imunisasi: "BCG", keterangan: null }] });
  if (p.startsWith("/balita?")) return json(200, { status: "success", page: 1, limit: 20, total: 1, data: [ANAK] });
  if (p === "/balita/1/riwayat") return json(200, { status: "success", data: { penimbangan: [{ tanggal: iso(-30), berat_badan: "9.20", tinggi_badan: "78.0", lingkar_kepala: null, status_gizi: "baik", catatan: null }], imunisasi: [] } });
  if (p === "/pemeriksaan-anak" && method === "POST") return existing ? json(409, { status: "error", message: "Data sudah ada (duplikat)" }) : json(201, { status: "success", usia_bulan: 16, data: { id_periksa: 5, status_gizi: "baik" } });
  if (p.startsWith("/pemeriksaan-anak?")) return json(200, { status: "success", data: [{ id_periksa: 5 }] });
  if (p === "/pemeriksaan-anak/5" && method === "PUT") return json(200, { status: "success", usia_bulan: 16, data: { id_periksa: 5, status_gizi: "baik" } });
  if (p.startsWith("/ibu?")) return json(200, { status: "success", page: 1, limit: 100, data: [{ id_ibu: 1, nik: "3275010101900001", nama: "Sari Wulandari", no_hp: "081234567890", alamat: "Jl. Melati" }] });
  if (p === "/ibu/saya") return who.peran === "ibu"
    ? json(200, { status: "success", data: { ibu: { id_ibu: 1, nik: "3275010101900001", nama: "Sari Wulandari", no_hp: "081234567890" }, anak: [{ ...ANAK, tanggal_timbang: iso(-30), berat_badan: "9.20", tinggi_badan: "78.0", status_gizi: "baik" }, { ...ANAK, id_anak: 2, nama: "Raka Pratama", jenis_kelamin: "L", tanggal_timbang: null, berat_badan: null, tinggi_badan: null, status_gizi: null }], jadwal_mendatang: JADWAL } })
    : json(403, { status: "error", message: "Akses ditolak untuk peran ini" });
  return json(404, { status: "error", message: "Endpoint tidak ditemukan" });
};
window.scrollTo = () => {};
beforeEach(() => { calls = []; existing = false; hadir = false; localStorage.clear(); location.hash = "#/"; });
afterEach(() => cleanup());
const T = { timeout: 8000 };
const find = (t, o) => screen.findByText(t, o, T);
const portal = () => screen.findByRole("heading", { name: /Selamat Datang/ }, T);

async function login(u, pw) {
  location.hash = "#/login";
  fireEvent.change(await screen.findByLabelText("Username", {}, T), { target: { value: u } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: pw } });
  fireEvent.click(screen.getByRole("button", { name: "Masuk" }));
}
// Setelah masuk pengguna mendarat di Beranda; tombol hero membuka portal/beranda ibu
const enter = async () => fireEvent.click(await screen.findByRole("link", { name: /^Buka (Dashboard Kader|Beranda Ibu)$/ }, T));
async function catat(kg, force) {
  location.hash = "#/kader/catat";
  fireEvent.change(await screen.findByPlaceholderText("Ketik nama lengkap balita…", {}, T), { target: { value: "aisyah" } });
  await find("Aisyah Putri");
  if (!hadir) fireEvent.click(await screen.findByRole("button", { name: "Tandai Hadir" }, T));
  fireEvent.click(await screen.findByRole("button", { name: /Input Pemeriksaan|Perbarui Data/ }, T));
  fireEvent.change(await screen.findByLabelText(/^Berat Badan/, {}, T), { target: { value: kg } });
  fireEvent.change(screen.getByLabelText(/^Tinggi \/ Panjang/), { target: { value: "79" } });
  fireEvent.click(screen.getByRole("button", { name: "Lanjut ke Vitamin dan Imunisasi" }));
  if (force) { await find(/berubah drastis/); fireEvent.click(screen.getByRole("button", { name: "Tetap lanjut" })); }
  fireEvent.click(await screen.findByLabelText("Vitamin A", {}, T));
  fireEvent.click(screen.getByRole("button", { name: "Lanjut ke Ringkasan" }));
  fireEvent.click(await screen.findByRole("button", { name: "Simpan Hasil Pemeriksaan" }, T));
}

describe("PosTumbuh UI", () => {
  it("tamu melihat Beranda dengan tombol Masuk, tanpa menu petugas", async () => {
    render(<App />);
    await find(/Bersama Memantau/);
    expect(screen.getAllByRole("link", { name: "Masuk" })[0].getAttribute("href")).toBe("#/login");
    expect(screen.queryByText("Portal Kader")).toBeNull();
  });

  it("login salah menampilkan pesan error dari backend", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("admin", "salah");
    await find("Username atau kata sandi salah");
  });

  it("admin masuk -> Beranda dulu -> Portal Kader, token Bearer disimpan", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("admin", "password123");
    await find(/Anda masuk sebagai/);
    expect(location.hash).toBe("#/");
    await enter();
    await portal();
    expect(location.hash).toBe("#/kader/dashboard");
    expect(localStorage.getItem("postumbuh-token")).toBe("tok-admin");
    expect(screen.getByRole("link", { name: "Kehadiran" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Data Ibu" })).toBeTruthy();
  });

  it("petugas menandai hadir lalu input pemeriksaan 3 langkah; peringatan drastis; input ulang = koreksi (PUT)", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("admin", "password123"); await enter(); await portal();
    await catat("9.5");
    await find(/Tersimpan: Aisyah Putri/);
    expect(calls.find((c) => c.method === "POST" && c.p === "/kehadiran").body).toMatchObject({ id_anak: 1, id_jadwal: 1 });
    expect(calls.find((c) => c.method === "POST" && c.p === "/pemeriksaan-anak").body).toMatchObject({ id_anak: 1, id_jadwal: 1, berat_badan: 9.5, tinggi_badan: 79 });
    expect(calls.find((c) => c.p === "/layanan/riwayat").body).toMatchObject({ id_anak: 1, kode: "VITA", id_jadwal: 1 });
    existing = true;
    await catat("15", true);
    await find(/Data pada jadwal itu diperbarui/);
    expect(calls.some((c) => c.method === "PUT" && c.p === "/pemeriksaan-anak/5")).toBe(true);
  });

  it("petugas membuatkan akun ibu dari tab Data Ibu", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("admin", "password123"); await enter(); await portal();
    location.hash = "#/kader/ibu";
    fireEvent.click(await screen.findByRole("button", { name: "Buat akun" }, T));
    expect(screen.getByLabelText("Username ibu").value).toBe("ibu.sari");
    fireEvent.change(screen.getByLabelText("Password sementara (min. 6 karakter)"), { target: { value: "123" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Buat akun" })[0]);
    await find("Password sementara minimal 6 karakter.");
    fireEvent.change(screen.getByLabelText("Password sementara (min. 6 karakter)"), { target: { value: "rahasia1" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Buat akun" })[0]);
    await find("Akun Sari Wulandari dibuat dengan username ibu.sari.");
    expect(calls.find((c) => c.p === "/auth/register").body).toMatchObject({ username: "ibu.sari", password: "rahasia1", peran: "ibu", nik: "3275010101900001" });
  });

  it("akun ibu baru wajib ganti password sebelum melihat dashboard", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("ibu.baru", "sementara");
    await enter();
    fireEvent.change(await screen.findByLabelText("Password saat ini", {}, T), { target: { value: "salah" } });
    fireEvent.change(screen.getByLabelText("Password baru (min. 6 karakter)"), { target: { value: "baru123" } });
    fireEvent.change(screen.getByLabelText("Ulangi password baru"), { target: { value: "baru123" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan password" }));
    await find("Kata sandi lama salah");
    expect(localStorage.getItem("postumbuh-token")).toBe("tok-ibu.baru");
    fireEvent.change(screen.getByLabelText("Password saat ini"), { target: { value: "sementara" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan password" }));
    await find("Halo, Bunda Sari!");
    expect(calls.find((c) => c.p === "/auth/ganti-password" && c.body.password_lama === "sementara").body.password_baru).toBe("baru123");
  });

  it("ibu masuk -> Beranda Ibu dengan 2 anak yang bisa dipilih", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("ibu.sari", "ibu12345");
    await enter();
    await find("Halo, Bunda Sari!");
    expect(location.hash).toBe("#/dashboard");
    await find("Gizi baik");
    await find(/Datang ya Bu/);
    fireEvent.click(await screen.findByRole("button", { name: "Lihat perkembangan Raka Pratama" }, T));
    await find(/Belum ada hasil penimbangan/);
    fireEvent.click(screen.getByRole("button", { name: "Aisyah" }));
    await find(/Hasil Pemeriksaan Terakhir/);
    expect(screen.queryByRole("heading", { name: "Kehadiran Posyandu" })).toBeNull();
  });

  it("ibu yang membuka halaman kader dialihkan ke Beranda Ibu", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("ibu.sari", "ibu12345"); await enter(); await find("Halo, Bunda Sari!");
    location.hash = "#/kader/catat";
    await waitFor(() => expect(location.hash).toBe("#/dashboard"), T);
    expect(screen.queryByRole("heading", { name: "Kehadiran Posyandu" })).toBeNull();
  });

  it("keluar menghapus token; halaman terlindungi mengarah ke login", async () => {
    render(<App />); await find(/Bersama Memantau/);
    await login("admin", "password123"); await enter(); await portal();
    fireEvent.click(screen.getByRole("link", { name: "Keluar" }));
    await waitFor(() => expect(screen.getAllByRole("link", { name: "Masuk" }).length).toBeGreaterThan(0), T);
    expect(localStorage.getItem("postumbuh-token")).toBeNull();
    location.hash = "#/kader/rekap";
    await waitFor(() => expect(location.hash).toBe("#/login"), T);
  });
});
