import { app, state } from "./app.js";
import { setup, explain } from "./db.js";
import { PORT, DB } from "./config.js";
const srv = app.listen(PORT, () => console.log(`API berjalan di http://localhost:${PORT} (menyiapkan database "${DB.name}"…)`));
srv.on("error", (e) => {
  console.error(e.code === "EADDRINUSE" ? `\nPort ${PORT} sudah dipakai program lain. Tutup program itu atau ubah PORT di file .env.\n` : e.message);
  process.exit(1);
});
// Tunggu PostgreSQL (mis. Docker baru menyala) -> buat database bila belum ada -> buat tabel -> data dummy
for (let i = 1; ; i++) {
  try { await setup(); state.ready = true; console.log("Database siap. PosTumbuh melayani permintaan."); break; }
  catch (e) {
    const x = explain(e);
    if (!x.transient) { console.error(`\nGagal menyiapkan database:\n${x.msg}\n`); process.exit(1); }
    if (i === 1 || i % 5 === 0) console.error(x.msg);
    if (i >= 40) { console.error("\nGagal terhubung ke PostgreSQL setelah 1 menit. Pastikan PostgreSQL/Docker Desktop berjalan.\n"); process.exit(1); }
    await new Promise((r) => setTimeout(r, 1500));
  }
}
