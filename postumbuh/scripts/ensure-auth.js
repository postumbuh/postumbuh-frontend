// Dijalankan otomatis sebelum dev/start/db:setup. Bila login PostgreSQL ditolak (password di .env salah),
// tanyakan password di terminal, uji, lalu simpan ke .env. Tanpa terminal interaktif: tidak melakukan apa-apa.
import fs from "node:fs";
import readline from "node:readline";
import pg from "pg";
import { DB } from "../server/config.js";

async function check(url) {
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 4000 });
  try { await c.connect(); await c.end(); return "ok"; }
  catch (e) { return e.code === "28P01" || e.code === "28000" ? "auth" : e.code === "3D000" ? "ok" : "other"; }
}
const askHidden = (q) => new Promise((resolve) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); }; // ketikan password tidak ditampilkan
  rl.question(q, (a) => { rl.close(); process.stdout.write("\n"); resolve(a); });
});
function save(url) {
  let t = ""; try { t = fs.readFileSync(".env", "utf8"); } catch {}
  const line = `DATABASE_URL=${url}`;
  t = /^\s*DATABASE_URL\s*=/m.test(t) ? t.replace(/^\s*DATABASE_URL\s*=.*$/m, line) : (t ? t.replace(/\s*$/, "\n") : "") + line + "\n";
  fs.writeFileSync(".env", t);
}

if ((await check(DB.url)) !== "auth" || !process.stdin.isTTY) process.exit(0);
console.log(`\nLogin PostgreSQL ditolak untuk user "${DB.user}" di ${DB.host}:${DB.port}.`);
console.log("Masukkan password user itu (yang Anda buat saat memasang PostgreSQL). Ketikan tidak ditampilkan.\n");
for (let i = 1; i <= 3; i++) {
  const pw = await askHidden(`Password PostgreSQL untuk "${DB.user}" (${i}/3): `);
  const u = new URL(DB.url); u.password = encodeURIComponent(pw); // semua karakter khusus (termasuk %) di-encode
  if (pw && (await check(u.toString())) === "ok") { save(u.toString()); console.log("Berhasil. DATABASE_URL di file .env sudah diperbarui.\n"); process.exit(0); }
  console.log("Password salah.");
}
console.log(`\nTidak berhasil. Ubah manual file .env:\n  DATABASE_URL=postgres://${DB.user}:PASSWORD_ANDA@${DB.host}:${DB.port}/${DB.name}\n(lupa password? lihat bagian Troubleshooting di README.md)\n`);
process.exit(1);
