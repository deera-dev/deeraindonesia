import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { KartuDraft } from "../jahitDraft";
import AddCardsSheet from "./AddCardsSheet";
import { codesToOffer } from "./CodePicker";

const produkList = [
  { kode: "D-09-OSK", variants: [{ size: "Midi" }, { size: "Gamis" }], warna: ["HITAM", "NAVY"] },
  { kode: "D-121-TUL", variants: [{ size: "Midi" }], warna: ["BIRU", "HIJAU"] },
  { kode: "D-130-POL", variants: [], warna: [] },
];
const catalog = {
  produkList,
  history: { "D-121-TUL": 23000 },
  batch: { "D-121-TUL": 30000, "D-130-POL": 25000 },
};
const people = [
  { id: "k1", nama: "BUDI" },
  { id: "k2", nama: "ANI" },
];
const have: KartuDraft[] = [
  { kode: "D-121-TUL", ukuran: "Midi", warna: "BIRU", jumlah: "20", upah: 23000, draftId: "x" },
];

function open(props = {}) {
  const onAdd = vi.fn();
  render(
    <AddCardsSheet
      person={{ id: "k1", nama: "BUDI" }}
      people={people}
      cardsOf={(id) => (id === "k1" ? have : [])}
      catalog={catalog}
      onAdd={onAdd}
      onClose={vi.fn()}
      {...props}
    />,
  );
  return onAdd;
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("codesToOffer", () => {
  it("puts the codes of this person first, then the newest", () => {
    expect(codesToOffer(produkList, "", ["D-09-OSK"])).toEqual([
      "D-09-OSK",
      "D-130-POL",
      "D-121-TUL",
    ]);
  });
  it("finds a code by a few digits, with or without dashes", () => {
    expect(codesToOffer(produkList, "121", [])).toEqual(["D-121-TUL"]);
    expect(codesToOffer(produkList, "d121t", [])).toEqual(["D-121-TUL"]);
  });
});

describe("AddCardsSheet", () => {
  it("adds one card per color with pcs, at the last wage paid for the code", () => {
    const onAdd = open();
    type("Kode", "121");
    fireEvent.click(button("D-121-TUL"));
    type("HIJAU", "18");
    expect(screen.getByRole("status")).toHaveTextContent("1 kartu, 18 pcsRp 414.000");
    fireEvent.click(button("Tambah ke BUDI"));
    expect(onAdd).toHaveBeenCalledTimes(1);
    const [cards, id] = onAdd.mock.calls[0];
    expect(id).toBe("k1");
    expect(cards).toEqual([
      expect.objectContaining({
        kode: "D-121-TUL",
        ukuran: "Midi",
        warna: "HIJAU",
        jumlah: "18",
        upah: 23000,
      }),
    ]);
    expect(cards[0].draftId).toBeTruthy();
    expect(cards[0].jahitCardId).toBeUndefined();
  });

  it("shows pcs of a color that are in already, so nobody is paid twice", () => {
    open();
    fireEvent.click(button("D-121-TUL"));
    expect(screen.getByText("Sudah ada 20 pcs")).toBeInTheDocument();
  });

  it("warns when the wage differs from the last one", () => {
    open();
    fireEvent.click(button("D-121-TUL"));
    expect(screen.queryByText(/Sebelumnya upah/)).not.toBeInTheDocument();
    fireEvent.click(button("25.000"));
    expect(screen.getByText("Sebelumnya upah kode ini Rp 23.000")).toBeInTheDocument();
  });

  it("says what is missing, one thing at a time", () => {
    const onAdd = open({ person: null });
    const press = () => fireEvent.click(button(/^Tambah (kartu|ke)/));
    const missing = () => screen.getByRole("alert").textContent;
    press();
    expect(missing()).toBe("Pilih dulu siapa yang jahit.");
    fireEvent.click(button("ANI"));
    press();
    expect(missing()).toBe("Pilih kodenya dulu.");
    fireEvent.click(button("D-09-OSK"));
    press();
    expect(missing()).toBe("Pilih ukurannya dulu.");
    fireEvent.click(button("Gamis"));
    press();
    expect(missing()).toBe("Isi jumlahnya dulu.");
    type("NAVY", "10");
    press();
    expect(missing()).toBe("Pilih upahnya dulu.");
    expect(onAdd).not.toHaveBeenCalled();
    fireEvent.click(button("20.000"));
    press();
    expect(onAdd.mock.calls[0][1]).toBe("k2");
    expect(onAdd.mock.calls[0][0]).toEqual([
      expect.objectContaining({ ukuran: "Gamis", warna: "NAVY", jumlah: "10", upah: 20000 }),
    ]);
  });

  it("a total is enough when nobody knows the colors", () => {
    const onAdd = open();
    fireEvent.click(button("D-09-OSK"));
    fireEvent.click(button(/Isi totalnya saja/));
    type("Jumlah (pcs)", "40");
    fireEvent.click(button("23.000"));
    fireEvent.click(button("Tambah ke BUDI"));
    expect(onAdd.mock.calls[0][0]).toEqual([
      expect.objectContaining({ kode: "D-09-OSK", ukuran: "", warna: "", jumlah: "40" }),
    ]);
  });

  it("a code without sizes and colors only asks for the pcs, at the wage of its batch", () => {
    const onAdd = open();
    fireEvent.click(button("D-130-POL"));
    type("Jumlah (pcs)", "8");
    fireEvent.click(button("Tambah ke BUDI"));
    expect(onAdd.mock.calls[0][0][0]).toMatchObject({
      kode: "D-130-POL",
      jumlah: "8",
      upah: 25000,
    });
  });

  it("a code that is not a product can still be used", () => {
    const onAdd = open();
    type("Kode", "d-999-xyz");
    fireEvent.click(button(/Pakai D-999-XYZ/));
    type("Jumlah (pcs)", "3");
    fireEvent.click(button("20.000"));
    fireEvent.click(button("Tambah ke BUDI"));
    expect(onAdd.mock.calls[0][0][0]).toMatchObject({ kode: "D-999-XYZ", jumlah: "3" });
  });

  it("another code starts over", () => {
    open();
    fireEvent.click(button("D-121-TUL"));
    type("HIJAU", "18");
    fireEvent.click(button("Ganti kode"));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.click(button("D-121-TUL"));
    expect(screen.getByLabelText("HIJAU")).toHaveValue("");
  });

  it("offers scanning and the extras only where they are not next to it already", () => {
    const onScan = vi.fn();
    const onOther = vi.fn();
    open({ person: null, onScan, onOther });
    fireEvent.click(button("Scan kartu"));
    expect(onScan).toHaveBeenCalled();
    expect(screen.queryByText(/Cuma permak/)).not.toBeInTheDocument();
    fireEvent.click(button("ANI"));
    fireEvent.click(button(/Cuma permak atau tambahan/));
    expect(onOther).toHaveBeenCalledWith("k2");
  });
});
