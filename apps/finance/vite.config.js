import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import { deeraVersion } from "../../packages/shared/build/versionPlugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), deeraVersion()],
  envDir: path.resolve(__dirname, "../../"),
  cacheDir: "/tmp/vite-finance-cache",
  resolve: {
    alias: {
      "@deera/shared": path.resolve(__dirname, "../../packages/shared"),
    },
  },
  server: { host: true },
  build: { emptyOutDir: false },
});
