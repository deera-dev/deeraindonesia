import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const mockUpdateHargaUpah = vi.fn();
const mockUpdateQtyKirim = vi.fn();
vi.mock("../hooks", () => ({
  useUpdateHargaUpahKirim: () => ({ updateHargaUpah: mockUpdateHargaUpah, saving: false }),
  useUpdateQtyKirimCmtJahit: () => ({ updateQtyKirim: mockUpdateQtyKirim, saving: false }),
}));

vi.mock("./KasbonVendorForm", () => ({
  default: ({ namaVendor, onDone }) => (
    <div data-testid="kasbon-form">
      <span>{namaVendor}</span>
      <button onClick={onDone}>Tutup Form</button>
    </div>
  ),
}));

import CmtJahitCard from "./CmtJahitCard";

const GROUP = (o = {}) => ({
  kirimNo: "CMT-1",
  namaVendor: "Vendor A",
  tanggalKirim: "2026-11-19",
  estimasiSelesai: null,
  hargaUpah: 0,
  status: "dikirim",
  rows: [
    {
      id: "r1",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      qty: 10,
      qty_setor: null,
      status: "dikirim",
    },
    {
      id: "r2",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "PUTIH",
      qty: 5,
      qty_setor: null,
      status: "dikirim",
    },
  ],
  ...o,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockUpdateHargaUpah.mockResolvedValue(undefined);
  mockUpdateQtyKirim.mockResolvedValue(undefined);
});

