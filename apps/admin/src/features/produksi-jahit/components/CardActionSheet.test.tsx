import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import CardActionSheet, { cardActions } from "./CardActionSheet";

const h = () => ({
  onSetor: vi.fn(),
  onBagikan: vi.fn(),
  onLepas: vi.fn(),
  onBatalSetor: vi.fn(),
  onSelesai: vi.fn(),
  onPrint: vi.fn(),
});
const base = {
  id: "c",
  kode_produk: "D-07",
  size: "Gamis",
  warna: "HITAM",
  qty: 20,
} as never as Record<string, unknown>;
const keys = (o: object) => cardActions({ ...base, ...o } as never, h()).map((a) => a.key);

describe("cardActions", () => {
  it("belum dibagikan: Bagikan dulu", () => {
    expect(keys({ status: "belum_assign" })).toEqual(["bagikan", "setor", "cetak", "selesai"]);
  });
  it("di penjahit: Setor dulu", () => {
    expect(keys({ status: "belum_assign", karyawan_id: "k" })).toEqual([
      "setor",
      "ganti",
      "lepas",
      "cetak",
      "selesai",
    ]);
  });
  it("disetor: bisa dibatalkan", () => {
    expect(keys({ status: "ready_finishing", karyawan_id: "k" })).toEqual([
      "batal",
      "cetak",
      "selesai",
    ]);
  });
});

describe("CardActionSheet", () => {
  it("menutup lalu menjalankan aksi", async () => {
    const handlers = h();
    const onClose = vi.fn();
    const card = {
      ...base,
      status: "belum_assign",
      karyawan_id: "k",
      karyawan_nama: "Sri",
    } as never;
    render(<CardActionSheet card={card} actions={cardActions(card, handlers)} onClose={onClose} />);
    expect(screen.getByText(/HITAM · 20 pcs · Di penjahit · Sri/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Setor" }));
    expect(onClose).toHaveBeenCalled();
    expect(handlers.onSetor).toHaveBeenCalledWith(card);
  });
});
