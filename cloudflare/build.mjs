import { execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, rmSync } from "node:fs";
import path from "node:path";
import { CLOUDFLARE_DIR, publicEnv, ROOT_DIR, readArgs } from "./apps.js";

const { app, target } = readArgs();
const dist = path.join(ROOT_DIR, "apps", app, "dist");
const env = { ...publicEnv(), ...process.env };
for (const name of Object.keys(env)) {
  if (name.startsWith("VITE_") && !env[name]) delete env[name];
}
// packages/shared/build/versionPlugin.js reads the build environment from this name.
env.VERCEL_ENV = target === "live" ? "production" : "preview";
delete env.CLOUDFLARE_API_TOKEN;

rmSync(dist, { recursive: true, force: true });
execFileSync("npm", ["run", "build", `--workspace=apps/${app}`], {
  cwd: ROOT_DIR,
  env,
  stdio: "inherit",
});
copyFileSync(path.join(CLOUDFLARE_DIR, "_headers"), path.join(dist, "_headers"));
if (target === "dev") appendFileSync(path.join(dist, "_headers"), "  X-Robots-Tag: noindex\n");
