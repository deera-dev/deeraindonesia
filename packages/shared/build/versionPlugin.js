import { execSync } from "node:child_process";

function gitSha() {
  try {
    return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

export function readBuildInfo(env = process.env, now = new Date()) {
  const sha = env.VERCEL_GIT_COMMIT_SHA || gitSha();
  return {
    version: sha ? sha.slice(0, 7) : "dev",
    builtAt: now.toISOString(),
    env: env.VERCEL_ENV || "local",
  };
}

export function deeraVersion() {
  const info = readBuildInfo();
  return {
    name: "deera-version",
    config() {
      return { define: { __DEERA_BUILD__: JSON.stringify(info) } };
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ version: info.version, builtAt: info.builtAt }),
      });
    },
  };
}
