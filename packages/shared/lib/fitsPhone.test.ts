import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APPS = ["admin", "catalog", "finance", "pos", "studio"];

const shared = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(shared, "../..");

/** Says how a grid is laid out at phone width. */
const PHONE_COLUMNS =
  /^!?(grid-cols-|grid-flow-col$|auto-cols-|place-items-center$|place-content-center$)/;
/** 1fr alone can't get narrower than its content; minmax(0,1fr) can. */
const STRETCHING_COLUMN = /^!?grid-cols-\[(.*[_,[])?[\d.]*fr/;

const withoutMinmax = (c: string) =>
  c.replace(/\bmin\([^()]*\)/g, "").replace(/minmax\([^()]*\)/g, "");

/** Class strings with a grid that one long line of text can push past the screen edge. */
export function wideGrids(code: string): string[] {
  const strings = code.match(/(["`])(?:(?!\1)[^\n])*\1/g) ?? [];
  return strings.filter((text) => {
    const classes = text.slice(1, -1).split(/\s+/);
    if (!classes.includes("grid") || classes.length === 1) return false;
    if (classes.some((c) => c.startsWith("${"))) return false;
    const columns = classes.filter((c) => PHONE_COLUMNS.test(c));
    return columns.length === 0 || columns.some((c) => STRETCHING_COLUMN.test(withoutMinmax(c)));
  });
}

/** Class strings that split a row evenly and forbid a line break, so a long label runs out of its share. */
export function squeezedLabels(code: string): string[] {
  const strings = code.match(/(["`])(?:(?!\1)[^\n])*/g) ?? [];
  return strings.filter((text) => {
    const classes = text.slice(1).split(/\s+/);
    return (
      classes.includes("min-w-0") &&
      classes.includes("whitespace-nowrap") &&
      !classes.some((c) => c === "truncate" || c.startsWith("overflow-"))
    );
  });
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith(".tsx") && !f.name.endsWith(".test.tsx"))
    .map((f) => path.join(f.parentPath, f.name))
    .filter((f) => !f.includes("node_modules"));
}

describe("pages fit a phone", () => {
  // A page wider than the screen also widens every sheet above it on Android,
  // because position: fixed follows the zoomed-out page width.
  it.each([...APPS.map((app) => [app, path.join(root, "apps", app, "src")]), ["shared", shared]])(
    "%s has no grid that grows with its longest line",
    (_name, dir) => {
      const found = sourceFiles(dir).flatMap((f) =>
        wideGrids(readFileSync(f, "utf8")).map((text) => `${path.relative(root, f)}: ${text}`),
      );
      expect(found).toEqual([]);
    },
  );

  it.each([...APPS.map((app) => [app, path.join(root, "apps", app, "src")]), ["shared", shared]])(
    "%s has no label that runs out of its pill",
    (_name, dir) => {
      const found = sourceFiles(dir).flatMap((f) =>
        squeezedLabels(readFileSync(f, "utf8")).map((text) => `${path.relative(root, f)}: ${text}`),
      );
      expect(found).toEqual([]);
    },
  );

  it.each(APPS)("%s keeps the page from zooming out past the screen", (app) => {
    const html = readFileSync(path.join(root, "apps", app, "index.html"), "utf8");
    expect(html).toMatch(/name="viewport"[^>]*minimum-scale=1/);
    expect(html).not.toMatch(/maximum-scale|user-scalable/);
  });

  it("recognises a label that runs out", () => {
    expect(squeezedLabels('"flex-1 min-w-0 px-2 whitespace-nowrap"')).toHaveLength(1);
    expect(squeezedLabels('"flex-1 min-w-0 truncate whitespace-nowrap"')).toEqual([]);
    expect(squeezedLabels('"flex-auto px-3 whitespace-nowrap"')).toEqual([]);
  });

  it("recognises a grid that grows", () => {
    expect(wideGrids('"grid gap-2 lg:grid-cols-2"')).toHaveLength(1);
    expect(wideGrids('"grid grid-cols-[1fr_54px]"')).toHaveLength(1);
    expect(wideGrids('"grid grid-cols-1 gap-2"')).toEqual([]);
    expect(wideGrids('"grid grid-cols-[minmax(0,1fr)_54px]"')).toEqual([]);
    expect(wideGrids('"lg:grid lg:grid-cols-[1fr_2fr]"')).toEqual([]);
  });
});
