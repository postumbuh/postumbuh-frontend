import fs from "node:fs";
import path from "node:path";
// Muat .env tanpa dependensi tambahan. Variabel yang sudah ada di lingkungan tidak ditimpa.
try {
  for (const line of fs.readFileSync(path.resolve(".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
} catch { /* .env tidak ada: pakai nilai bawaan */ }
const u = new URL(process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/postumbuh");
if (process.env.DB_NAME) u.pathname = "/" + encodeURIComponent(process.env.DB_NAME); // dipakai oleh tes
export const DB = { url: u.toString(), name: decodeURIComponent(u.pathname.slice(1)) || "postumbuh", user: decodeURIComponent(u.username), host: u.hostname, port: u.port || "5432" };
export const PORT = Number(process.env.PORT) || 3001;
