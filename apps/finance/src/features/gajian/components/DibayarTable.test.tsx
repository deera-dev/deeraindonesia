import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { RingkasanValues } from "../hooks";
import DibayarTable from "./DibayarTable";
import { toPerson } from "./PersonParts";

const setKasbonDeds = vi.fn();
const v = {
  isFinal: false,
  shareKasbonDeds: [{ kasbon_id: "kb1", karyawan_id: "k1", nama: "ANI", jumlah: 100000 }],
  kasbon: [{ id: "kb1", karyawan_id: "k1", sisa: 700000, cicilan: [], karyawan: { nama: "ANI" } }],
  kasbonDeds: { kb1: "100000" },
  setKasbonDeds,
} as unknown as RingkasanValues;
const people = [
  toPerson(
    "ANI",
    {
      tim: "jahit",
      nama_bank: "BCA",
      no_rekening: "123",
      total: 500000,
      rincian: [{ label: "D-01, 20 pcs", sub: 500000 }],
    },
    0,
    v,
  ),
  toPerson("RINI", { tim: "qc", total: 300000, rincian: [] }, 0, v),
];

describe("DibayarTable", () => {
  it("shows bank, amount after the cut, and the choices for the kasbon", async () => {
    render(<DibayarTable teams={["jahit", "qc"]} people={people} v={v} />);
    const ani = screen.getByRole("row", { name: /ANI/ });
    expect(ani).toHaveTextContent("BCA 123");
    expect(ani).toHaveTextContent("Rp 400.000");
    expect(screen.getByRole("row", { name: /RINI/ })).toHaveTextContent("Belum ada nomor rekening");
    expect(screen.getByRole("rowheader", { name: "Dibayar ke Tim QC" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lunasi" }));
    expect(setKasbonDeds).toHaveBeenCalled();
  });

  it("opens and closes the details under the row", async () => {
    render(<DibayarTable teams={["jahit", "qc"]} people={people} v={v} />);
    await userEvent.click(screen.getByRole("button", { name: "Lihat rincian ANI" }));
    expect(screen.getByText("D-01, 20 pcs")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Rp 400.000"));
    expect(screen.queryByText("D-01, 20 pcs")).toBeNull();
  });
});
