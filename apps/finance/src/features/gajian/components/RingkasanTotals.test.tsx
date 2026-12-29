import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: (v) => `Rp${v}`,
}));

import RingkasanTotals from "./RingkasanTotals";

const gajian = { status: "draft", tambahan: [] as unknown[], kasbon_deductions: [] as unknown[] };
const v = (over = {}) => ({
  isFinal: false,
  totals: { gaji: 3000, potong: 1000, jahit: 2000, finishing: 0 },
  loadingTotals: false,
  totalGaji: 3000,
  pettycash: 500,
  fullTambahan: [
    { label: "Beli Gas", jumlah: 100000 },
    { label: "Kosong", jumlah: 0 },
  ],
  sKasbonDed: 0,
  totalRequest: 103500,
  ...over,
});

describe("RingkasanTotals", () => {
  it("total per tim (hanya yang > 0), pettycash, tambahan > 0 dan total mingguan", () => {
    render(<RingkasanTotals gajian={gajian as never} v={v() as never} />);
    expect(screen.getByText("Tim Potong")).toBeInTheDocument();
    expect(screen.getByText("Tim Jahit")).toBeInTheDocument();
    expect(screen.queryByText("Tim Finishing")).toBeNull();
    expect(screen.getByText(/Petty Cash/)).toBeInTheDocument();
    expect(screen.getByText("+ Beli Gas")).toBeInTheDocument();
    expect(screen.queryByText("+ Kosong")).toBeNull();
    expect(screen.getByText("Rp103500")).toBeInTheDocument();
  });

  it("potongan kasbon tampil saat > 0; memuat saat loadingTotals", () => {
    const { rerender } = render(
      <RingkasanTotals gajian={gajian as never} v={v({ sKasbonDed: 20000 }) as never} />,
    );
    expect(screen.getByText("−Rp20000")).toBeInTheDocument();
    rerender(<RingkasanTotals gajian={gajian as never} v={v({ loadingTotals: true }) as never} />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("status final: angka dari data tersimpan", () => {
    const final = {
      status: "final",
      total_potong: 700,
      pettycash: 0,
      tambahan: [{ label: "Gas", jumlah: 5 }],
      kasbon_deductions: [{ nama: "Budi", jumlah: 9 }],
    };
    render(
      <RingkasanTotals gajian={final as never} v={v({ isFinal: true, pettycash: 0 }) as never} />,
    );
    expect(screen.getByText("Rp700")).toBeInTheDocument();
    expect(screen.getByText("+ Gas")).toBeInTheDocument();
    expect(screen.getByText("− Kasbon Budi")).toBeInTheDocument();
  });
});
