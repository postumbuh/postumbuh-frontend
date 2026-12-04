import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DB } from "./config.js";
pg.types.setTypeParser(1082, (s) => s);   // DATE tetap string "YYYY-MM-DD" (hindari geser zona waktu)
pg.types.setTypeParser(1700, parseFloat); // NUMERIC -> number
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "db");
const sql = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const ident = (s) => `"${s.replace(/"/g, '""')}"`;
export const DB_NAME = DB.name;
export const pool = new pg.Pool({ connectionString: DB.url });
pool.on("error", () => {}); // koneksi menganggur putus (mis. PostgreSQL restart) tidak boleh mematikan server

const urlFor = (db) => { const u = new URL(DB.url); u.pathname = "/" + encodeURIComponent(db); return u.toString(); };
async function withClient(url, fn) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return await fn(c); } finally { await c.end().catch(() => {}); }
}
// Jalankan perintah administratif lewat database bawaan "postgres" (atau "template1")
async function admin(fn) {
  let last;
  for (const db of ["postgres", "template1"]) {
    try { return await withClient(urlFor(db), fn); } catch (e) { last = e; if (e.code !== "3D000") throw e; }
  }
  throw last;
}
export const dbExists = () => admin(async (c) => (await c.query("SELECT 1 FROM pg_database WHERE datname = $1", [DB.name])).rowCount > 0);

// Buat database bila belum ada. true = baru dibuat.
export async function ensureDatabase() {
  try { await withClient(DB.url, (c) => c.query("SELECT 1")); return false; }
  catch (e) { if (e.code !== "3D000") throw e; } // 3D000 = database tidak ada
  await admin(async (c) => { try { await c.query(`CREATE DATABASE ${ident(DB.name)}`); } catch (e) { if (e.code !== "42P04") throw e; } });
  return true;
}
// Khusus tes
export async function dropDatabase() {
  await admin((c) => c.query(`DROP DATABASE IF EXISTS ${ident(DB.name)} WITH (FORCE)`));
}

// Siapkan semuanya: database -> tabel -> data dummy (bila kosong). reset=true: kosongkan lalu isi ulang data dummy.
export async function setup({ reset = false } = {}) {
  const created = await ensureDatabase();
  if (created) console.log(`Database "${DB.name}" belum ada, sudah dibuat otomatis.`);
  await pool.query(sql("schema.sql"));
  if (reset) await pool.query("TRUNCATE sessions, users, records, children, mothers, schedules, posyandu RESTART IDENTITY CASCADE");
  const { rows } = await pool.query("SELECT ((SELECT count(*) FROM mothers) + (SELECT count(*) FROM users))::int AS n");
  const seeded = rows[0].n === 0;
  if (seeded) { await pool.query(sql("seed.sql")); console.log("Data dummy dimuat."); }
  return { created, seeded };
}

// Terjemahkan error koneksi/izin menjadi pesan yang bisa langsung ditindaklanjuti
export function explain(e) {
  const c = e.code, who = DB.user || "postgres";
  if (["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "57P03"].includes(c) || e.name === "AggregateError")
    return { transient: true, msg: `PostgreSQL belum bisa dihubungi di ${DB.host}:${DB.port}. Pastikan PostgreSQL menyala (atau: docker compose up -d).` };
  if (c === "28P01" || c === "28000")
    return { msg: `Login PostgreSQL ditolak untuk user "${who}" (password atau user salah).\nPerbaiki DATABASE_URL di file .env, contoh:\n  DATABASE_URL=postgres://${who}:PASSWORD_ANDA@${DB.host}:${DB.port}/${DB.name}` };
  if (c === "ENOTFOUND" || c === "EAI_AGAIN") return { msg: `Host PostgreSQL "${DB.host}" tidak ditemukan. Periksa DATABASE_URL di file .env.` };
  if (c === "42501") return { msg: `User "${who}" tidak punya izin yang cukup (CREATE DATABASE / CREATE EXTENSION).\nPakai user dengan hak cukup (mis. "postgres") di DATABASE_URL, atau buat manual:\n  CREATE DATABASE ${DB.name};   -- lalu di database itu: CREATE EXTENSION pgcrypto;` };
  return { msg: e.message };
}
