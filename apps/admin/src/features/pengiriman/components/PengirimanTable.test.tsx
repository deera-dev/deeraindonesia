import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { Pengiriman } from "../schema";
import PengirimanTable from "./PengirimanTable";

const shipment = {
  id: "pg1",
  pengiriman_no: "KRM-20260824-123",
  tanggal: "2026-08-24",
  nama_penerima: "Budi Santoso",
  no_telp_penerima: "081234567",
  alamat: "Jl. Mawar No. 1, Jakarta",
  jumlah_karung: 5,
  isi_karung: "Gamis campur",
  nama_ekspedisi: "JNE",
} as Pengiriman;

it("shows a shipment in columns, with the card's two controls", async () => {
  const on = {
    onSuratJalan: vi.fn(),
    onOldSuratJalan: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  };
  const { container } = render(<PengirimanTable list={[shipment]} {...on} />);
  expect(container.querySelector("tr[data-record='pg1']")).not.toBeNull();
  for (const name of [
    "24 Agustus 2026KRM-20260824-123",
    "Budi Santoso081234567",
    "Jl. Mawar No. 1, Jakarta",
    "5",
    "JNE",
    "Gamis campur",
  ]) {
    expect(screen.getAllByRole("cell").map((c) => c.textContent)).toContain(name);
  }
  await userEvent.click(screen.getByRole("button", { name: "Surat Jalan" }));
  expect(on.onSuratJalan).toHaveBeenCalledWith(shipment);
  await userEvent.click(screen.getByRole("button", { name: "Menu KRM-20260824-123" }));
  await userEvent.click(screen.getByText("Surat jalan lama"));
  expect(on.onOldSuratJalan).toHaveBeenCalledWith(shipment);
  await userEvent.click(screen.getByRole("button", { name: "Menu KRM-20260824-123" }));
  await userEvent.click(screen.getByText("Edit"));
  expect(on.onEdit).toHaveBeenCalledWith(shipment);
});
