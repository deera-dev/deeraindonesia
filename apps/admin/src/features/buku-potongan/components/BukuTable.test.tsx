import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { bukuLines } from "../utils";
import BukuTable from "./BukuTable";

const row = (size: string, warna: string) => ({ kode: "D-01-OSK", size, warna });
const lines = bukuLines(
  [row("Midi", "HITAM"), row("Midi", "NAVY"), row("Gamis", "HITAM")],
  {
    expected: {
      "D-01-OSK__Midi__HITAM": 10,
      "D-01-OSK__Midi__NAVY": 6,
      "D-01-OSK__Gamis__HITAM": 5,
    },
    actual: { "D-01-OSK__Midi__HITAM": 4, "D-01-OSK__Midi__NAVY": 6, "D-01-OSK__Gamis__HITAM": 5 },
    sold: { "D-01-OSK__Midi__HITAM": 3 },
    dikirim: {},
    reject: { "D-01-OSK__Midi__HITAM": 1 },
  },
  {},
);

function setup(open: boolean) {
  const on = { onToggle: vi.fn(), onChangeExpected: vi.fn() };
  render(
    <BukuTable
      items={[{ product: { kode: "D-01-OSK", image: null }, lines }]}
      expanded={{ "D-01-OSK": open }}
      {...on}
    />,
  );
  return on;
}

const cells = (el: HTMLElement) =>
  [...el.closest("tr")!.querySelectorAll("td")].map(
    (td) => td.querySelector("input")?.value ?? td.textContent,
  );

describe("BukuTable", () => {
  it("one row per product with its totals; a click opens the colors", () => {
    const { onToggle } = setup(false);
    const button = screen.getByRole("button", { name: "Buka D-01-OSK" });
    expect(cells(button).slice(1)).toEqual(["21", "3", "0", "1", "15", "1", "-2"]);
    expect(screen.queryByRole("rowheader", { name: "Navy" })).toBeNull();
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledExactlyOnceWith("D-01-OSK");
  });

  it("the colors stand in the same columns, with the target to type in", () => {
    const { onChangeExpected } = setup(true);
    expect(cells(screen.getByRole("rowheader", { name: "Navy" }))).toEqual([
      "6",
      "0",
      "0",
      "",
      "6",
      "",
      "✓",
    ]);
    expect(cells(screen.getByRole("rowheader", { name: "Midi" }))).toEqual([
      "16",
      "3",
      "0",
      "1",
      "10",
      "1",
      "-2",
    ]);
    fireEvent.change(screen.getByLabelText("Target Navy Midi"), { target: { value: "8" } });
    expect(onChangeExpected).toHaveBeenCalledWith("D-01-OSK", "Midi", "NAVY", "8");
  });
});
