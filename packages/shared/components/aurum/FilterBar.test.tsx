import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fieldPicks } from "../../lib/fieldPicks";
import { FilterBar } from "./FilterBar";

describe("FilterBar", () => {
  it("ketik di kotak cari memanggil onSearch", () => {
    const onSearch = vi.fn();
    render(<FilterBar search="" onSearch={onSearch} placeholder="Cari produk" />);
    fireEvent.change(screen.getByLabelText("Cari produk"), { target: { value: "D-07" } });
    expect(onSearch).toHaveBeenCalledWith("D-07");
  });

  it("menawarkan kata yang cocok ke keyboard teks", () => {
    render(<FilterBar search="137" onSearch={() => {}} words={["D-140-OSK", "D-137-ZUR"]} />);
    expect(fieldPicks(screen.getByRole("searchbox"))).toEqual([{ label: "D-137-ZUR" }]);
  });

  it("tombol Filter bertulisan dengan jumlah filter aktif", () => {
    const onOpen = vi.fn();
    render(
      <FilterBar
        search=""
        onSearch={() => {}}
        onOpenFilter={onOpen}
        activeFilters={[{ key: "bahan", label: "OSK" }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Filter/ }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: /Filter/ })).toHaveTextContent("1");
  });

  it("chip filter bisa dihapus satu-satu atau semua", () => {
    const onRemove = vi.fn();
    const onClear = vi.fn();
    render(
      <FilterBar
        search=""
        onSearch={() => {}}
        activeFilters={[
          { key: "bahan", label: "OSK" },
          { key: "lokasi", label: "Gudang" },
        ]}
        onRemoveFilter={onRemove}
        onClearFilters={onClear}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Hapus filter Gudang" }));
    expect(onRemove).toHaveBeenCalledWith("lokasi");
    fireEvent.click(screen.getByRole("button", { name: "Hapus filter" }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("tanpa filter aktif tidak ada chip", () => {
    render(<FilterBar search="" onSearch={() => {}} onClearFilters={() => {}} />);
    expect(screen.queryByRole("button", { name: "Hapus filter" })).toBeNull();
  });
});
