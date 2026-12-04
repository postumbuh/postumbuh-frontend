// Menjalankan API + web (Vite) bersamaan. Bila port bentrok (mis. proyek lama masih jalan), otomatis pakai port bebas.
import { spawn } from "node:child_process";
import net from "node:net";
import "../server/config.js"; // memuat .env (PORT, DATABASE_URL, ...)

const free = (port) => new Promise((resolve) => {
  const s = net.createServer();
  s.once("error", () => resolve(false));
  s.once("listening", () => s.close(() => resolve(true)));
  s.listen(port);
});
const want = Number(process.env.PORT) || 3001;
let apiPort = want;
while (!(await free(apiPort)) && apiPort < want + 50) apiPort++;
if (apiPort !== want) console.log(`\x1b[33mPort ${want} sedang dipakai program lain (mungkin proyek lama yang masih jalan). API PosTumbuh memakai port ${apiPort}.\x1b[0m`);

const env = { ...process.env, PORT: String(apiPort) }; // Vite membaca PORT yang sama untuk proxy /api
const run = (name, color, args) => {
  const p = spawn(process.execPath, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  const tag = `\x1b[${color}m[${name}]\x1b[0m `;
  for (const [stream, out] of [[p.stdout, process.stdout], [p.stderr, process.stderr]]) {
    let buf = "";
    stream.on("data", (d) => { const lines = (buf + d).split(/\r?\n/); buf = lines.pop(); for (const l of lines) if (l.trim()) out.write(tag + l + "\n"); });
  }
  return p;
};
const api = run("api", 34, ["server/index.js"]);
const web = run("web", 32, ["node_modules/vite/bin/vite.js"]);
let closing = false;
const stop = (code) => { if (closing) return; closing = true; api.kill(); web.kill(); setTimeout(() => process.exit(code), 300); };
for (const [p, n] of [[api, "api"], [web, "web"]]) p.on("exit", (c) => {
  if (!closing) console.error(`\n\x1b[31m[${n}] berhenti (kode ${c}). Semua dihentikan; baca pesan error di atasnya.\x1b[0m\n`);
  stop(c || 1);
});
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
