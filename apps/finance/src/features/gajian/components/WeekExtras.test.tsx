import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils.jsx";

vi.mock("../../pettycash/hooks", () => ({
  usePettycashAll: () => ({ saldo: -85000, loading: false }),
}));
const api = vi.hoisted(() => ({
  fetchGajianDetail: vi.fn(),
  fetchGajianTotals: vi.fn(async () => ({ gaji: 1000000, jahit: 1000000 })),
  fetchKaryawanIdsInGajian: vi.fn(async () => []),
  saveGajianRequest: vi.fn(),
}));
vi.mock("../api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api")>()),
  ...api,
}));

import { useGajianDetail, useRingkasanValues } from "../hooks";
import type { GajianMinggu } from "../schema";
import { useRingkasanDraftStore } from "../store";
import WeekExtras from "./WeekExtras";

let week: GajianMinggu;
beforeEach(() => {
  vi.clearAllMocks();
  useRingkasanDraftStore.setState({ drafts: {} });
  week = { id: "g1", tanggal_sabtu: "2027-01-02", status: "draft", tambahan: [] };
  api.fetchGajianDetail.mockImplementation(async () => week);
  api.saveGajianRequest.mockImplementation(async (_id, request) => {
    week = { ...week, tambahan: request.tambahan, pettycash: request.pettycash };
  });
});

function Page() {
  const { gajian } = useGajianDetail("g1");
  return gajian ? <Loaded gajian={gajian} /> : null;
}
function Loaded({ gajian }: { gajian: GajianMinggu }) {
  const v = useRingkasanValues("g1", gajian);
  return (
    <>
      <output>{v.ready ? v.totalRequest : "..."}</output>
      <WeekExtras gajianId="g1" v={v} />
    </>
  );
}
const open = async () => {
  render(<Page />, { wrapper: createWrapper() });
  await screen.findByText("1085000");
};
const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe("WeekExtras", () => {
  it("is closed with its sum in sight, and saves what is tapped by itself", async () => {
    await open();
    expect(screen.getByText("Belum ada")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Gas, ATK, dan tambahan"));
    fireEvent.click(screen.getByRole("button", { name: "Beli Gas Rp 100.000" }));
    await waitFor(() => expect(api.saveGajianRequest).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(api.saveGajianRequest.mock.calls[0]?.[1]).toMatchObject({
      pettycash: 85000,
      tambahan: [{ label: "Beli Gas", jumlah: 100000 }],
      totalRequest: 1185000,
    });
    expect(await screen.findByText("1185000")).toBeInTheDocument();
    expect(screen.getByText("Tersimpan otomatis.")).toBeInTheDocument();
  });

  it("only opening it saves nothing", async () => {
    await open();
    fireEvent.click(screen.getByText("Gas, ATK, dan tambahan"));
    await wait(1400);
    expect(api.saveGajianRequest).not.toHaveBeenCalled();
  });

  it("does not send typing left on this phone before it has been seen", async () => {
    useRingkasanDraftStore.setState({ drafts: { g1: { beliGasEnabled: true } } } as never);
    render(<Page />, { wrapper: createWrapper() });
    await screen.findByText("1185000");
    await wait(1400);
    expect(api.saveGajianRequest).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Gas, ATK, dan tambahan"));
    await waitFor(() => expect(api.saveGajianRequest).toHaveBeenCalledTimes(1), { timeout: 3000 });
  });
});
