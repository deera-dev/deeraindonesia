import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/edgeFunction", () => ({ invokeEdgeFunction: vi.fn() }));

import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchMyNotifications, markNotificationRead, markNotificationsSeen } from "./api";

beforeEach(() => vi.mocked(invokeEdgeFunction).mockReset());

describe("notifikasi api", () => {
  it("fetchMyNotifications minta daftar notifikasi lewat admin-laporan", async () => {
    vi.mocked(invokeEdgeFunction).mockResolvedValue([{ id: "1" }]);
    expect(await fetchMyNotifications(50)).toEqual([{ id: "1" }]);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("admin-laporan", "notif-list", { limit: 50 });
  });
  it("fetchMyNotifications melempar error", async () => {
    vi.mocked(invokeEdgeFunction).mockRejectedValueOnce(new Error("x"));
    await expect(fetchMyNotifications()).rejects.toThrow("x");
  });
  it("markNotificationsSeen menandai semua sudah dilihat", async () => {
    vi.mocked(invokeEdgeFunction).mockResolvedValue({ ok: true });
    await markNotificationsSeen();
    expect(invokeEdgeFunction).toHaveBeenCalledWith("admin-laporan", "notif-seen");
  });
  it("markNotificationRead mengirim id", async () => {
    vi.mocked(invokeEdgeFunction).mockResolvedValue({ ok: true });
    await markNotificationRead("abc");
    expect(invokeEdgeFunction).toHaveBeenCalledWith("admin-laporan", "notif-read", { id: "abc" });
  });
});
