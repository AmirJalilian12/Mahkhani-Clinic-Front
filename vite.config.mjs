import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { createLocalProxy, frontendPort } from "./server.mjs";

export default defineConfig({
  plugins: [react(), {
    name: "clinic-local-proxy",
    configureServer(server) {
      const proxy = createLocalProxy(process.env.API_URL || "http://localhost:5080");
      server.middlewares.use((req, res, next) => proxy(req, res, () => next()));
    },
  }],
  server: { host: "127.0.0.1", port: frontendPort(), strictPort: true },
});
