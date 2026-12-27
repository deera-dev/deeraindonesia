import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (u: string) => u ?? "" }));

import type { Sampel } from "../schema";
import SampelCard, { mundurLabelFor, sampelMenuItems, sampelThumb } from "./SampelCard";

const NOW = new Date("2026-12-20T10:00:00Z");
const base: Sampel = {
  id: "s1",
  nomor: "SPL-1",
  nama: "Gamis OSK",
  tanggal: "2026-12-01",
  status: "planning",
  created_at: "2026-12-18T10:00:00Z",
};

function setup(over: Partial<Sampel> = {}, handlers = {}) {
  const h = {
    onOpen: vi.fn(),
    onReview: vi.fn(),
    onWoSampel: vi.fn(),
    onSampelJadi: vi.fn(),
    onApproveRepeat: vi.fn(),
    onWorkOrder: vi.fn(),
    onWoSelesai: vi.fn(),
    onPotong: vi.fn(),
    onDelete: vi.fn(),
    onEditPlan: vi.fn(),
    onOpenRiwayat: vi.fn(),
    onMundur: vi.fn(),
    ...handlers,
  };
  const s = { ...base, ...over };
  render(<SampelCard sampel={s} now={NOW} {...h} />);
  return { h, s };
}

describe("SampelCard", () => {
  it("rencana baru: satu tombol Mulai yang membuka WO sampel", async () => {
    const { h, s } = setup();
    expect(screen.getByText("Rencana")).toBeInTheDocument();
    expect(screen.getByText("2 hari")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mulai" }));
    expect(h.onWoSampel).toHaveBeenCalledWith(s);
  });

  it("sedang dibuat: tombol Sampel Jadi", async () => {
    const { h } = setup({ wo_sampel_at: "2026-12-19T10:00:00Z" });
    expect(screen.getByText("Sedang dibuat")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sampel Jadi" }));
    expect(h.onSampelJadi).toHaveBeenCalled();
  });

  it("produksi ulang yang tertahan di sedang dibuat tetap bisa langsung Siap Potong", async () => {
    const { h } = setup({
      is_repeat: true,
      repeat_dari_kode: "D-07-OSK",
      wo_sampel_at: "2026-12-19T10:00:00Z",
    });
    expect(screen.queryByRole("button", { name: "Sampel Jadi" })).toBeNull();
    expect(screen.getByText("D-07-OSK · 1 hari")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Siap Potong" }));
    expect(h.onApproveRepeat).toHaveBeenCalled();
  });

  it("perlu dinilai: tombol Nilai", async () => {
    const { h } = setup({ status: "draft", foto: ["f.jpg"] });
    expect(screen.getByText("Perlu dinilai")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Nilai" }));
    expect(h.onReview).toHaveBeenCalled();
  });

  it("disetujui tanpa WO: Buat WO, dengan WO: Selesai", async () => {
    const { h } = setup({ status: "approved", approved_at: "2026-12-19T10:00:00Z" });
    await userEvent.click(screen.getByRole("button", { name: "Buat WO" }));
    expect(h.onWorkOrder).toHaveBeenCalled();
  });

  it("disetujui dengan WO: tombol Mulai Potong", async () => {
    const { h, s } = setup({
      status: "approved",
      approved_at: "2026-12-19T10:00:00Z",
      wo_sizes: ["Gamis"],
    });
    await userEvent.click(screen.getByRole("button", { name: "Mulai Potong" }));
    expect(h.onPotong).toHaveBeenCalledWith(s);
  });

  it("selesai: tidak ada tombol langkah berikutnya", () => {
    setup({
      status: "approved",
      approved_at: "2026-12-10T10:00:00Z",
      wo_selesai_at: "2026-12-12T10:00:00Z",
      wo_sizes: ["Gamis"],
    });
    expect(screen.getByText("Selesai")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Selesai" })).toBeNull();
  });

  it("lewat 7 hari di tahap yang sama ditandai Macet", () => {
    setup({ created_at: "2026-12-01T10:00:00Z" });
    expect(screen.getByText("Macet")).toBeInTheDocument();
  });

  it("ketuk kartu membuka detail", async () => {
    const { h, s } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Buka Gamis OSK" }));
    expect(h.onOpen).toHaveBeenCalledWith(s);
  });

  it("aksi lain ada di menu, termasuk Hapus", async () => {
    const { h } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Aksi lain untuk Gamis OSK" }));
    await userEvent.click(screen.getByText("Hapus"));
    expect(h.onDelete).toHaveBeenCalled();
  });
});

describe("sampelMenuItems", () => {
  const h = {
    onOpen: vi.fn(),
    onEditPlan: vi.fn(),
    onEdit: vi.fn(),
    onWoSampel: vi.fn(),
    onWorkOrder: vi.fn(),
    onOpenRiwayat: vi.fn(),
    onMundur: vi.fn(),
    onDelete: vi.fn(),
    onWoSelesai: vi.fn(),
  };
  const keys = (s: Partial<Sampel>, o?: { withDetail?: boolean }) =>
    sampelMenuItems({ ...base, ...s }, h, o).map((i) => i.key);

  it("rencana: detail, edit rencana, riwayat, hapus", () => {
    expect(keys({})).toEqual(["detail", "edit-plan", "riwayat", "hapus"]);
  });
  it("sedang dibuat: ada Lihat WO Sampel dan mundur", () => {
    expect(keys({ wo_sampel_at: "2026-12-19" })).toContain("wo-sampel");
    expect(keys({ wo_sampel_at: "2026-12-19" })).toContain("mundur");
  });
  it("approved dengan WO: Lihat Work Order dan tandai sudah dipotong", () => {
    expect(keys({ status: "approved", wo_sizes: ["Gamis"] })).toContain("wo");
    expect(keys({ status: "approved", wo_sizes: ["Gamis"] })).toContain("selesai");
  });
  it("tanpa detail kalau diminta", () => {
    expect(keys({}, { withDetail: false })).not.toContain("detail");
  });
});

describe("helpers", () => {
  it("mundurLabelFor per tahap", () => {
    expect(mundurLabelFor({ ...base })).toBeNull();
    expect(mundurLabelFor({ ...base, status: "draft" })).toBe("Kembali ke Rencana");
    expect(mundurLabelFor({ ...base, status: "approved" })).toBe("Kembali ke Sampel");
    expect(mundurLabelFor({ ...base, status: "approved", wo_selesai_at: "x" })).toBe(
      "Kembali ke Work Order",
    );
  });
  it("sampelThumb: rencana pakai foto acuan, lainnya foto sampel", () => {
    expect(sampelThumb({ ...base, model_foto: ["m.jpg"] })).toBe("m.jpg");
    expect(sampelThumb({ ...base, status: "draft", foto: ["f.jpg"], model_foto: ["m.jpg"] })).toBe(
      "f.jpg",
    );
  });
});
