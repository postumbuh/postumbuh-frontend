import { startServer } from "./helpers.js";
export const API_PORT = 3199;
let srv;
export async function setup() {
  process.env.DB_NAME = "postumbuh_test_ui";
  const db = await import("../server/db.js");
  await db.dropDatabase();                       // mulai dari database kosong -> server membuatnya otomatis
  srv = await startServer({ dbName: "postumbuh_test_ui", port: API_PORT });
  return async () => { srv.stop(); await db.pool.end(); await db.dropDatabase(); };
}
