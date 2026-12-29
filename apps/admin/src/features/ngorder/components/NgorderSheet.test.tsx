import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./RencanaList", () => ({ default: () => <div>RencanaList</div> }));
vi.mock("./PetaTokoChecklist", () => ({ default: () => <div>Checklist</div> }));

const filter = { daerah: "", approach: "", search: "", sheetTab: "rencana", setFilter: vi.fn() };
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...utils, usePetaFilter: () => filter };
});

const { default: NgorderSheet } = await import("./NgorderSheet");

const TOKO = [
  { id: "a", nama: "Toko A", daerah: "Tegal", status_approach: "belum" },
  { id: "b", nama: "Toko B", daerah: "Tegal", status_approach: "sudah" },
];
const ROWS = [
  { id: "k1", toko_id: "a", status: "rencana" },
  { id: "k2", toko_id: "b", status: "selesai" },
];

function setup() {
  const rencana = {
    rows: ROWS,
    byToko: new Map(ROWS.map((r) => [r.toko_id, r])),
    clear: vi.fn(),
    remove: vi.fn(),
    toggle: vi.fn(),
    addMany: vi.fn(),
  };
  const noop = vi.fn();
  render(
    <NgorderSheet
      tokoList={TOKO as never}
      filteredToko={TOKO as never}
      daerahOptions={["Tegal"]}
      rencana={rencana as never}
      jarakByToko={null}
      onClose={noop}
      onFeedback={noop}
      onOpenToko={noop}
      onEdit={noop}
      onAdd={noop}
      onPlacePin={noop}
      onFocus={noop}
    />,
  );
  return rencana;
}

beforeEach(() => {
  vi.clearAllMocks();
  filter.sheetTab = "rencana";
});

function pickMenu(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "Menu rencana" }));
  fireEvent.click(screen.getByRole("menuitem", { name }));
}

describe("NgorderSheet", () => {
  it("tab Aurum Rencana dan Semua Toko dengan jumlah, pindah tab menyimpan pilihan", () => {
    setup();
    expect(screen.getByRole("tab", { name: /Rencana\s*2/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.click(screen.getByRole("tab", { name: /Semua Toko\s*2/ }));
    expect(filter.setFilter).toHaveBeenCalledWith({ sheetTab: "semua" });
  });

  it("Kosongkan rencana memakai dialog konfirmasi Aurum", () => {
    const rencana = setup();
    pickMenu("Kosongkan");
    const dialog = screen.getByRole("dialog", { name: "Kosongkan rencana kunjungan?" });
    expect(dialog).toHaveTextContent("semua akun");
    fireEvent.click(within(dialog).getByRole("button", { name: "Kosongkan" }));
    expect(rencana.clear).toHaveBeenCalledWith(ROWS);
  });

  it("Arsipkan selesai hanya mengarsipkan yang selesai atau batal", () => {
    const rencana = setup();
    pickMenu("Arsipkan selesai");
    expect(rencana.clear).toHaveBeenCalledWith([ROWS[1]]);
  });

  it("tab Semua Toko punya tombol Tambah Toko dan ringkasan per daerah", () => {
    filter.sheetTab = "semua";
    setup();
    expect(screen.getByRole("button", { name: "+ Tambah Toko" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Ringkasan per daerah/ }));
    expect(screen.getByText("2 toko · 1 sudah didatangi")).toBeInTheDocument();
  });
});
