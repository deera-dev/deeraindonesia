import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: __dirname,
  plugins: [react()],
  resolve: {
    alias: {
      "@deera/shared": __dirname,
    },
  },
  test: {
    name: "shared",
    environment: "jsdom",
    css: true,
    setupFiles: [path.resolve(__dirname, "../../test/setup.js")],
    include: [
      "**/*.{test,spec}.{js,jsx,ts,tsx}",
      "../../supabase/functions/{stok,keep,profiles,search,transfers,notify-laporan-pasar}/**/*.test.ts",
    ],
    coverage: {
      provider: "v8",
      reportsDirectory: path.resolve(__dirname, "coverage"),
      reporter: ["text", "html", "lcov"],
      include: ["**/*.{js,jsx,ts,tsx}"],
      exclude: [
        "**/*.{test,spec}.{js,jsx,ts,tsx}",
        "vitest.config.js",
        "README.md",
        "**/index.{js,ts}",
        "**/*.d.ts",
      ],
      thresholds: {
        statements: 85,
        branches: 78,
        functions: 80,
        lines: 88,
      },
    },
  },
});
