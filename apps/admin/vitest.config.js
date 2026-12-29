import path from "path";
import { fileURLToPath } from "url";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default mergeConfig(
  viteConfig,
  defineConfig({
    root: __dirname,
    test: {
      name: "admin",
      environment: "jsdom",
      css: true,
      setupFiles: [path.resolve(__dirname, "../../test/setup.js")],
      include: [
        "src/**/*.{test,spec}.{js,jsx,ts,tsx}",
        "api/**/*.test.js",
        "../../supabase/functions/{admin-*,produk-crud,stok-opname-crud}/**/*.test.ts",
      ],
      coverage: {
        provider: "v8",
        reportsDirectory: path.resolve(__dirname, "coverage"),
        reporter: ["text", "html", "lcov"],
        include: ["src/**/*.{js,jsx}"],
        exclude: ["src/**/*.{test,spec}.{js,jsx}", "src/main.jsx", "src/**/index.{js,ts}"],
        thresholds: {
          statements: 80,
          branches: 72,
          functions: 74,
          lines: 80,
        },
      },
    },
  }),
);
