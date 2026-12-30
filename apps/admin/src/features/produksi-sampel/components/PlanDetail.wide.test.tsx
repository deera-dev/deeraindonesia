import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import type { Sampel } from "../schema";

vi.mock("../hooks", () => ({ useSampelProduksi: () => null }));
vi.mock("./CutPanel", () => ({ default: () => <div>CutPanel</div> }));

import PlanDetail from "./PlanDetail";

const sampel = {
  id: "s1",
  nomor: "SMP-1",
  nama: "Gamis Rayon",
  status: "planning",
  tanggal: "2026-12-01",
  created_at: "2026-12-01T00:00:00Z",
  model_foto: ["a.jpg", "b.jpg"],
  bahan_items: [],
} as unknown as Sampel;

function open() {
  const noop = vi.fn();
  render(
    <PlanDetail
      sampel={sampel}
      products={[]}
      lastBatch={null}
      busy={false}
      menu={[]}
      onBack={noop}
      onStep={noop}
      onDecide={noop}
      onCut={noop}
      onOpenWo={noop}
    />,
  );
  return screen.getByText("Perjalanan").closest("details");
}

afterEach(() => vi.unstubAllGlobals());

it("shows the journey right away on a laptop, and folds it on a phone", () => {
  expect(open()).not.toHaveAttribute("open");
  cleanup();
  stubScreenWidth(1440);
  expect(open()).toHaveAttribute("open");
  expect(screen.getAllByRole("button", { name: /^Lihat foto/ })).toHaveLength(2);
});
