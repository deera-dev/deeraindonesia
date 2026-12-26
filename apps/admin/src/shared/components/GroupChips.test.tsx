import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestRouter } from "../testing/TestRouter";

vi.mock("@deera/shared/features/transfers/hooks", () => ({
  usePendingTransferCount: vi.fn(() => 2),
}));

import { RouterContextProvider } from "@tanstack/react-router";
import GroupChips from "./GroupChips";

let router: ReturnType<typeof createTestRouter>;

function renderAt(path: string) {
  router = createTestRouter([path]);
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterContextProvider router={router as never}>
        <GroupChips />
      </RouterContextProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.clearAllMocks());

describe("GroupChips", () => {
  it("menampilkan sub-halaman kelompok aktif, halaman sekarang ditandai", () => {
    renderAt("/stok/transfer");
    const nav = screen.getByRole("navigation", { name: "Halaman Produk & Stok" });
    expect(within(nav).getByRole("button", { name: /Transfer Stok/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByText("2")).toBeInTheDocument();
  });

  it("mengetuk chip pindah halaman", async () => {
    renderAt("/stok/produk");
    fireEvent.click(screen.getByRole("button", { name: "Hitung Stok" }));
    await vi.waitFor(() => expect(router.state.location.pathname).toBe("/stok/hitung"));
  });

  it("tidak tampil di Beranda", () => {
    const { container } = renderAt("/");
    expect(container).toBeEmptyDOMElement();
  });

  it("tidak tampil tanpa router", () => {
    const { container } = render(<GroupChips />);
    expect(container).toBeEmptyDOMElement();
  });
});
