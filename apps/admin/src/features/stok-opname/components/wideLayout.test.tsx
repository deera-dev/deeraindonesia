import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import AllLocCountSheet from "./AllLocCountSheet";
import ProductCountSheet from "./ProductCountSheet";

const COLORS = ["HITAM", "NAVY", "MAROON", "SAGE", "MOCCA", "PUTIH", "LILAC", "ARMY"];
const rows = COLORS.map((warna, i) => ({
  id: `r${i}`,
  kode: "K",
  size: "Midi",
  warna,
  gudang: i,
  cideng: 0,
  tegalgubug: 0,
  ngorder: 0,
}));

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

it("all locations: a long size is cut in two, no color gets lost", async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <AllLocCountSheet
      product={{ kode: "K", image: null }}
      rows={rows as never}
      onClose={vi.fn()}
      onSubmit={onSubmit}
    />,
  );
  expect(screen.getAllByRole("heading", { name: "Midi" })).toHaveLength(2);
  for (const c of COLORS) expect(screen.getByLabelText(`${c}, Midi, Gudang`)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("ARMY, Midi, Gudang"), { target: { value: "9" } });
  fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith({ changed: { r7: { gudang: 9 } }, checked: [] }),
  );
});

it("one location: Enter goes through the colors in reading order", () => {
  render(
    <ProductCountSheet
      product={{ kode: "K", image: null }}
      rows={rows as never}
      loc="gudang"
      onClose={vi.fn()}
      onSubmit={vi.fn()}
    />,
  );
  const sheet = within(screen.getByRole("dialog", { name: "K" }));
  const first = sheet.getByLabelText("Jumlah HITAM, ukuran Midi");
  first.focus();
  fireEvent.keyDown(first, { key: "Enter" });
  expect(sheet.getByLabelText("Jumlah NAVY, ukuran Midi")).toHaveFocus();
});
