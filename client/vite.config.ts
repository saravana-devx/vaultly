import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    port: 5173,
    // In `make dev` the dev server runs in Docker and reaches the engine as http://engine:8080.
    proxy: { "/api": { target: process.env.API_PROXY_TARGET ?? "http://localhost:8080", xfwd: true } },
    // Set VITE_POLL=1 if edits on the host are not picked up inside the container.
    watch: process.env.VITE_POLL ? { usePolling: true, interval: 300 } : undefined,
  },
});
