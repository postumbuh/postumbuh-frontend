// Tes UI: render <App/> (jsdom) terhadap server + PostgreSQL sungguhan (lihat tests/ui.global.js)
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import App from "../src/App.jsx";

const API = "http://127.0.0.1:3199";
let jar = "";
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {   // meniru browser: URL relatif + cookie
  const r = await realFetch(API + url, { ...init, headers: { ...(init.headers || {}), ...(jar ? { cookie: jar } : {}) } });
  for (const c of r.headers.getSetCookie?.() ?? []) { const kv = c.split(";")[0]; jar = kv.endsWith("=") ? "" : kv; }
  return r;
};
window.scrollTo = () => {};
beforeEach(() => { jar = ""; localStorage.clear(); location.hash = "#/"; });
afterEach(() => cleanup());
const T = { timeout: 8000 };
const find = (t, o) => screen.findByText(t, o, T);

async function login(phone, pw) {
  location.hash = "#/login";
  fireEvent.change(await screen.findByLabelText("Nomor HP", {}, T), { target: { value: phone } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: pw } });
  fireEvent.click(screen.getByRole("button", { name: "Masuk" }));
}

describe("PosTumbuh UI", () => {
  it("tamu melihat Beranda dengan tombol Masuk, tanpa menu kader", async () => {
    render(<App />);
    await find(/Pantau tumbuh kembang si kecil/);
    expect(screen.getAllByRole("link", { name: "Masuk" })[0].getAttribute("href")).toBe("#/login");
    expect(screen.queryByText("Portal Kader")).toBeNull();
  });

  it("login salah menampilkan pesan error", async () => {
    render(<App />); await find(/Pantau tumbuh/);
    await login("081200000001", "salah");
    await find("Nomor HP atau password salah.");
  });

  it("kader masuk -> Portal Kader (Pencatatan Cepat), nav menunjukkan Portal Kader", async () => {
    render(<App />); await find(/Pantau tumbuh/);
    await login("081200000001", "kader123");
    await find("Pencatatan Cepat");
    expect(location.hash).toBe("#/kader/catat");
    expect(screen.getByRole("link", { name: "Portal Kader" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Akun Ibu" })).toBeTruthy();
  });

  it("kader mencari anak, mencatat penimbangan, dan mendapat peringatan perubahan drastis", async () => {
    render(<App />); await find(/Pantau tumbuh/);
    await login("081200000001", "kader123"); await find("Pencatatan Cepat");
    fireEvent.change(screen.getByPlaceholderText("Cari nama anak…"), { target: { value: "aisyah" } });
    fireEvent.click(await screen.findByRole("button", { name: /Aisyah Putri/ }, T));
    fireEvent.change(await screen.findByLabelText("Berat badan (kg)", {}, T), { target: { value: "11.2" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await find(/Tersimpan di database|Data tanggal itu diperbarui/);
    // anak kedua: nilai berubah drastis -> peringatan -> tetap simpan
    fireEvent.change(screen.getByPlaceholderText("Cari nama anak…"), { target: { value: "aisyah" } });
    fireEvent.click(await screen.findByRole("button", { name: /Aisyah Putri/ }, T));
    fireEvent.change(await screen.findByLabelText("Berat badan (kg)", {}, T), { target: { value: "15" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await find(/berubah drastis/);
    fireEvent.click(screen.getByRole("button", { name: "Tetap simpan" }));
    await find(/Tersimpan di database|Data tanggal itu diperbarui/);
  });

  it("ibu masuk -> Dashboard Ibu dengan 2 anak yang bisa dipilih", async () => {
    render(<App />); await find(/Pantau tumbuh/);
    await login("081300000002", "ibu123");
    await find("Selamat datang kembali, Bu Dewi.");
    expect(location.hash).toBe("#/dashboard");
    fireEvent.click(await screen.findByRole("button", { name: "Salsa Amelia" }, T));
    await find(/Pertumbuhan Salsa/);
    expect(screen.queryByText("Pencatatan Cepat")).toBeNull();
  });

  it("ibu yang membuka halaman kader dialihkan ke Dashboard Ibu", async () => {
    render(<App />); await find(/Pantau tumbuh/);
    await login("081234567890", "ibu123"); await find("Selamat datang kembali, Bu Sari.");
    location.hash = "#/kader/catat";
    await waitFor(() => expect(location.hash).toBe("#/dashboard"), T);
    expect(screen.queryByText("Pencatatan Cepat")).toBeNull();
  });

  it("akun dengan password awal diminta mengganti password", async () => {
    render(<App />); await find(/Pantau tumbuh/);
    await login("081300000009", "ibu123"); await find("Selamat datang kembali, Bu Maya.");
    await find(/masih (memakai )?password awal/i);
  });

  it("keluar mengakhiri sesi; halaman terlindungi mengarah ke login", async () => {
    render(<App />); await find(/Pantau tumbuh/);
    await login("081200000001", "kader123"); await find("Pencatatan Cepat");
    fireEvent.click(screen.getByRole("link", { name: "Keluar" }));
    await waitFor(() => expect(screen.getAllByRole("link", { name: "Masuk" }).length).toBeGreaterThan(0), T);
    location.hash = "#/kader/rekap";
    await waitFor(() => expect(location.hash).toBe("#/login"), T);
  });
});
