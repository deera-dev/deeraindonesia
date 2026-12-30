import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("../../pelanggan", () => ({
  searchPelanggan: vi.fn().mockResolvedValue([{ id: "p1", nama: "BUDIMAN", no_hp: "081" }]),
  addPelanggan: vi.fn(),
  findPelangganByNama: vi.fn().mockResolvedValue([]),
}));

import BuyerInput from "./BuyerInput";

it("keeps the suggestions closed in a column until the name changes", async () => {
  const props = { onChange: vi.fn(), onSelect: vi.fn(), inColumn: true };
  const { rerender } = render(<BuyerInput value="BUDIMAN" {...props} />);
  await act(async () => {});
  expect(screen.queryByText("BUDIMAN")).not.toBeInTheDocument();

  rerender(<BuyerInput value="BUDI" {...props} />);
  expect(await screen.findByText("BUDIMAN")).toBeInTheDocument();
});
