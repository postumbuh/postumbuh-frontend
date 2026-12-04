import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ""); // baca PORT dari .env agar proxy sama dengan server API
  return {
    plugins: [react()],
    server: { proxy: { "/api": `http://127.0.0.1:${env.PORT || 3001}` } },
    test: { environment: "jsdom", include: ["tests/**/*.ui.test.jsx"], globalSetup: "./tests/ui.global.js", testTimeout: 20000 },
  };
});
