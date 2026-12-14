import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // BoardUI components import from "@/components/...", "@/hooks/..." and
  // "@/utils/cx"; "@" is src/ (mirrored by "paths" in tsconfig.json).
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 3100,
    // Mirrors docker/nginx.conf's /api/ proxy_pass (strips the prefix) so
    // `npm run dev` works against a local backend with zero .env setup,
    // matching the relative "/api" default in src/utils/api.js.
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
