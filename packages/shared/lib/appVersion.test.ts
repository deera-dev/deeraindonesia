import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./edgeFunction", () => ({ invokeEdgeFunction: vi.fn() }));

import {
  currentBuild,
  fetchProductionVersion,
  formatVersion,
  installStaleChunkReload,
  isUpdateAvailable,
} from "./appVersion";
import { invokeEdgeFunction } from "./edgeFunction";

const invoke = vi.mocked(invokeEdgeFunction);
const prodBuild = { version: "aaa1111", builtAt: "2026-12-25T07:00:00.000Z", env: "production" };

beforeEach(() => vi.clearAllMocks());

describe("currentBuild", () => {
  it("marks the build unknown when no marker is defined", () => {
    expect(currentBuild).toEqual({ version: "dev", builtAt: "", env: "unknown" });
  });
});

describe("isUpdateAvailable", () => {
  it("is true when production holds a newer build", () => {
    expect(
      isUpdateAvailable(prodBuild, { version: "bbb2222", builtAt: "2026-12-25T08:00:00.000Z" }),
    ).toBe(true);
  });

  it("is false for the same version, an older build or nothing stored", () => {
    expect(
      isUpdateAvailable(prodBuild, { version: "aaa1111", builtAt: "2026-12-25T09:00:00Z" }),
    ).toBe(false);
    expect(
      isUpdateAvailable(prodBuild, { version: "ccc3333", builtAt: "2026-12-25T06:00:00Z" }),
    ).toBe(false);
    expect(isUpdateAvailable(prodBuild, null)).toBe(false);
  });

  it("never asks a local build to reload", () => {
    expect(
      isUpdateAvailable(
        { ...prodBuild, env: "local" },
        { version: "bbb2222", builtAt: "2026-12-25T08:00:00Z" },
      ),
    ).toBe(false);
  });
});

describe("formatVersion", () => {
  it("shows the build time in WIB with the short code", () => {
    expect(formatVersion("aaa1111", "2026-12-25T07:05:00.000Z")).toMatch(
      /25 Des 2026.*14[.:]05 · aaa1111/,
    );
  });

  it("labels local builds", () => {
    expect(formatVersion("dev", "")).toBe("dev (lokal)");
  });
});

describe("fetchProductionVersion", () => {
  it("asks the app-version function for the app", async () => {
    invoke.mockResolvedValueOnce({ version: "bbb2222", builtAt: "2026-12-25T08:00:00Z" });
    await expect(fetchProductionVersion("pos")).resolves.toEqual({
      version: "bbb2222",
      builtAt: "2026-12-25T08:00:00Z",
    });
    expect(invoke).toHaveBeenCalledWith("app-version", "latest", { app: "pos" }, expect.anything());
  });

  it("maps the stored row through its schema", () => {
    invoke.mockResolvedValueOnce(null);
    fetchProductionVersion("admin");
    const schema = invoke.mock.calls[0]?.[3] as { parse: (v: unknown) => unknown };
    expect(schema.parse({ version: "x", built_at: "2026-12-25T08:00:00Z" })).toEqual({
      version: "x",
      builtAt: "2026-12-25T08:00:00Z",
    });
    expect(schema.parse(null)).toBeNull();
  });
});

describe("installStaleChunkReload", () => {
  it("reloads once when an old chunk can no longer be loaded", () => {
    const reload = vi.fn();
    Object.defineProperty(window, "location", { value: { reload }, configurable: true });
    sessionStorage.clear();
    installStaleChunkReload();
    window.dispatchEvent(new Event("vite:preloadError", { cancelable: true }));
    window.dispatchEvent(new Event("vite:preloadError", { cancelable: true }));
    expect(reload).toHaveBeenCalledOnce();
  });
});
