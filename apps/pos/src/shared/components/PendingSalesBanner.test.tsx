import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const count = vi.hoisted(() => ({ value: 0 }));
vi.mock("../hooks/usePendingSalesCount", () => ({
  usePendingSalesCount: () => count.value,
}));

import PendingSalesBanner from "./PendingSalesBanner";

describe("PendingSalesBanner", () => {
  it("tidak tampil kalau semua transaksi sudah terkirim", () => {
    count.value = 0;
    const { container } = render(<PendingSalesBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("menampilkan jumlah transaksi yang belum terkirim", () => {
    count.value = 3;
    render(<PendingSalesBanner />);
    expect(screen.getByRole("status")).toHaveTextContent("3 transaksi belum terkirim");
  });
});
