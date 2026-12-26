import { fireEvent, render, screen } from "@testing-library/react";
import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import VendorInput from "./VendorInput";

const VENDORS = [
  { nama: "Bu Ani", lokasi: null },
  { nama: "Pak Ebot", lokasi: "Cideng" },
];

function Harness({ withLokasi = true, onLokasi = vi.fn() }) {
  const [nama, setNama] = useState("");
  const [lokasi, setLokasi] = useState("");
  return (
    <VendorInput
      vendors={VENDORS as never}
      nama={nama}
      onNamaChange={setNama}
      lokasi={lokasi}
      onLokasiChange={
        withLokasi
          ? (v) => {
              onLokasi(v);
              setLokasi(v);
            }
          : undefined
      }
    />
  );
}

describe("VendorInput", () => {
  it("daftar vendor tersimpan muncul sebagai pilihan", () => {
    render(<Harness />);
    const options = document.querySelectorAll("datalist option");
    expect([...options].map((o) => (o as HTMLInputElement).value)).toEqual(["Bu Ani", "Pak Ebot"]);
    expect(options[1].getAttribute("label")).toBe("Pak Ebot — Cideng");
  });

  it("pilih vendor yang sudah ada -> lokasi terisi otomatis & tanda 'Vendor tersimpan'", () => {
    const onLokasi = vi.fn();
    render(<Harness onLokasi={onLokasi} />);
    fireEvent.change(screen.getByLabelText("Nama Vendor *"), { target: { value: "pak ebot" } });
    expect(onLokasi).toHaveBeenCalledWith("Cideng");
    expect(screen.getByLabelText("Lokasi Vendor (info internal, tidak dicetak)")).toHaveValue(
      "Cideng",
    );
    expect(screen.getByText("Vendor tersimpan")).toBeInTheDocument();
  });

  it("vendor baru -> keterangan otomatis tersimpan, lokasi tidak diubah", () => {
    const onLokasi = vi.fn();
    render(<Harness onLokasi={onLokasi} />);
    fireEvent.change(screen.getByLabelText("Nama Vendor *"), { target: { value: "Mang Udin" } });
    expect(onLokasi).not.toHaveBeenCalled();
    expect(screen.getByText(/Vendor baru, otomatis tersimpan/)).toBeInTheDocument();
  });

  it("tanpa onLokasiChange -> kolom lokasi tidak ditampilkan", () => {
    render(<Harness withLokasi={false} />);
    expect(screen.queryByText(/Lokasi Vendor/)).toBeNull();
  });
});
