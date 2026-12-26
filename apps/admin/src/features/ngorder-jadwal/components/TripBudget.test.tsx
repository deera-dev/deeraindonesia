import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TripBudget from "./TripBudget";

const BASE = {
  id: "t1",
  nama: "Ngorder",
  tanggal_mulai: "2026-12-28",
  tanggal_selesai: "2026-12-28",
  status: "rencana",
  toko: [],
  sampel: [],
};

describe("TripBudget", () => {
  it("menampilkan modal awal, terpakai dan sisa per kategori biaya", () => {
    render(
      <TripBudget
        trip={
          {
            ...BASE,
            modal_awal: 500000,
            biaya: [
              { id: "b1", tanggal: "2026-12-28", kategori: "bensin", jumlah: 100000 } as never,
            ],
          } as never
        }
      />,
    );
    expect(screen.getByText("Awal")).toBeInTheDocument();
    expect(screen.getByText(/Rp\s?500\.000/)).toBeInTheDocument();
    expect(screen.getByText(/Rp\s?400\.000/)).toBeInTheDocument();
  });

  it("sisa minus ditandai merah", () => {
    render(
      <TripBudget
        trip={
          {
            ...BASE,
            modal_awal: 50000,
            biaya: [{ id: "b1", tanggal: "2026-12-28", kategori: "makan", jumlah: 80000 } as never],
          } as never
        }
      />,
    );
    const sisa = screen.getByText("Sisa").nextElementSibling;
    expect(sisa).toHaveClass("text-aurum-danger");
  });
});
