import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({ useStokBahan: vi.fn() }));

import { useStokBahan } from "../hooks";
import type { StokBahanRow } from "../schema";
import StokPanel from "./StokPanel";

const stok = (nama_bahan: string, stok_sisa: number, total_masuk = 0, total_keluar = 0) => ({
  nama_bahan,
  satuan: "yard",
  stok_sisa,
  total_masuk,
  total_keluar,
});
const show = (data: StokBahanRow[], loading = false) => {
  vi.mocked(useStokBahan).mockReturnValue({ data, loading });
  render(<StokPanel />);
};

describe("StokPanel", () => {
  it("shows loading text while loading", () => {
    show([], true);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows empty message when no data", () => {
    show([]);
    expect(screen.getByText("Belum ada data bahan.")).toBeInTheDocument();
  });

  it("shows what is left, came in and was used", () => {
    show([stok("Wolfis", 10.5, 20, 9.5)]);
    expect(screen.getByText("10,5 yard")).toBeInTheDocument();
    expect(screen.getByText("Masuk 20, kepakai 9,5")).toBeInTheDocument();
  });

  it("puts stock below zero on top, the lowest first, in red", () => {
    show([stok("Katun", 7), stok("Sifon", -2), stok("Wolfis", -30), stok("Rayon", 0)]);
    const minus = screen.getByRole("region", { name: "Stok minus" });
    expect(minus.textContent).toMatch(/Wolfis.*Sifon/);
    expect(within(minus).getByText("-2 yard").className).toContain("danger");
    const rest = within(screen.getByRole("region", { name: "Stok ada" }));
    expect(rest.getByText("0 yard").className).toContain("warning");
    expect(rest.getByText("7 yard").className).not.toMatch(/danger|warning/);
  });

  it("finds a fabric by name", async () => {
    show([stok("Katun", 7), stok("Sifon", -2)]);
    await userEvent.type(screen.getByPlaceholderText("Cari bahan"), "kat");
    expect(screen.getByText("Katun")).toBeInTheDocument();
    expect(screen.queryByText("Sifon")).not.toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText("Cari bahan"), "xx");
    expect(screen.getByText("Nggak ada bahan yang cocok.")).toBeInTheDocument();
  });
});
