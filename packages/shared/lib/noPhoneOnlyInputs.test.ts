import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const shared = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(shared, "../..");
const PHONE_ONLY = /\btype\s*=\s*\{?\s*["'](tel|email|url)["']/;

// Chrome on Android ignores inputmode there, so the phone's keyboard opens beside ours.
it.each([
  "apps/admin/src",
  "apps/pos/src",
  "apps/finance/src",
  "apps/studio/src",
  "packages/shared",
])('%s uses type="text" with inputMode for phone numbers, email and links', (dir) => {
  const files = readdirSync(path.join(root, dir), { recursive: true, encoding: "utf8" }).filter(
    (f) => f.endsWith(".tsx") && !f.includes(".test.") && !f.includes("node_modules"),
  );
  expect(files.length).toBeGreaterThan(0);
  const found = files.filter((f) => PHONE_ONLY.test(readFileSync(path.join(root, dir, f), "utf8")));
  expect(found).toEqual([]);
});