describe("CmtJahitCard", () => {
  it("status dikirim -> tombol Setor & Batalkan muncul", () => {
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.getByText("Terima dari CMT")).toBeInTheDocument();
    expect(screen.getByText("Batalkan")).toBeInTheDocument();
  });

  it("status selain dikirim -> tombol Setor/Batalkan tidak muncul", () => {
    render(
      <CmtJahitCard
        group={GROUP({ status: "setor" }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByText("Terima dari CMT")).toBeNull();
    expect(screen.queryByText("Batalkan")).toBeNull();
  });

  it("tombol Surat Jalan selalu muncul, memanggil onSuratJalan dengan group", () => {
    const onSuratJalan = vi.fn();
    render(
      <CmtJahitCard
        group={GROUP({ status: "selesai" }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={onSuratJalan}
      />,
    );
    fireEvent.click(screen.getByText("Surat Jalan"));
    expect(onSuratJalan).toHaveBeenCalledWith(GROUP({ status: "selesai" }));
  });

  it("upah 0 -> input kosong-nilai 0, tombol Simpan tidak muncul, tidak ada total modal", () => {
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Upah/pcs")).toHaveValue("0");
    expect(screen.queryByText("Simpan")).toBeNull();
    expect(screen.queryByText(/Perkiraan total modal/)).toBeNull();
  });

  it("ubah input upah -> tombol Simpan muncul & total modal terhitung live", () => {
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Upah/pcs"), { target: { value: "7000" } });
    expect(screen.getByText("Simpan")).toBeInTheDocument();
    // total qty = 10 + 5 = 15, x 7000 = 105000
    expect(screen.getByText("105.000")).toBeInTheDocument();
  });

  it("total modal pakai qty_setor kalau sudah disetor (bukan qty kirim)", () => {
    render(
      <CmtJahitCard
        group={
          GROUP({
            hargaUpah: 7000,
            rows: [
              {
                id: "r1",
                kode_produk: "D-01-OSK",
                size: "Midi",
                warna: "HITAM",
                qty: 10,
                qty_setor: 8,
              },
            ],
          }) as never
        }
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    // 8 x 7000 = 56000, bukan 10 x 7000
    expect(screen.getByText("56.000")).toBeInTheDocument();
  });

  it("klik Simpan memanggil updateHargaUpah dgn kirimNo & nilai draft", async () => {
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Upah/pcs"), { target: { value: "7000" } });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(mockUpdateHargaUpah).toHaveBeenCalledWith({ kirimNo: "CMT-1", hargaUpah: "7000" }),
    );
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("gagal simpan upah -> toast.error", async () => {
    mockUpdateHargaUpah.mockRejectedValueOnce(new Error("gagal jaringan"));
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Upah/pcs"), { target: { value: "7000" } });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan harga upah"),
      ),
    );
  });

  it("status dikirim -> tombol Edit Qty muncul; klik toggle ke mode edit (input qty muncul per baris)", () => {
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("qty-edit-r1")).toBeNull();
    fireEvent.click(screen.getByText("Edit Qty"));
    expect(screen.getByTestId("qty-edit-r1")).toHaveValue("10");
    expect(screen.getByTestId("qty-edit-r2")).toHaveValue("5");
    expect(screen.getByText("Batal Edit")).toBeInTheDocument();
  });

  it("status selain dikirim -> tombol Edit Qty tidak muncul (semua baris sudah final)", () => {
    render(
      <CmtJahitCard
        group={
          GROUP({
            status: "setor",
            rows: [
              {
                id: "r1",
                kode_produk: "D-01-OSK",
                size: "Midi",
                warna: "HITAM",
                qty: 10,
                qty_setor: 10,
                status: "setor",
              },
            ],
          }) as never
        }
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByText("Edit Qty")).toBeNull();
  });

  it("ubah qty di mode edit lalu Simpan Qty -> memanggil updateQtyKirim dgn kirimNo & items terbaru", async () => {
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Edit Qty"));
    fireEvent.change(screen.getByTestId("qty-edit-r1"), { target: { value: "7" } });
    fireEvent.click(screen.getByText("Simpan Qty"));
    await waitFor(() =>
      expect(mockUpdateQtyKirim).toHaveBeenCalledWith({
        kirimNo: "CMT-1",
        items: [
          { id: "r1", qty: 7 },
          { id: "r2", qty: 5 },
        ],
      }),
    );
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("gagal simpan qty -> toast.error, tetap di mode edit", async () => {
    mockUpdateQtyKirim.mockRejectedValueOnce(new Error("gagal jaringan"));
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Edit Qty"));
    fireEvent.click(screen.getByText("Simpan Qty"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan jumlah kirim"),
      ),
    );
    expect(screen.getByText("Batal Edit")).toBeInTheDocument();
  });

  it("baris yg sudah bukan dikirim (campuran dlm satu grup) tidak ikut jadi input saat edit", () => {
    render(
      <CmtJahitCard
        group={
          GROUP({
            rows: [
              {
                id: "r1",
                kode_produk: "D-01-OSK",
                size: "Midi",
                warna: "HITAM",
                qty: 10,
                qty_setor: null,
                status: "dikirim",
              },
              {
                id: "r2",
                kode_produk: "D-01-OSK",
                size: "Midi",
                warna: "PUTIH",
                qty: 5,
                qty_setor: 5,
                status: "setor",
              },
            ],
          }) as never
        }
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Edit Qty"));
    expect(screen.getByTestId("qty-edit-r1")).toBeInTheDocument();
    expect(screen.queryByTestId("qty-edit-r2")).toBeNull();
  });

  it("draft resync kalau group.hargaUpah berubah dari luar (mis. setelah refetch)", () => {
    const { rerender } = render(
      <CmtJahitCard
        group={GROUP({ hargaUpah: 0 }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    rerender(
      <CmtJahitCard
        group={GROUP({ hargaUpah: 5000 }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Upah/pcs")).toHaveValue("5.000");
    expect(screen.queryByText("Simpan")).toBeNull();
  });

  it("tombol Invoice muncul kalau upah sudah diisi, memanggil onInvoice dgn group", () => {
    const onInvoice = vi.fn();
    const g = GROUP({ hargaUpah: 7000, status: "setor" });
    render(
      <CmtJahitCard
        group={g as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
        onInvoice={onInvoice}
      />,
    );
    fireEvent.click(screen.getByText("Invoice"));
    expect(onInvoice).toHaveBeenCalledWith(g);
  });

  it("tombol Invoice tidak muncul kalau upah belum diisi atau kirim dibatalkan", () => {
    const { rerender } = render(
      <CmtJahitCard
        group={GROUP({ hargaUpah: 0 }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByText("Invoice")).toBeNull();
    rerender(
      <CmtJahitCard
        group={GROUP({ hargaUpah: 7000, status: "batal" }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByText("Invoice")).toBeNull();
  });

  it("menampilkan kasbon belum lunas vendor, tombol + Kasbon membuka form dgn nama vendor kartu", () => {
    render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
        kasbonOutstanding={25000}
      />,
    );
    expect(screen.getByText(/Kasbon belum lunas/)).toBeInTheDocument();
    expect(screen.getByText("25.000")).toBeInTheDocument();
    fireEvent.click(screen.getByText("+ Kasbon"));
    expect(screen.getByTestId("kasbon-form")).toHaveTextContent("Vendor A");
    expect(screen.queryByText("+ Kasbon")).toBeNull();

    fireEvent.click(screen.getByText("Tutup Form"));
    expect(screen.queryByTestId("kasbon-form")).toBeNull();
    expect(screen.getByText("+ Kasbon")).toBeInTheDocument();
  });

  it("kirim yang dibatalkan tidak menampilkan baris kasbon", () => {
    render(
      <CmtJahitCard
        group={GROUP({ status: "batal" }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByText("+ Kasbon")).toBeNull();
  });

  it("tombol Edit memanggil onEdit dengan group, tidak muncul kalau batal", () => {
    const onEdit = vi.fn();
    const { rerender } = render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
        onEdit={onEdit}
      />,
    );
    fireEvent.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ kirimNo: "CMT-1" }));

    rerender(
      <CmtJahitCard
        group={GROUP({ status: "batal" }) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
        onEdit={onEdit}
      />,
    );
    expect(screen.queryByText("Edit")).toBeNull();
  });

  it("lokasi vendor tampil di kartu kalau ada", () => {
    const { rerender } = render(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
        lokasiVendor="Cideng"
      />,
    );
    expect(screen.getByText("Lokasi: Cideng")).toBeInTheDocument();
    rerender(
      <CmtJahitCard
        group={GROUP({}) as never}
        onSetor={vi.fn()}
        onBatal={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Lokasi:/)).toBeNull();
  });
});
