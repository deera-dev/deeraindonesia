import { useSearchStore } from "@deera/shared/features/search/store";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { TestRouter } from "../../../shared/testing/TestRouter";
import type { Trip } from "../schema";

vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: () => ({ products: [] }) }));
vi.mock("../hooks", async () => vi.importActual("../utils"));
const { default: TripSampelSection } = await import("./TripSampelSection");

it("leads to the list of what to take from Gudang", async () => {
  render(
    <TestRouter>
      <TripSampelSection trip={{ sampel: [] } as unknown as Trip} save={vi.fn()} />
    </TestRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Pilihin barang bawaan dari Gudang" }));
  expect(useSearchStore.getState().target).toEqual({ page: "/stok/pasar", tab: "ngorder" });
});
