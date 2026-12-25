import { describe, expect, it } from "vitest";
import { deeraVersion, readBuildInfo } from "./versionPlugin";

describe("readBuildInfo", () => {
  it("uses the Vercel commit and environment when present", () => {
    const info = readBuildInfo(
      { VERCEL_GIT_COMMIT_SHA: "abcdef1234567", VERCEL_ENV: "production" },
      new Date("2026-12-25T07:00:00Z"),
    );
    expect(info).toEqual({
      version: "abcdef1",
      builtAt: "2026-12-25T07:00:00.000Z",
      env: "production",
    });
  });

  it("marks builds outside Vercel as local", () => {
    expect(readBuildInfo({}).env).toBe("local");
  });
});

describe("deeraVersion", () => {
  it("defines the build constant and emits version.json", () => {
    const plugin = deeraVersion();
    const config = plugin.config();
    const info = JSON.parse(config.define.__DEERA_BUILD__);
    expect(info).toHaveProperty("version");
    const emitted = [];
    plugin.generateBundle.call({ emitFile: (f) => emitted.push(f) });
    expect(emitted[0].fileName).toBe("version.json");
    expect(JSON.parse(emitted[0].source)).toEqual({
      version: info.version,
      builtAt: info.builtAt,
    });
  });
});
