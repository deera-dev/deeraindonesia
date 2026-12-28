import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProductBukuCard from "./ProductBukuCard";

const product = { kode: "D-01-OSK" };
const rows = [
  { kode: "D-01-OSK", size: "Midi", warna: "HITAM" },
  { kode: "D-01-OSK", size: "Gamis", warna: "MERAH" },
];
const expectedMap = {
  "D-01-OSK__Midi__HITAM": 10,
  "D-01-OSK__Gamis__MERAH": 5,
};
const actualMap = {
  "D-01-OSK__Midi__HITAM": 8,
  "D-01-OSK__Gamis__MERAH": 6,
};

function renderCard(overrides = {}) {
  return render(
    <ProductBukuCard
      product={product}
      rows={rows}
      isOpen={false}
      onToggle={vi.fn()}
      changed={{}}
      expectedMap={expectedMap}
      actualMap={actualMap}
      onChangeExpected={vi.fn()}
      {...overrides}
    />,
  );
}

describe("ProductBukuCard", () => {
  it("menampilkan kode saja, tanpa nama produk dari data lama", () => {
    renderCard({ product: { ...product, nama: "Gamis Aisyah" } });
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.queryByText("Gamis Aisyah")).not.toBeInTheDocument();
  });

  it("menampilkan ringkasan E (expected) · T (terjual) · D (dikirim) · S (sisa) di header — tanpa soldMap/dikirimMap, T=0 D=0", () => {
    renderCard();
    expect(screen.getByText(/Target 15 · Terjual 0 · Dikirim 0 · Stok 14/)).toBeInTheDocument();
  });

  it("badge selisih (merah) memakai (sisa + dikirim + terjual) - expected, BUKAN sisa saja", () => {
    renderCard();
    expect(screen.getByText("-1")).toBeInTheDocument();
  });

  it("terjual (soldMap) mengurangi selisih negatif — kasus bugfix rekonsiliasi utama", () => {
    const soldMap = { "D-01-OSK__Midi__HITAM": 1 };
    renderCard({ soldMap });
    expect(screen.getByText(/Target 15 · Terjual 1 · Dikirim 0 · Stok 14/)).toBeInTheDocument();
    expect(screen.queryByText("-1")).toBeNull();
  });

  it("dikirim (keep terkirim, dikirimMap) juga mengurangi selisih negatif — terpisah dari terjual", () => {
    const dikirimMap = { "D-01-OSK__Midi__HITAM": 1 };
    renderCard({ dikirimMap });
    expect(screen.getByText(/Target 15 · Terjual 0 · Dikirim 1 · Stok 14/)).toBeInTheDocument();
    expect(screen.queryByText("-1")).toBeNull();
  });

  it("tidak menampilkan badge selisih saat (sisa + dikirim + terjual) === expected", () => {
    const exactActual = {
      "D-01-OSK__Midi__HITAM": 10,
      "D-01-OSK__Gamis__MERAH": 5,
    };
    renderCard({ actualMap: exactActual });
    expect(screen.queryByText("✓")).toBeNull();
    expect(screen.queryByText("-1")).toBeNull();
  });

  it("badge 'diubah' muncul saat ada changed untuk row produk", () => {
    renderCard({ changed: { "D-01-OSK__Midi__HITAM": 12 } });
    expect(screen.getByText("diubah")).toBeInTheDocument();
  });

  it("klik header memanggil onToggle dengan kode", () => {
    const onToggle = vi.fn();
    renderCard({ onToggle });
    fireEvent.click(screen.getByText("D-01-OSK").closest("button")!);
    expect(onToggle).toHaveBeenCalledWith("D-01-OSK");
  });

  it("▼ saat closed, ▲ saat open", () => {
    const { rerender } = renderCard();
    expect(screen.getByText("▼")).toBeInTheDocument();
    rerender(
      <ProductBukuCard
        product={product}
        rows={rows}
        isOpen={true}
        onToggle={vi.fn()}
        changed={{}}
        expectedMap={expectedMap}
        actualMap={actualMap}
        onChangeExpected={vi.fn()}
      />,
    );
    expect(screen.getByText("▲")).toBeInTheDocument();
  });

  it("body tersembunyi saat isOpen=false", () => {
    renderCard();
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });

  it("isOpen=true: menampilkan input expected per row", () => {
    renderCard({ isOpen: true });
    const inputs = screen.getAllByRole("spinbutton");
    expect(inputs.length).toBe(2);
  });

  it("isOpen=true: nilai input dari changed jika ada", () => {
    renderCard({ isOpen: true, changed: { "D-01-OSK__Midi__HITAM": 12 } });
    const inputs = screen.getAllByRole("spinbutton");
    expect(inputs[0]).toHaveValue(12);
  });

  it("isOpen=true: nilai input dari expectedMap jika tidak ada changed", () => {
    renderCard({ isOpen: true });
    const inputs = screen.getAllByRole("spinbutton");
    expect(inputs[0]).toHaveValue(10);
  });

  it("isOpen=true: kolom 'Terjual' menampilkan nilai dari soldMap per row", () => {
    const soldMap = { "D-01-OSK__Midi__HITAM": 3, "D-01-OSK__Gamis__MERAH": 0 };
    renderCard({ isOpen: true, soldMap });
    expect(screen.getAllByText("Terjual").length).toBeGreaterThan(0);
    expect(screen.getAllByText("3").length).toBeGreaterThan(0);
  });

  it("isOpen=true: kolom 'Dikirim' menampilkan nilai dari dikirimMap per row", () => {
    const dikirimMap = { "D-01-OSK__Midi__HITAM": 2, "D-01-OSK__Gamis__MERAH": 0 };
    renderCard({ isOpen: true, dikirimMap });
    expect(screen.getAllByText("Dikirim").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2").length).toBeGreaterThan(0);
  });

  it("isOpen=true: kolom 'Sisa Stok' (dulu 'Stok Saat Ini') tetap menampilkan actualMap apa adanya", () => {
    renderCard({ isOpen: true });
    expect(screen.getAllByText("Sisa Stok").length).toBeGreaterThan(0);
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
  });

  it("perubahan input memanggil onChangeExpected dengan kode, size, warna, val", () => {
    const onChangeExpected = vi.fn();
    renderCard({ isOpen: true, onChangeExpected });
    const inputs = screen.getAllByRole("spinbutton");
    fireEvent.change(inputs[0], { target: { value: "15" } });
    expect(onChangeExpected).toHaveBeenCalledWith("D-01-OSK", "Midi", "HITAM", "15");
  });

  it("rows kosong: header tetap tampil tanpa crash", () => {
    renderCard({ rows: [] });
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText(/Target 0 · Terjual 0 · Dikirim 0 · Stok 0/)).toBeInTheDocument();
  });

  it("soldMap/dikirimMap tidak diberikan sama sekali: default ke {} tanpa crash", () => {
    expect(() => renderCard({ soldMap: undefined, dikirimMap: undefined })).not.toThrow();
  });
});
