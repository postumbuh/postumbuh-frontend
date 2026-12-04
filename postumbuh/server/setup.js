import { setup, pool, explain, DB_NAME } from "./db.js";
const reset = process.argv.includes("--reset");
try {
  const r = await setup({ reset });
  console.log(`Database "${DB_NAME}" siap${reset ? " (data direset ke data dummy)" : r.seeded ? "" : " (sudah berisi data, tidak diubah)"}.`);
} catch (e) { console.error("\n" + explain(e).msg + "\n"); process.exitCode = 1; }
finally { await pool.end().catch(() => {}); }
