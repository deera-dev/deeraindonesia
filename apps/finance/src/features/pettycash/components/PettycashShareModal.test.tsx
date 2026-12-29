import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToPng = vi.hoisted(() => vi.fn());
vi.mock("html-to-image", () => ({ toPng: mockToPng }));
vi.mock("@deera/shared/components/ScaleToFitPreview", () => ({
  default: ({ children }) => children,
}));
vi.mock("./PettycashShareCard", () => ({
  default: React.forwardRef(({ rows }: any, ref) => (
    <div ref={ref as never} data-testid="share-card">
      {rows.length}
    </div>
  )),
}));

import PettycashShareModal from "./PettycashShareModal";

const today = new Date();
const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
const rows = [
  { id: "a", tanggal: `${thisMonth}-01`, jenis: "keluar", jumlah: 1000 },
  { id: "b", tanggal: "2000-01-01", jenis: "isi", jumlah: 5000 },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockToPng.mockResolvedValue("data:image/png;base64,AAAA");
});

describe("PettycashShareModal", () => {
  it("shows the title and only this month's transactions by default", () => {
    render(<PettycashShareModal rows={rows as never} saldo={0} onClose={vi.fn()} />);
    expect(screen.getByText("Bagikan laporan kas")).toBeInTheDocument();
    expect(screen.getByText("1 transaksi ditemukan")).toBeInTheDocument();
  });

  it("calls onClose from the close button", () => {
    const onClose = vi.fn();
    render(<PettycashShareModal rows={rows as never} saldo={0} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  it("disables both buttons while the image is being made", async () => {
    let finish;
    mockToPng.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve("data:image/png;base64,AAAA");
      }),
    );
    render(<PettycashShareModal rows={rows as never} saldo={0} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Unduh Gambar"));
    const busy = await screen.findByText("Memproses...");
    expect(busy.closest("button")).toBeDisabled();
    expect(screen.getByText("Bagikan").closest("button")).toBeDisabled();
    finish();
    await waitFor(() => expect(screen.getByText("Unduh Gambar")).toBeInTheDocument());
  });
});
