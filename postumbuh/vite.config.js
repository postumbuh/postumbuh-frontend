import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// base "./" -> hasil build bisa di-hosting di mana saja (GitHub Pages, Netlify, Vercel) termasuk di subfolder repo.
export default defineConfig({ base: "./", plugins: [react()] });
