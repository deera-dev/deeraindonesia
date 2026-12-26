import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({
  useStokBahan: vi.fn(),
}));

import { useStokBahan } from "../hooks";
import StokPanel from "./StokPanel";

describe("StokPanel", () => {
  it("shows loading text while loading", () => {
    vi.mocked(useStokBahan).mockReturnValue({ data: [], loading: true });
    render(<StokPanel />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows empty message when no data", () => {
    vi.mocked(useStokBahan).mockReturnValue({ data: [], loading: false });
    render(<StokPanel />);
    expect(screen.getByText("Belum ada data bahan.")).toBeInTheDocument();
  });

  it("renders stok rows with nama_bahan and satuan", () => {
    vi.mocked(useStokBahan).mockReturnValue({
      loading: false,
      data: [
        {
          nama_bahan: "Wolfis",
          satuan: "yard",
          stok_sisa: 10.5,
          total_masuk: 20,
          total_keluar: 9.5,
        },
        { nama_bahan: "Sifon", satuan: "meter", stok_sisa: 0, total_masuk: 5, total_keluar: 5 },
      ],
    });
    render(<StokPanel />);
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
    expect(screen.getByText("Sifon")).toBeInTheDocument();
    expect(screen.getByText("yard")).toBeInTheDocument();
  });

  it("shows stok_sisa with 2 decimal places", () => {
    vi.mocked(useStokBahan).mockReturnValue({
      loading: false,
      data: [{ nama_bahan: "X", satuan: "yard", stok_sisa: 7, total_masuk: 12, total_keluar: 5 }],
    });
    render(<StokPanel />);
    expect(screen.getByText("7.00")).toBeInTheDocument();
  });

  it("applies red color class for negative stok", () => {
    vi.mocked(useStokBahan).mockReturnValue({
      loading: false,
      data: [{ nama_bahan: "X", satuan: "yard", stok_sisa: -2, total_masuk: 0, total_keluar: 2 }],
    });
    render(<StokPanel />);
    const sisa = screen.getByText("-2.00");
    expect(sisa.className).toContain("danger");
  });

  it("applies amber color class for zero stok", () => {
    vi.mocked(useStokBahan).mockReturnValue({
      loading: false,
      data: [{ nama_bahan: "X", satuan: "yard", stok_sisa: 0, total_masuk: 5, total_keluar: 5 }],
    });
    render(<StokPanel />);
    const sisa = screen.getByText("0.00");
    expect(sisa.className).toContain("warning");
  });

  it("shows Masuk and Keluar values", () => {
    vi.mocked(useStokBahan).mockReturnValue({
      loading: false,
      data: [{ nama_bahan: "X", satuan: "yard", stok_sisa: 3, total_masuk: 10, total_keluar: 7 }],
    });
    render(<StokPanel />);
    expect(screen.getByText("10.00")).toBeInTheDocument();
    expect(screen.getByText("7.00")).toBeInTheDocument();
  });
});
