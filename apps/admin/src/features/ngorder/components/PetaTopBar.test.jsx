import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./PetaSearchBox", () => ({ default: () => <div>SearchBox</div> }));
vi.mock("./PetaGeocodeControls", () => ({ default: () => null }));
const filter = { daerah: "", approach: "", search: "", setFilter: vi.fn() };
vi.mock("../hooks", () => ({ usePetaFilter: () => filter }));

const { default: PetaTopBar } = await import("./PetaTopBar");

function setup(props = {}) {
  const p = {
    tokoList: [],
    daerahOptions: ["Tegal", "Brebes"],
    rencanaCount: 2,
    showPelanggan: false,
    canTerdekat: true,
    terdekatActive: false,
    terdekatFromRencana: true,
    rankingNearest: false,
    locating: false,
    geocodeProgress: null,
    moveTargetName: null,
    onPickPoint: vi.fn(),
    onLocate: vi.fn(),
    onOpenRencana: vi.fn(),
    onTogglePelanggan: vi.fn(),
    onTerdekat: vi.fn(),
    onCari: vi.fn(),
    onTambah: vi.fn(),
    onCancelMove: vi.fn(),
    ...props,
  };
  render(<PetaTopBar {...p} />);
  return p;
}

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(filter, { daerah: "", approach: "", search: "" });
});

describe("PetaTopBar", () => {
  it("tombol cepat di atas peta memanggil handler masing-masing", () => {
    const p = setup();
    fireEvent.click(screen.getByRole("button", { name: "Rencana (2)" }));
    fireEvent.click(screen.getByRole("button", { name: "Pelanggan" }));
    fireEvent.click(screen.getByRole("button", { name: "Terdekat (rencana)" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Cari toko" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Tambah manual" }));
    expect(p.onOpenRencana).toHaveBeenCalled();
    expect(p.onTogglePelanggan).toHaveBeenCalled();
    expect(p.onTerdekat).toHaveBeenCalled();
    expect(p.onCari).toHaveBeenCalled();
    expect(p.onTambah).toHaveBeenCalled();
  });

  it("memilih daerah menyimpan filter", () => {
    setup();
    fireEvent.change(screen.getByLabelText("Filter daerah"), { target: { value: "Tegal" } });
    expect(filter.setFilter).toHaveBeenCalledWith({ daerah: "Tegal" });
  });

  it("filter aktif tampil dan bisa dihapus", () => {
    Object.assign(filter, { search: "mawar", approach: "belum" });
    setup();
    expect(screen.getByText(/"mawar" · belum didatangi/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    expect(filter.setFilter).toHaveBeenCalledWith({ search: "", approach: "" });
  });

  it("tanpa lokasi saya, tombol Terdekat tidak tampil", () => {
    setup({ canTerdekat: false });
    expect(screen.queryByRole("button", { name: /Terdekat/ })).not.toBeInTheDocument();
  });

  it("saat memindahkan pin, ada petunjuk dan tombol Batal", () => {
    const p = setup({ moveTargetName: "Toko Mawar" });
    expect(screen.getByText(/Ketuk lokasi baru di peta untuk/)).toHaveTextContent("Toko Mawar");
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(p.onCancelMove).toHaveBeenCalled();
  });
});
