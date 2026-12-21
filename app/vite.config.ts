import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" + HashRouter: hasil build bisa dibuka dari hosting statis mana pun (Vercel, GitHub Pages, dll.)
export default defineConfig({
  base: "./",
  plugins: [react()],
});
