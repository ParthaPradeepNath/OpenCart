import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4000",
        changeOrigin: false,
      },
      "/sitemap.xml": {
        target: "http://127.0.0.1:4000",
        changeOrigin: false,
      },
      "/robots.txt": {
        target: "http://127.0.0.1:4000",
        changeOrigin: false,
      },
      "/img": {
        target: "http://127.0.0.1:8088",
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/img/, ""),
      },
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4000",
        changeOrigin: false,
      },
      "/img": {
        target: "http://127.0.0.1:8088",
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/img/, ""),
      },
    },
  },
});
