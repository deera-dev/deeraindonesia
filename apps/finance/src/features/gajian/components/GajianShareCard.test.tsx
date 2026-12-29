import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
  fmtTanggal: vi.fn((v) => v || ""),
}));

import GajianShareCard from "./GajianShareCard";

const gajianDraft = {
  tanggal_sabtu: "2026-07-04",
  status: "draft",
};
const gajianFinal = {
  tanggal_sabtu: "2026-07-04",
  status: "final",
  total_gaji: 5000000,
  total_potong: 1000000,
  total_jahit: 2000000,
  total_finishing: 500000,
  total_request: 4800000,
  pettycash: 100000,
  tambahan: [],
  kasbon_deductions: [],
};

const totals = {
  gaji: 5000000,
  potong: 1000000,
  jahit: 2000000,
  finishing: 0,
  qa: 0,
  kreatif: 0,
  cmt: 0,
};
const perKaryawan = [
  [
    "BUDI",
    {
      total: 1500000,
      nama_bank: "BCA",
      no_rekening: "123",
      rincian: [{ label: "Jahit 10 pcs", sub: 200000 }],
    },
  ],
];

describe("GajianShareCard (draft mode)", () => {
  it("renders Ringkasan Gajian heading", () => {
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={perKaryawan as never}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={4500000}
      />,
    );
    expect(screen.getByText("RINGKASAN GAJIAN")).toBeInTheDocument();
    expect(screen.getByAltText("DEERA")).toBeInTheDocument();
  });

  it("renders tanggal_sabtu", () => {
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={perKaryawan as never}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={4500000}
      />,
    );
    expect(screen.getByText("2026-07-04")).toBeInTheDocument();
  });

  it("does not show FINAL badge in draft mode", () => {
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={perKaryawan as never}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={4500000}
      />,
    );
    expect(screen.queryByText("FINAL")).toBeNull();
  });

  it("shows FINAL badge in final mode", () => {
    render(
      <GajianShareCard
        gajian={gajianFinal as never}
        totals={totals}
        perKaryawan={[]}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={4800000}
      />,
    );
    expect(screen.getByText("FINAL")).toBeInTheDocument();
  });

  it("renders per-karyawan nama and rekening", () => {
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={perKaryawan as never}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={4500000}
      />,
    );
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.getByText(/BCA.*123/)).toBeInTheDocument();
  });

  it("renders tim rows with nonzero values", () => {
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={[]}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={4500000}
      />,
    );
    expect(screen.getByText("Tim Potong")).toBeInTheDocument();
    expect(screen.getByText("Tim Jahit")).toBeInTheDocument();
  });

  it("renders pettycash when > 0", () => {
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={[]}
        tambahan={[]}
        pettycash="200000"
        kasbonDeds={[]}
        totalRequest={4700000}
      />,
    );
    expect(screen.getByText("+ Petty Cash")).toBeInTheDocument();
  });

  it("renders kasbon deductions when > 0", () => {
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={[]}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[{ nama: "BUDI", jumlah: 300000 } as never]}
        totalRequest={4200000}
      />,
    );
    expect(screen.getByText(/Kasbon BUDI/)).toBeInTheDocument();
  });

  it("garis pemisah hanya saat tim berganti antar karyawan berurutan", () => {
    const perKaryawanMultiTim = [
      ["POTONG1", { total: 10000, tim: "potong", rincian: [] }],
      ["JAHIT1", { total: 20000, tim: "jahit", rincian: [] }],
      ["FIN1", { total: 30000, tim: "finishing", rincian: [{ label: "+ Beli Gas", sub: 100000 }] }],
    ];
    render(
      <GajianShareCard
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={perKaryawanMultiTim as never}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={4500000}
      />,
    );
    const rows = screen.getAllByTestId("gajian-karyawan");
    expect(rows[0].style.borderTop).toBe("");
    expect(rows[1].style.borderTop).toBe("2px solid rgb(26, 71, 42)");
    expect(rows[2].style.borderTop).toBe("2px solid rgb(26, 71, 42)");
    expect(screen.getByText("+ Beli Gas")).toBeInTheDocument();
  });

  it("forwards ref to container div", () => {
    const ref = React.createRef();
    render(
      <GajianShareCard
        ref={ref as never}
        gajian={gajianDraft as never}
        totals={totals}
        perKaryawan={[]}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
      />,
    );
    expect(ref.current).not.toBeNull();
  });

  it("shows the weekly total first and large", () => {
    render(
      <GajianShareCard
        gajian={gajianFinal as never}
        totals={totals}
        perKaryawan={[]}
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
      />,
    );
    const [main] = screen.getAllByText("Rp4800000");
    expect(main!.style.fontSize).toBe("34px");
    expect(main!.compareDocumentPosition(screen.getByText("RINCIAN PER TIM"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
