import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { mergeSpreads } from "../extraSpread";
import HppDetailModal from "./HppDetailModal";
import { template, wolfis } from "./hppTestKit";

const shared = { ...wolfis, qty_dipakai: 120, untuk_n_baju: 60, qty_per_baju: 2, subtotal: 30000 };
const extra = { ...wolfis, qty_dipakai: 20, untuk_n_baju: 20, qty_per_baju: 1, subtotal: 15000 };
const show = (bahan_items: (typeof shared)[]) => {
  const noop = vi.fn();
  const tpl = template({ bahan_items });
  render(<HppDetailModal tpl={tpl} onClose={noop} onEdit={noop} onDelete={noop} onShare={noop} />);
  return screen.getAllByRole("listitem").map((li) => li.textContent);
};

it("shows the extra spread on its own line, under the shared one", () => {
  const lines = show(mergeSpreads([shared], [extra]) as never);
  expect(lines).toEqual([
    "WolfisRp 30.0002 yard × Rp 15.000",
    "WolfisRp 15.000Gelar tambahan, 20 yard buat 20 baju1 yard × Rp 15.000",
  ]);
  expect(screen.getByText("Sekali gelar 60 baju")).toBeInTheDocument();
});

it("says nothing about extra spreads when there are none", () => {
  expect(show([shared])).toEqual(["WolfisRp 30.0002 yard × Rp 15.000"]);
});
