import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./HistoryDiffs", () => ({
  ProdukDiff: ({ before, after }) => (
    <div
      data-testid="produk-diff"
      data-before={JSON.stringify(before)}
      data-after={JSON.stringify(after)}
    />
  ),
  TransferDiff: ({ before, after, action }) => (
    <div data-testid="transfer-diff" data-action={action} />
  ),
  StokDiff: ({ before, after }) => <div data-testid="stok-diff" />,
}));

const { default: HistoryDetailModal } = await import("./HistoryDetailModal");

function makeItem(overrides = {}) {
  return {
    action: "tambah",
    category: "produk",
    kode: "D-01-OSK",
    nama: "Gamis Aisyah",
    changed_at: "2024-01-15T10:30:00Z",
    user_name: "Admin",
    snapshot: { nama: "Gamis Aisyah" },
    before_snapshot: null,
    ...overrides,
  };
}

describe("HistoryDetailModal", () => {
  it("renders nothing saat item null", () => {
    const { container } = render(<HistoryDetailModal item={null} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it.each(["edit", "jahit-bagikan"])("%s: header hanya kode, nama produk tidak", (action) => {
    render(<HistoryDetailModal item={makeItem({ action }) as never} onClose={vi.fn()} />);
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.queryByText("Gamis Aisyah")).not.toBeInTheDocument();
    expect(screen.queryByText("—")).not.toBeInTheDocument();
  });

  it("pelanggan: nama pelanggan tetap jadi judul", () => {
    const item = makeItem({
      action: "pelanggan-edit",
      category: "pelanggan",
      kode: "p1",
      nama: "Pak Budi",
      snapshot: { nama: "Pak Budi", no_hp: "0812" },
    });
    render(<HistoryDetailModal item={item as never} onClose={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Pak Budi" })).toBeInTheDocument();
    expect(screen.getByText("0812", { selector: "p" })).toBeInTheDocument();
  });

  it("bahan: nama bahan tetap tampil di header", () => {
    const item = makeItem({
      action: "bahan-beli",
      category: "produksi",
      kode: "WLF",
      nama: "Wolfis",
      snapshot: {},
    });
    render(<HistoryDetailModal item={item as never} onClose={vi.fn()} />);
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
  });

  it("menampilkan user_name di header", () => {
    render(<HistoryDetailModal item={makeItem() as never} onClose={vi.fn()} />);
    expect(screen.getByText(/Admin/)).toBeInTheDocument();
  });

  it("memanggil onClose saat klik backdrop", async () => {
    const onClose = vi.fn();
    render(<HistoryDetailModal item={makeItem() as never} onClose={onClose} />);
    const backdrop = document.querySelector(".aurum-modal-scrim")!;
    await userEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });

  it("memanggil onClose saat klik tombol Tutup di pojok", async () => {
    const onClose = vi.fn();
    render(<HistoryDetailModal item={makeItem() as never} onClose={onClose} />);
    await userEvent.click(screen.getAllByRole("button", { name: "Tutup" })[0]);
    expect(onClose).toHaveBeenCalled();
  });

  it("memanggil onClose saat klik tombol Tutup", async () => {
    const onClose = vi.fn();
    render(<HistoryDetailModal item={makeItem() as never} onClose={onClose} />);
    await userEvent.click(screen.getByText(/tutup/i));
    expect(onClose).toHaveBeenCalled();
  });

  it("category=produk -> render ProdukDiff", () => {
    render(
      <HistoryDetailModal item={makeItem({ category: "produk" }) as never} onClose={vi.fn()} />,
    );
    expect(screen.getByTestId("produk-diff")).toBeInTheDocument();
  });

  it("category=transfer -> render TransferDiff dengan action", () => {
    const item = makeItem({ category: "transfer", action: "transfer-approve" });
    render(<HistoryDetailModal item={item as never} onClose={vi.fn()} />);
    const diff = screen.getByTestId("transfer-diff");
    expect(diff).toBeInTheDocument();
    expect(diff.dataset.action).toBe("transfer-approve");
  });

  it("category=stok -> render StokDiff", () => {
    render(
      <HistoryDetailModal
        item={makeItem({ category: "stok", action: "stok-opname" }) as never}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId("stok-diff")).toBeInTheDocument();
  });

  it("item tanpa category (undefined) -> render ProdukDiff", () => {
    render(
      <HistoryDetailModal item={makeItem({ category: undefined }) as never} onClose={vi.fn()} />,
    );
    expect(screen.getByTestId("produk-diff")).toBeInTheDocument();
  });

  it("produksi action tidak dikenal: menampilkan JSON fallback", () => {
    const item = makeItem({
      action: "aksi-tidak-dikenal",
      category: "produksi",
      snapshot: { kode: "D-99-OSK", data: "raw", rows: [{ nama_produk: "Gamis Aisyah" }] },
    });
    render(<HistoryDetailModal item={item as never} onClose={vi.fn()} />);
    const json = screen.getByText(/D-99-OSK|raw|JSON/i);
    expect(json).toBeInTheDocument();
    expect(json).not.toHaveTextContent("nama_produk");
  });
});
