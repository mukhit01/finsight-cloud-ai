import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

/** The local API (npm run dev:api). In AWS, CloudFront routes /api instead. */
const proxy = { "/api": "http://127.0.0.1:3001" };

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
