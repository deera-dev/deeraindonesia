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
      name: "pos",
      environment: "jsdom",
      include: [
        "src/**/*.{test,spec}.{js,jsx,ts,tsx}",
        "../../supabase/functions/pos-*/**/*.test.ts",
      ],
      css: true,
      setupFiles: [
        path.resolve(__dirname, "../../test/setup.js"),
        path.resolve(__dirname, "../../test/setup.indexeddb.js"),
      ],
      coverage: {
        provider: "v8",
        reportsDirectory: path.resolve(__dirname, "coverage"),
        reporter: ["text", "html", "lcov"],
        include: ["src/**/*.{js,jsx,ts,tsx}"],
        exclude: [
          "src/**/*.{test,spec}.{js,jsx,ts,tsx}",
          "src/main.{jsx,tsx}",
          "src/**/index.{js,ts}",
          "src/**/schema.ts",
          "src/shared/hooks/useTsplPrinter.js",
          "src/shared/hooks/usePushSubscription.js",
        ],
        thresholds: {
          statements: 70,
          branches: 57,
          functions: 62,
          lines: 73,
        },
      },
    },
  }),
);
