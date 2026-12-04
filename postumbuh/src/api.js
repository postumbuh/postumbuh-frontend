const call = async (method, url, body) => {
  let r;
  try { r = await fetch("/api" + url, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error("Tidak dapat terhubung ke server PosTumbuh."); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !url.startsWith("/auth/login")) window.dispatchEvent(new Event("auth-expired"));
  if (!r.ok) throw new Error(d.error || "Terjadi kesalahan, coba lagi.");
  return d;
};
export const api = { get: (u) => call("GET", u), post: (u, b) => call("POST", u, b), patch: (u, b) => call("PATCH", u, b), del: (u) => call("DELETE", u) };
