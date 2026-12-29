import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue("data:image/png;base64,abc"),
}));

import { toPng } from "html-to-image";
import { buildShareText, buildWeeklyData, summarize } from "../utils";
import KeuanganExport from "./KeuanganExport";

const sales = [
  {
    id: "s1",
    type: "sale",
    date: "2026-07-04",
    total: 100000,
    discount: 0,
    items: [{ kode: "D-01", size: "Midi", harga: 100000, hpp: 80000, qty: 1 }],
  },
];

afterEach(() => vi.unstubAllGlobals());

describe("KeuanganExport", () => {
  it("Simpan PNG memotret lembar laporan gaya surat jalan, lalu lembarnya dilepas", async () => {
    HTMLAnchorElement.prototype.click = vi.fn();
    const user = userEvent.setup();
    render(<KeuanganExport sales={sales as never} />);
    expect(screen.queryByText("LAPORAN KEUANGAN")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Simpan PNG" }));
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    expect(vi.mocked(toPng).mock.calls[0][0]).toHaveTextContent("LAPORAN KEUANGAN");
    await waitFor(() => expect(screen.queryByText("LAPORAN KEUANGAN")).toBeNull());
  });

  it("Bagikan mengirim teks ringkasan yang sama", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { share }));
    render(<KeuanganExport sales={sales as never} />);
    await userEvent.click(screen.getByRole("button", { name: "Bagikan" }));
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith({
        title: "Laporan Keuangan Deera",
        text: buildShareText(summarize(sales as never), buildWeeklyData(sales as never)),
      }),
    );
  });

  it("tanpa transaksi, kedua tombol mati", () => {
    render(<KeuanganExport sales={[]} />);
    expect(screen.getByRole("button", { name: "Simpan PNG" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Bagikan" })).toBeDisabled();
  });
});
