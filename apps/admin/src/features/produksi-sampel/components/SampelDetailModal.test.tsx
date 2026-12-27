import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (u: string) => u ?? "" }));
vi.mock("../hooks", () => ({ useSampelProduksi: () => null }));

import type { Sampel } from "../schema";
import SampelDetailModal, { buildJejak } from "./SampelDetailModal";

const base: Sampel = {
  id: "s1",
  nomor: "SPL-1",
  nama: "Rayon Kotak",
  tanggal: "2026-12-01",
  status: "approved",
  created_at: "2026-12-02T03:00:00Z",
  created_by: "sri@deera.id",
  wo_sampel_at: "2026-12-05T03:00:00Z",
  approved_at: "2026-12-10T03:00:00Z",
  approved_by: "denny@deera.id",
  foto: ["sampel.jpg"],
  model_foto: ["model.jpg"],
  bahan_items: [{ nama_bahan: "Rayon", foto: "bahan.jpg" }],
};

describe("buildJejak", () => {
  it("model baru yang disetujui: langkah sampai disetujui selesai, WO belum", () => {
    const j = buildJejak(base);
    expect(j.map((x) => x.label)).toEqual([
      "Rencana dibuat",
      "Sampel mulai dibuat",
      "Sampel jadi",
      "Disetujui",
      "Work Order dibuat",
      "Dipotong",
    ]);
    expect(j.filter((x) => x.done).map((x) => x.label)).toEqual([
      "Rencana dibuat",
      "Sampel mulai dibuat",
      "Sampel jadi",
      "Disetujui",
    ]);
    expect(j[0]!.sub).toContain("Sri");
    expect(j[3]!.sub).toContain("Denny");
  });

  it("batch dan jahit dari rencana ikut tampil", () => {
    const j = buildJejak(
      { ...base, wo_sizes: ["Gamis"], wo_selesai_at: "2026-12-11T03:00:00Z" },
      {
        batches: [
          {
            id: "b",
            batch_no: "B-1219",
            kode_produk: "D-12",
            total_kain: 120,
            tanggal_produksi: null,
          },
        ],
        jahit: { total: 120, disetor: 50, selesai: 30, diCmt: 40 },
      },
    );
    expect(j.at(-2)).toEqual({ label: "Dipotong", sub: "B-1219 · 120 pcs", done: true });
    expect(j.at(-1)).toEqual({
      label: "Jahit 80 / 120 pcs",
      sub: "40 pcs di vendor CMT",
      done: false,
    });
  });

  it("produksi ulang tidak punya langkah sampel", () => {
    const j = buildJejak({ ...base, is_repeat: true });
    expect(j.map((x) => x.label)).not.toContain("Sampel jadi");
    expect(j.map((x) => x.label)).toContain("Produksi ulang disetujui");
  });

  it("ditolak berhenti di langkah Ditolak dengan alasannya", () => {
    const j = buildJejak({ ...base, status: "rejected", rejection_note: "Bahan salah" });
    expect(j.at(-1)).toEqual({ label: "Ditolak", sub: "Bahan salah", done: true });
  });
});

describe("SampelDetailModal", () => {
  it("menampilkan foto, bahan, jejak dan satu tombol langkah berikutnya", async () => {
    const onWorkOrder = vi.fn();
    const onClose = vi.fn();
    render(<SampelDetailModal sampel={base} onClose={onClose} onWorkOrder={onWorkOrder} />);
    expect(screen.getByRole("button", { name: "Lihat foto Sampel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat foto Rayon" })).toBeInTheDocument();
    expect(screen.getByText("Bahan")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Jejak model" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Buat WO" }));
    expect(onClose).toHaveBeenCalled();
    expect(onWorkOrder).toHaveBeenCalledWith(base);
  });

  it("tahap selesai tidak punya tombol langkah berikutnya", () => {
    render(
      <SampelDetailModal
        sampel={{ ...base, wo_sizes: ["Gamis"], wo_selesai_at: "2026-12-12T03:00:00Z" }}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: /Buat WO|Mulai/ })).toBeNull();
  });
});
