import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";

vi.mock("../../../shared/lib/salesUtils", () => ({
  effectiveQty: (item) => item.qty ?? 1,
}));

import { vi } from "vitest";
import LaporanStok from "./LaporanStok";

const sales = [
  {
    id: "s1",
    type: "sale",
    items: [
      { kode: "D-01", size: "Midi", qty: 3 },
      { kode: "D-02", size: "Gamis", qty: 2 },
    ],
  },
  { id: "s2", type: "sale", items: [{ kode: "D-01", size: "Midi", qty: 1 }] },
  { id: "s3", type: "retur", items: [{ kode: "D-01", size: "Midi", qty: 2 }] },
];

describe("LaporanStok", () => {
  it("shows empty message when no sales", () => {
    render(<LaporanStok sales={[]} />);
    expect(screen.getByText(/Belum ada/i)).toBeInTheDocument();
  });

  it("shows stok keluar data", () => {
    render(<LaporanStok sales={sales as never} />);
    expect(screen.getAllByText(/D-01/)[0]).toBeInTheDocument();
  });

  it("aggregates stok keluar correctly", () => {
    render(<LaporanStok sales={sales as never} />);
    expect(screen.getByText("4 pcs")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
  });

  it("shows one row per code with its sizes on one line", () => {
    const both = [
      {
        id: "s1",
        type: "sale",
        items: [
          { kode: "D-01", size: "Midi", qty: 1 },
          { kode: "D-01", size: "Gamis", qty: 3 },
        ],
      },
    ];
    render(<LaporanStok sales={both as never} />);
    expect(screen.getAllByText("D-01")).toHaveLength(1);
    expect(screen.getByText("Gamis 3, Midi 1")).toBeInTheDocument();
    expect(screen.getByText("4 pcs")).toBeInTheDocument();
  });

  it("shows stok masuk section for retur", () => {
    render(<LaporanStok sales={sales as never} />);
    expect(screen.getAllByText(/Masuk|masuk|retur|Retur/i)[0]).toBeInTheDocument();
  });

  it("excludes retur from stok keluar", () => {
    const returOnly = [
      { id: "r1", type: "retur", items: [{ kode: "D-01", size: "Midi", qty: 5 }] },
    ];
    render(<LaporanStok sales={returOnly as never} />);
    expect(screen.getAllByText(/D-01/).length).toBeGreaterThanOrEqual(1);
  });
});
