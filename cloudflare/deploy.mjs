import { execFileSync } from "node:child_process";
import { CLOUDFLARE_DIR, publicEnv, readArgs } from "./apps.js";

const { app, target, attach, host, workerName } = readArgs();
const dryRun = process.argv.includes("--dry-run");
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

function wrangler(config, args) {
  execFileSync("npx", ["wrangler", "deploy", "--config", config, ...args], {
    cwd: CLOUDFLARE_DIR,
    stdio: "inherit",
  });
}

const args = ["--name", workerName, "--tag", commit.slice(0, 12)];
if (app === "catalog") {
  const env = publicEnv();
  for (const name of ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"]) {
    args.push("--var", `${name}:${process.env[name] || env[name]}`);
  }
}
if (attach) args.push("--domain", host);
if (dryRun) args.push("--dry-run");

wrangler(`${app}.jsonc`, args);
if (app === "catalog" && target === "live" && attach) {
  wrangler("www.jsonc", ["--domain", "www.deera.id", ...(dryRun ? ["--dry-run"] : [])]);
}
