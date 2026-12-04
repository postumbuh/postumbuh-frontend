import { spawn } from "node:child_process";
// Jalankan server/index.js sungguhan pada database tertentu; selesai saat "Database siap".
export function startServer({ dbName, port }) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ["server/index.js"], { env: { ...process.env, DB_NAME: dbName, PORT: String(port) }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    const timer = setTimeout(() => { p.kill(); reject(new Error("Server tidak siap dalam 40 detik:\n" + out)); }, 40000);
    p.stdout.on("data", (d) => { out += d; if (out.includes("Database siap")) { clearTimeout(timer); resolve({ url: `http://127.0.0.1:${port}`, stop: () => p.kill(), log: () => out }); } });
    p.stderr.on("data", (d) => { out += d; });
    p.on("exit", (c) => { clearTimeout(timer); reject(new Error(`Server berhenti (kode ${c}):\n${out}`)); });
  });
}
// Klien HTTP dengan cookie jar (meniru browser)
export class Client {
  constructor(url) { this.url = url; this.cookie = ""; }
  async req(method, path, body) {
    const r = await fetch(this.url + "/api" + path, { method, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(this.cookie ? { cookie: this.cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    for (const c of r.headers.getSetCookie?.() ?? []) { const kv = c.split(";")[0]; this.cookie = kv.endsWith("=") ? "" : kv; }
    let data = null; try { data = await r.json(); } catch {}
    return { status: r.status, data };
  }
  get = (p) => this.req("GET", p);
  post = (p, b = {}) => this.req("POST", p, b);
  patch = (p, b) => this.req("PATCH", p, b);
  del = (p) => this.req("DELETE", p);
  async login(phone, password) { const r = await this.post("/auth/login", { phone, password }); return r; }
}
