import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Add "finance" and "pos" once their fields use NumberField.
const APPS = ["admin", "catalog", "studio"];

const shared = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(shared, "../..");
const NUMBER_INPUT = /\btype\s*(=\s*\{?|:)\s*["']number["']/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.tsx?$/.test(f.name) && !/\.(test|spec)\.tsx?$/.test(f.name))
    .map((f) => path.join(f.parentPath, f.name))
    .filter((f) => !f.includes("node_modules"));
}

describe("number inputs", () => {
  it.each([...APPS.map((app) => [app, path.join(root, "apps", app, "src")]), ["shared", shared]])(
    "%s uses NumberField instead of type=number",
    (_name, dir) => {
      const files = sourceFiles(dir);
      expect(files.length).toBeGreaterThan(0);
      const found = files.filter((f) => NUMBER_INPUT.test(readFileSync(f, "utf8")));
      expect(found.map((f) => path.relative(root, f))).toEqual([]);
    },
  );

  it("recognises every way to write one", () => {
    for (const code of ['type="number"', 'type={"number"}', 'type: "number"']) {
      expect(NUMBER_INPUT.test(code)).toBe(true);
    }
    expect(NUMBER_INPUT.test("kind: NumberKind; type: number")).toBe(false);
  });
});
