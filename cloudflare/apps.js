import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const CLOUDFLARE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.dirname(CLOUDFLARE_DIR);

export const APPS = {
  studio: { live: "studio.deera.id", dev: "studio-dev.deera.id" },
  finance: { live: "finance.deera.id", dev: "finance-dev.deera.id" },
  admin: { live: "admin.deera.id", dev: "admin-dev.deera.id" },
  pos: { live: "pos.deera.id", dev: "pos-dev.deera.id" },
  catalog: { live: "deera.id", dev: "catalog-dev.deera.id" },
};

export function readArgs(argv = process.argv.slice(2)) {
  const [app, ...flags] = argv;
  if (!APPS[app]) throw new Error(`Unknown app "${app}". Use one of: ${Object.keys(APPS)}`);
  const target = flags.includes("--dev") ? "dev" : "live";
  return {
    app,
    target,
    attach: flags.includes("--attach"),
    host: APPS[app][target],
    workerName: `deera-${app}${target === "dev" ? "-dev" : ""}`,
  };
}

export function publicEnv() {
  return Object.fromEntries(
    readFileSync(path.join(CLOUDFLARE_DIR, "public.env"), "utf8")
      .split("\n")
      .filter((line) => line.includes("="))
      .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
  );
}

export function isMain(url) {
  return url === pathToFileURL(process.argv[1] ?? "").href;
}
