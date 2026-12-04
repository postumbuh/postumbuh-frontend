import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ""); // BACKEND_URL dari .env = alamat postumbuh-backend
  const target = env.BACKEND_URL || "http://localhost:3000";
  return {
    plugins: [react()],
    server: { proxy: { "/api": { target, changeOrigin: true } } },
    preview: { proxy: { "/api": { target, changeOrigin: true } } },
    test: { environment: "jsdom", include: ["tests/**/*.ui.test.jsx"], testTimeout: 20000 },
  };
});
