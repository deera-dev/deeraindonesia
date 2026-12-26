import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const TOKO = [
  { id: "a", nama: "Toko Mawar", no_hp: "0811", daerah: "Tegal", status_approach: "belum" },
  { id: "b", nama: "Toko Melati", no_hp: "", daerah: "Brebes", status_approach: "sudah" },
];
vi.mock("../../ngorder", () => ({
  useTokoListQuery: () => ({ data: TOKO }),
  distinctDaerahList: () => [],
  TokoFormModal: () => <div>Form Toko</div>,
}));
vi.mock("../../calon-customer", () => ({
  useCalonCustomerListQuery: () => ({ data: [{ id: "c", nama: "Bu Siti", no_hp: "0812" }] }),
  CalonCustomerFormModal: () => <div>Form Calon</div>,
}));
vi.mock("../../pelanggan", () => ({ usePelangganList: () => ({ pelanggan: [] }) }));

const { default: BlastTargetPicker } = await import("./BlastTargetPicker");

function setup(selected = new Map()) {
  const p = { onToggle: vi.fn(), onSelectMany: vi.fn() };
  render(<BlastTargetPicker selected={selected} {...p} />);
  return p;
}

beforeEach(() => vi.clearAllMocks());

describe("BlastTargetPicker", () => {
  it("memilih toko mengirim penerima dengan sumber toko", () => {
    const p = setup();
    fireEvent.click(screen.getByText("Toko Mawar"));
    expect(p.onToggle).toHaveBeenCalledWith({
      key: "toko:a",
      source: "toko",
      contactId: "a",
      nama: "Toko Mawar",
      noHp: "0811",
    });
    expect(screen.getByText("Belum ada no HP · Brebes")).toBeInTheDocument();
  });

  it("Belum didatangi menyaring toko yang sudah didatangi", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Belum didatangi" }));
    expect(screen.queryByText("Toko Melati")).not.toBeInTheDocument();
  });

  it("Pilih Semua memilih semua yang tampil", () => {
    const p = setup();
    fireEvent.click(screen.getByRole("button", { name: "Pilih Semua" }));
    expect(p.onSelectMany).toHaveBeenCalledWith([
      expect.objectContaining({ key: "toko:a" }),
      expect.objectContaining({ key: "toko:b" }),
    ]);
  });

  it("tombol tambah menyebut jenisnya dan membuka form yang sesuai", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "+ Tambah Toko" }));
    expect(screen.getByText("Form Toko")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Calon Pelanggan" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Tambah Calon" }));
    expect(screen.getByText("Form Calon")).toBeInTheDocument();
  });
});
