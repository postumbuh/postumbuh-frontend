import fs from "node:fs";
if (!fs.existsSync(".env") && fs.existsSync(".env.example")) {
  fs.copyFileSync(".env.example", ".env");
  console.log("File .env dibuat dari .env.example. Sesuaikan DATABASE_URL (password PostgreSQL Anda) bila perlu.");
}
