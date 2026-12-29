import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import TripBiayaSection from "./TripBiayaSection";

vi.mock("../hooks", async () => await vi.importActual<Record<string, unknown>>("../utils"));

const trip = {
  id: "t1",
  tanggal_mulai: "2020-01-05",
  tanggal_selesai: "2020-01-06",
  biaya: [{ id: "x", tanggal: "2020-01-05", kategori: "makan", jumlah: 50000, catatan: "" }],
};

it("pilih jenis, isi jumlah, catat: yang tersimpan sama seperti sebelumnya", () => {
  const save = vi.fn();
  render(<TripBiayaSection trip={trip as never} save={save} />);
  const add = screen.getByRole("button", { name: "+ Catat Biaya" });
  expect(add).toBeDisabled();
  expect(screen.getByRole("button", { name: "Bensin" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Tol" }));
  fireEvent.change(screen.getByLabelText("Jumlah"), { target: { value: "75000" } });
  fireEvent.click(add);
  expect(save).toHaveBeenCalledWith({
    biaya: [
      trip.biaya[0],
      {
        id: expect.any(String),
        tanggal: "2020-01-05",
        kategori: "tol",
        jumlah: 75000,
        catatan: "",
      },
    ],
  });
  expect(screen.getByText("5 Jan 2020")).toBeInTheDocument();
});
