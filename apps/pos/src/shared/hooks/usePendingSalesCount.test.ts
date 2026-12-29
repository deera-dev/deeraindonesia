import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../lib/db";
import { countPendingSales, usePendingSalesCount } from "./usePendingSalesCount";

describe("usePendingSalesCount", () => {
  beforeEach(async () => {
    await db.sales.clear();
  });

  it("menghitung transaksi menunggu dan gagal kirim yang masih akan dikirim ulang", async () => {
    await db.sales.bulkAdd([
      { status: "pending", created_at: "a", date: "2026-12-27" },
      { status: "error", client_ref: "r1", created_at: "b", date: "2026-12-27" },
      { status: "error", created_at: "c", date: "2026-12-27" },
      { status: "synced", created_at: "d", date: "2026-12-27" },
    ] as never);
    expect(await countPendingSales()).toBe(2);
  });

  it("ikut berubah saat transaksi tersimpan lalu terkirim", async () => {
    const { result } = renderHook(() => usePendingSalesCount());
    expect(result.current).toBe(0);
    let id = 0;
    await act(async () => {
      id = (await db.sales.add({
        status: "pending",
        created_at: "a",
        date: "2026-12-27",
      } as never)) as number;
    });
    await waitFor(() => expect(result.current).toBe(1));
    await act(async () => {
      await db.sales.update(id, { status: "synced" });
    });
    await waitFor(() => expect(result.current).toBe(0));
  });
});
