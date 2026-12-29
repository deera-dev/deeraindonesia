import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import PettycashShareCard from "./PettycashShareCard";

const ROWS = [
  { id: "1", tanggal: "2026-12-02", jenis: "isi", jumlah: 500000, keterangan: "Isi saldo" },
  { id: "2", tanggal: "2026-12-03", jenis: "keluar", jumlah: 25000, kategori: "Bensin" },
  { id: "3", tanggal: "2026-12-04", jenis: "keluar", jumlah: 1000 },
];

describe("PettycashShareCard", () => {
  it("kop gaya surat jalan, periode, saldo dan transaksi", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <PettycashShareCard
        ref={ref as never}
        rows={ROWS as never}
        fromDate="2026-12-01"
        toDate="2026-12-31"
        saldo={474000}
      />,
    );
    expect(ref.current!.style.width).toBe("320px");
    expect(screen.getByText("PETTY CASH")).toBeInTheDocument();
    expect(screen.getByText("Laporan internal Deera Indonesia")).toBeInTheDocument();
    expect(screen.getByText("Saldo Sekarang")).toBeInTheDocument();
    expect(screen.getByText(/474\.000/)).toBeInTheDocument();
    expect(screen.getByText("TRANSAKSI (3)")).toBeInTheDocument();
    expect(screen.getByText("Isi saldo")).toBeInTheDocument();
    expect(screen.getByText(/^\+Rp\s*500\.000/)).toBeInTheDocument();
    expect(screen.getByText("Bensin")).toBeInTheDocument();
    expect(screen.getByText(/^-Rp\s*25\.000/)).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("satu tanggal, saldo minus dan tanpa transaksi", () => {
    render(
      <PettycashShareCard rows={[]} fromDate="2026-12-01" toDate="2026-12-01" saldo={-5000} />,
    );
    expect(screen.queryByText(/TRANSAKSI/)).toBeNull();
    expect(screen.getByText(/5\.000/).style.color).toBe("rgb(183, 28, 28)");
  });

  it("shows the balance much larger than everything else, on one line", () => {
    const size = (saldo: number) => {
      const { container, unmount } = render(
        <PettycashShareCard
          rows={ROWS as never}
          fromDate="2026-12-01"
          toDate="2026-12-31"
          saldo={saldo}
        />,
      );
      const amount = screen.getByText("Saldo Sekarang").nextElementSibling as HTMLElement;
      const others = [...container.querySelectorAll<HTMLElement>("[style]")]
        .filter((el) => el !== amount)
        .map((el) => Number.parseFloat(el.style.fontSize) || 0);
      const result = { px: Number.parseFloat(amount.style.fontSize), other: Math.max(...others) };
      expect(amount.style.whiteSpace).toBe("nowrap");
      expect(result.px * (amount.textContent?.length ?? 0)).toBeLessThanOrEqual(480);
      unmount();
      return result;
    };
    const usual = size(3456000);
    expect(usual.px).toBe(34);
    expect(usual.px).toBeGreaterThan(usual.other * 2);
    expect(size(-1234567890).px).toBeGreaterThan(usual.other * 1.5);
  });
});
