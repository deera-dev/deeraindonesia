import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchProductionVersion = vi.fn();

async function loadHook(env: string) {
  vi.resetModules();
  vi.doMock("../lib/appVersion", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../lib/appVersion")>()),
    currentBuild: { version: "aaa1111", builtAt: "2026-12-25T07:00:00.000Z", env },
    fetchProductionVersion,
  }));
  return (await import("./useAppVersion")).useAppVersion;
}

beforeEach(() => fetchProductionVersion.mockReset());

describe("useAppVersion", () => {
  it("reads the production version and flags a newer one", async () => {
    fetchProductionVersion.mockResolvedValue({
      version: "bbb2222",
      builtAt: "2026-12-25T08:00:00.000Z",
    });
    const useAppVersion = await loadHook("production");
    const { result } = renderHook(() => useAppVersion("finance"));
    await waitFor(() => expect(result.current.production).not.toBeNull());
    expect(fetchProductionVersion).toHaveBeenCalledWith("finance");
    expect(result.current.updateAvailable).toBe(true);
  });

  it("does not check when the build has no version marker", async () => {
    const useAppVersion = await loadHook("unknown");
    const { result } = renderHook(() => useAppVersion("pos"));
    expect(result.current.isChecking).toBe(true);
    expect(fetchProductionVersion).not.toHaveBeenCalled();
  });
});
