import { describe, expect, it, vi } from "vitest";
import { publicEnv, readArgs } from "../apps.js";
import { missingOrDifferent, viteValues } from "../check-values.mjs";
import { deployedCommit, watchedPaths } from "../needs-deploy.mjs";

describe("readArgs", () => {
  it("keeps the live address and the -dev address apart", () => {
    expect(readArgs(["pos"])).toMatchObject({
      host: "pos.deera.id",
      workerName: "deera-pos",
      attach: false,
    });
    expect(readArgs(["pos", "--dev", "--attach"])).toMatchObject({
      host: "pos-dev.deera.id",
      workerName: "deera-pos-dev",
      attach: true,
    });
  });

  it("refuses an unknown app", () => {
    expect(() => readArgs(["kasir"])).toThrow(/Unknown app/);
  });
});

describe("deployedCommit", () => {
  it("reads the commit from the version that serves the app", () => {
    const run = vi
      .fn()
      .mockReturnValueOnce({ versions: [{ version_id: "v1", percentage: 100 }] })
      .mockReturnValueOnce({ annotations: { "workers/tag": "abc123" } });
    expect(deployedCommit("deera-pos", run)).toBe("abc123");
    expect(run.mock.calls[1][0]).toContain("v1");
  });

  it("is empty for an app that is not on Cloudflare yet", () => {
    expect(deployedCommit("deera-pos", () => null)).toBeNull();
  });
});

describe("watchedPaths", () => {
  it("watches one app, the shared code and the hosting files", () => {
    expect(watchedPaths("pos")).toEqual(
      expect.arrayContaining(["apps/pos", "packages/shared", "package-lock.json", "cloudflare"]),
    );
    expect(watchedPaths("pos").join()).not.toContain("apps/admin");
  });
});

describe("build values", () => {
  it("names the live values that a build lacks, not the extra ones it has", () => {
    const live = viteValues('{MODE:"production",VITE_A:"1",VITE_B:`2`}');
    expect(live).toEqual({ VITE_A: "1", VITE_B: "2" });
    expect(missingOrDifferent(live, { VITE_A: "1", VITE_C: "3" })).toEqual(["VITE_B"]);
  });

  it("holds only values that the browser gets anyway", () => {
    expect(Object.keys(publicEnv()).every((name) => name.startsWith("VITE_"))).toBe(true);
  });
});
