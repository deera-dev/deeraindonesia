import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { bukuLines } from "../utils";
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

function renderCard({
  changed = {},
  soldMap = {},
  dikirimMap = {},
  rejectMap = {},
  actualMap: actual = actualMap,
  rows: cardRows = rows,
  ...overrides
}: any = {}) {
  return render(
    <ProductBukuCard
      product={product as never}
      lines={bukuLines(
        cardRows,
        { expected: expectedMap, actual, sold: soldMap, dikirim: dikirimMap, reject: rejectMap },
        changed,
      )}
      isOpen={false}
      onToggle={vi.fn()}
      onChangeExpected={vi.fn()}
      {...overrides}
    />,
  );
}

const tableRow = (name: string) =>
  [...screen.getByRole("rowheader", { name }).closest("tr")!.querySelectorAll("td")].map(
    (td) => td.querySelector("input")?.value ?? td.textContent,
  );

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

  it("rejects of finishing are not a shortage, and get a column only when there are any", () => {
    renderCard({ isOpen: true });
    expect(screen.queryByText("Reject")).not.toBeInTheDocument();
    cleanup();
    renderCard({ isOpen: true, rejectMap: { "D-01-OSK__Midi__HITAM": 1 } });
    expect(screen.getByText("Reject")).toBeInTheDocument();
    expect(screen.getByText(/Reject 1/)).toBeInTheDocument();
  });

  it("tanda cocok saat (sisa + dikirim + terjual) === expected", () => {
    const exactActual = {
      "D-01-OSK__Midi__HITAM": 10,
      "D-01-OSK__Gamis__MERAH": 5,
    };
    renderCard({ actualMap: exactActual });
    expect(screen.getByText("✓")).toBeInTheDocument();
    expect(screen.getByText("Lihat per warna")).toBeInTheDocument();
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

  it("warna yang saling menutupi tetap disebut beda walau totalnya 0", () => {
    renderCard({ actualMap: { "D-01-OSK__Midi__HITAM": 8, "D-01-OSK__Gamis__MERAH": 7 } });
    expect(screen.getByText("2 warna beda")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.queryByText("✓")).toBeNull();
  });

  it("body tersembunyi saat isOpen=false", () => {
    renderCard();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("isOpen=true: menampilkan input expected per row", () => {
    renderCard({ isOpen: true });
    const inputs = screen.getAllByRole("textbox");
    expect(inputs.length).toBe(2);
  });

  it("isOpen=true: nilai input dari changed jika ada", () => {
    renderCard({ isOpen: true, changed: { "D-01-OSK__Midi__HITAM": 12 } });
    const inputs = screen.getAllByRole("textbox");
    expect(inputs[0]).toHaveValue("12");
  });

  it("isOpen=true: nilai input dari expectedMap jika tidak ada changed", () => {
    renderCard({ isOpen: true });
    const inputs = screen.getAllByRole("textbox");
    expect(inputs[0]).toHaveValue("10");
  });

  it("isOpen=true: satu baris per warna berisi target, terjual, dikirim, stok, selisih", () => {
    renderCard({
      isOpen: true,
      soldMap: { "D-01-OSK__Midi__HITAM": 3 },
      dikirimMap: { "D-01-OSK__Midi__HITAM": 2 },
    });
    expect(tableRow("Hitam")).toEqual(["10", "3", "2", "8", "+3"]);
    expect(tableRow("Merah")).toEqual(["5", "0", "0", "6", "+1"]);
    expect(screen.getAllByRole("table")).toHaveLength(2);
  });

  it("baris tanpa angka sama sekali bukan 'cocok'", () => {
    renderCard({
      isOpen: true,
      rows: [{ kode: "D-01-OSK", size: "Midi", warna: "_" }],
    });
    expect(tableRow("Tanpa warna")).toEqual(["", "0", "0", "0", "–"]);
  });

  it("perubahan input memanggil onChangeExpected dengan kode, size, warna, val", () => {
    const onChangeExpected = vi.fn();
    renderCard({ isOpen: true, onChangeExpected });
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "15" } });
    expect(onChangeExpected).toHaveBeenCalledWith("D-01-OSK", "Midi", "HITAM", "15");
  });

  it("rows kosong: header tetap tampil tanpa crash", () => {
    renderCard({ rows: [] });
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText(/Target 0 · Terjual 0 · Dikirim 0 · Stok 0/)).toBeInTheDocument();
  });
});
