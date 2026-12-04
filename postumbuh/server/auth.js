import crypto from "node:crypto";
import { pool } from "./db.js";
const COOKIE = "postumbuh_sid", DAYS = 7;
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
const cookies = (h = "") => Object.fromEntries(h.split(";").map((c) => c.trim().split("=")).filter((p) => p[0]).map(([k, ...v]) => [k, v.join("=")]));
const setCookie = (res, v, age) => res.setHeader("Set-Cookie", `${COOKIE}=${v}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${process.env.COOKIE_SECURE === "true" ? "; Secure" : ""}`);
export const normPhone = (p) => String(p || "").replace(/[\s-]/g, "").replace(/^\+?62/, "0");
export const tempPassword = () => String(crypto.randomInt(100000, 1000000));
export async function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString("hex");
  await pool.query("DELETE FROM sessions WHERE expires_at < now()");
  await pool.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2, now() + ($3 || ' days')::interval)", [sha(token), userId, String(DAYS)]);
  setCookie(res, token, DAYS * 86400);
}
export async function destroySession(req, res) {
  if (req.sessionHash) await pool.query("DELETE FROM sessions WHERE token_hash = $1", [req.sessionHash]);
  setCookie(res, "", 0);
}
export async function loadUser(req) {
  const t = cookies(req.headers.cookie)[COOKIE];
  req.user = null;
  if (!t) return;
  const { rows } = await pool.query(`SELECT u.id, u.phone, u.role, u.name, u.mother_id AS "motherId", u.must_change_password AS "mustChange"
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha(t)]);
  if (rows[0]) { req.user = rows[0]; req.sessionHash = sha(t); }
}
// need() = harus login; need("kader") = harus login dengan role tertentu
export const need = (...roles) => (req, res, next) =>
  !req.user ? res.status(401).json({ error: "Silakan masuk terlebih dahulu." })
  : roles.length && !roles.includes(req.user.role) ? res.status(403).json({ error: "Akun Anda tidak punya akses ke fitur ini." }) : next();
