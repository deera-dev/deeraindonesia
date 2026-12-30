import { execFileSync, spawnSync } from "node:child_process";
import { CLOUDFLARE_DIR, isMain, ROOT_DIR, readArgs } from "./apps.js";

const IGNORED = [
  ":(exclude,glob)**/*.test.*",
  ":(exclude,glob)**/*.md",
  ":(exclude,glob)**/test/**",
];

export function watchedPaths(app) {
  return [`apps/${app}`, "packages/shared", "package-lock.json", "cloudflare", ...IGNORED];
}

export function deployedCommit(workerName, run = runWrangler) {
  const deployment = run(["deployments", "status", "--name", workerName]);
  const live = deployment?.versions?.[0]?.version_id;
  if (!live) return null;
  return (
    run(["versions", "view", live, "--name", workerName])?.annotations?.["workers/tag"] ?? null
  );
}

function runWrangler(args) {
  const result = spawnSync("npx", ["wrangler", ...args, "--json"], {
    cwd: CLOUDFLARE_DIR,
    encoding: "utf8",
  });
  if (result.status === 0) return JSON.parse(result.stdout);
  const message = `${result.stdout}\n${result.stderr}`;
  if (/code: 10007|does not exist/i.test(message)) return null;
  throw new Error(message);
}

function hasChanged(app, base) {
  try {
    execFileSync("git", ["cat-file", "-e", `${base}^{commit}`], { cwd: ROOT_DIR });
  } catch {
    return true;
  }
  try {
    execFileSync("git", ["diff", "--quiet", base, "HEAD", "--", ...watchedPaths(app)], {
      cwd: ROOT_DIR,
    });
    return false;
  } catch {
    return true;
  }
}

if (isMain(import.meta.url)) {
  const { app, workerName } = readArgs();
  let needed = false;
  let reason = `${workerName} is not on Cloudflare yet, a manual run moves it first`;
  const base = deployedCommit(workerName);
  if (base) {
    needed = hasChanged(app, base);
    reason = `${needed ? "changes" : "no changes"} since ${base}`;
  }
  console.error(reason);
  process.stdout.write(`needed=${needed}\n`);
}
