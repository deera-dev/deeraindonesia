import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useNavigate: () => mockNavigate,
}));
const mockProducts = vi.fn();
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...utils, useUngeneratedProducts: () => ({ products: mockProducts(), error: null }) };
});

import { UngeneratedRow } from "./UngeneratedRow";

const list = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ kode: `D-${i + 1}`, image: `https://res/${i}.jpg` }));

beforeEach(() => vi.clearAllMocks());

describe("UngeneratedRow", () => {
  it("opens Generate with the tapped product", () => {
    mockProducts.mockReturnValue(list(2));
    render(<UngeneratedRow />);
    expect(screen.getByRole("heading", { name: "Belum punya foto (2)" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Generate D-2" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/generate", search: { produk: "D-2" } });
    expect(screen.queryByRole("link", { name: "Lihat semua" })).not.toBeInTheDocument();
  });

  it("links to the full list when there are many, and hides when there are none", () => {
    mockProducts.mockReturnValue(list(20));
    const { container, rerender } = render(<UngeneratedRow />);
    expect(screen.getAllByRole("button")).toHaveLength(12);
    expect(screen.getByRole("link", { name: "Lihat semua" })).toHaveAttribute("href", "/generate");
    mockProducts.mockReturnValue([]);
    rerender(<UngeneratedRow />);
    expect(container).toBeEmptyDOMElement();
  });

  it("waits while a product is being opened", () => {
    mockProducts.mockReturnValue(list(2));
    const onPick = vi.fn();
    render(<UngeneratedRow onPick={onPick} busyKode="D-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Buka D-2" }));
    expect(onPick).not.toHaveBeenCalled();
  });
});
