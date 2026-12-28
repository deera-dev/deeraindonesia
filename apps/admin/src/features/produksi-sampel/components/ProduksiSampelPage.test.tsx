import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children, headerAction }: any) => (
    <div>
      {headerAction}
      {children}
    </div>
  ),
}));
vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (u: string) => u ?? "" }));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => mockUseProducts(),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockUseProducts = vi.fn(() => ({ products: [] as any[] }));
const m = {
  updateSampel: vi.fn(),
  createPlanning: vi.fn(),
  reorderPlanning: vi.fn(),
  markSampelDibuat: vi.fn(),
  mundurStep: vi.fn(),
  approveRepeat: vi.fn(),
  setWoSelesai: vi.fn(),
  updatePlanning: vi.fn(),
  saveBatchDecisions: vi.fn(),
  deleteSampel: vi.fn(),
};
const mockUseSampels = vi.fn();

vi.mock("../hooks", () => ({
  useSampels: () => mockUseSampels(),
  useUpdateSampel: () => m.updateSampel,
  useCreatePlanning: () => m.createPlanning,
  useReorderPlanning: () => m.reorderPlanning,
  useMarkSampelDibuat: () => m.markSampelDibuat,
  useMundurStep: () => m.mundurStep,
  useApproveRepeat: () => m.approveRepeat,
  useSetWoSelesai: () => m.setWoSelesai,
  useUpdatePlanning: () => m.updatePlanning,
  useSaveBatchDecisions: () => m.saveBatchDecisions,
  useDeleteSampel: () => m.deleteSampel,
}));

const card = ({ sampel, ...h }: any) => (
  <div data-testid="sampel-card">
    <span>{sampel.nama}</span>
    <button type="button" onClick={() => h.onOpen(sampel)}>
      Buka-{sampel.id}
    </button>
    <button type="button" onClick={() => h.onDelete(sampel)}>
      Hapus-{sampel.id}
    </button>
    <button type="button" onClick={() => h.onReview(sampel)}>
      Nilai-{sampel.id}
    </button>
    <button type="button" onClick={() => h.onWoSelesai(sampel, true)}>
      Selesai-{sampel.id}
    </button>
    <button type="button" onClick={() => h.onApproveRepeat(sampel)}>
      Siap-{sampel.id}
    </button>
    <button type="button" onClick={() => h.onPotong(sampel)}>
      Potong-{sampel.id}
    </button>
  </div>
);
vi.mock("./SampelCard", () => ({ default: (p: any) => card(p) }));
vi.mock("./PlanningQueueList", () => ({
  default: ({ items, onReorder, ...h }: any) => (
    <div data-testid="queue">
      {items.map((s: any) => (
        <div key={s.id}>{card({ sampel: s, ...h })}</div>
      ))}
      <button type="button" onClick={() => onReorder(items.map((s: any) => s.id).reverse())}>
        Balik
      </button>
    </div>
  ),
}));
vi.mock("./PlanningForm", () => ({
  default: ({ onSave, mode }: any) => (
    <div>
      <span>Mode:{mode}</span>
      <button
        type="button"
        onClick={() =>
          onSave(
            {
              nama: "Rencana A",
              tanggal: "2026-12-01",
              ...(mode === "ulang" ? { repeat: { id: "p7", kode: "D-07-OSK" } } : {}),
            },
            null,
            [],
            [{ nama_bahan: "Rayon" }],
          )
        }
      >
        SimpanRencana
      </button>
    </div>
  ),
}));
vi.mock("./ReviewSampelModal", () => ({
  default: ({ batch, onSave }: any) => (
    <div>
      <span>Review:{batch.map((s: any) => s.id).join(",")}</span>
      <button
        type="button"
        onClick={() => onSave({ [batch[0].id]: { choice: "approve", catatan: "", alasan: "" } })}
      >
        SimpanKeputusan
      </button>
    </div>
  ),
}));
vi.mock("./SampelDetailModal", () => ({
  default: ({ sampel }: any) => <div>Detail:{sampel.nama}</div>,
}));
vi.mock("../../produksi-record", () => ({
  BatchForm: ({ prefill, onSave }: any) => (
    <div>
      <span>
        Batch:{prefill.sampelId}:{prefill.kode ?? "-"}:{prefill.sizes.join(",")}:
        {prefill.warna.join(",")}:{"nama" in prefill ? "ada nama" : "tanpa nama"}
      </span>
      <button type="button" onClick={onSave}>
        SimpanBatch
      </button>
    </div>
  ),
}));
vi.mock("./WorkOrderModal", () => ({ default: () => <div>WO</div> }));
vi.mock("./RiwayatModal", () => ({ default: () => <div>Riwayat</div> }));
vi.mock("./RepeatApproveModal", () => ({ default: () => <div>RepeatModal</div> }));
vi.mock("./SampelForm", () => ({ default: () => <div>SampelForm</div> }));

import { toast } from "@deera/shared/features/toast/hooks";
import ProduksiSampelPage from "./ProduksiSampelPage";

const S = (over: any) => ({
  nomor: "SPL",
  tanggal: "2026-12-01",
  created_at: "2026-12-18T00:00:00Z",
  ...over,
});
const data = [
  S({
    id: "r1",
    nama: "Rencana Satu",
    status: "planning",
    urutan: 0,
    bahan_items: [{ nama_bahan: "Rayon" }],
  }),
  S({
    id: "d1",
    nama: "Dibuat Satu",
    status: "planning",
    wo_sampel_at: "2026-12-19T00:00:00Z",
    bahan_items: [{ nama_bahan: "Sifon" }],
  }),
  S({ id: "n1", nama: "Nilai Satu", status: "draft" }),
  S({
    id: "a1",
    nama: "Siap Satu",
    status: "approved",
    wo_sizes: ["Gamis"],
    is_repeat: true,
    repeat_dari_kode: "D-07-OSK",
  }),
  S({ id: "x1", nama: "Selesai Satu", status: "approved", wo_selesai_at: "2026-12-19T00:00:00Z" }),
  S({ id: "t1", nama: "Tahan Satu", status: "ditahan" }),
];

beforeEach(() => {
  vi.clearAllMocks();
  mockUseSampels.mockReturnValue({ sampels: data, loading: false });
  mockUseProducts.mockReturnValue({
    products: [
      { id: "p7", kode: "D-07-OSK", nama: "Gamis OSK", image: "p7.jpg", warna: ["HITAM"] },
    ],
  });
  m.createPlanning.mockResolvedValue({
    id: "new1",
    nomor: "SPL-N",
    nama: "Rencana A",
    status: "planning",
  });
});

describe("ProduksiSampelPage", () => {
  it("tab Sampel berisi kelompok Perlu dinilai, Sedang dibuat dan Rencana", () => {
    render(<ProduksiSampelPage />);
    expect(screen.getByRole("tab", { name: /Sampel\s*3/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Perlu dinilai · 1")).toBeInTheDocument();
    expect(screen.getByText("Sedang dibuat · 1")).toBeInTheDocument();
    expect(screen.getByText("Rencana · 1")).toBeInTheDocument();
    expect(screen.queryByText("Siap Satu")).toBeNull();
  });

  it("tab Siap Potong hanya yang disetujui dan belum selesai", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByRole("tab", { name: /Potong/ }));
    expect(screen.getByText("Siap Satu")).toBeInTheDocument();
    expect(screen.queryByText("Selesai Satu")).toBeNull();
    expect(screen.queryByText("Rencana Satu")).toBeNull();
  });

  it("Model Baru: simpan rencana tanpa langsung disetujui", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByRole("button", { name: "+ Rencana" }));
    await userEvent.click(screen.getByRole("button", { name: /Model Baru/ }));
    expect(screen.getByText("Mode:baru")).toBeInTheDocument();
    await userEvent.click(screen.getByText("SimpanRencana"));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Rencana dibuat"));
    expect(m.createPlanning).toHaveBeenCalledWith(
      { nama: "Rencana A", tanggal: "2026-12-01" },
      null,
      [],
      [{ nama_bahan: "Rayon" }],
      1,
    );
    expect(m.approveRepeat).not.toHaveBeenCalled();
  });

  it("Produksi Ulang: langsung disetujui dengan foto produk dan pindah ke Siap Potong", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByRole("button", { name: "+ Rencana" }));
    await userEvent.click(screen.getByRole("button", { name: /Produksi Ulang/ }));
    expect(screen.getByText("Mode:ulang")).toBeInTheDocument();
    await userEvent.click(screen.getByText("SimpanRencana"));
    await waitFor(() => expect(m.approveRepeat).toHaveBeenCalled());
    const arg = m.approveRepeat.mock.calls[0]![0];
    expect(arg.sampel.id).toBe("new1");
    expect(arg.foto).toEqual(["p7.jpg"]);
    expect(toast.success).toHaveBeenCalledWith("Produksi ulang siap dipotong");
    expect(screen.getByRole("tab", { name: /Potong/ })).toHaveAttribute("aria-selected", "true");
  });

  it("gagal simpan rencana memunculkan pesan error", async () => {
    m.createPlanning.mockRejectedValueOnce(new Error("offline"));
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByRole("button", { name: "+ Rencana" }));
    await userEvent.click(screen.getByRole("button", { name: /Model Baru/ }));
    await userEvent.click(screen.getByText("SimpanRencana"));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });

  it("cari nama menyaring daftar", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.type(screen.getByPlaceholderText("Cari nama atau kode"), "nilai");
    expect(screen.getByText("Nilai Satu")).toBeInTheDocument();
    expect(screen.queryByText("Rencana Satu")).toBeNull();
  });

  it("filter bahan lewat lembar Filter", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByRole("button", { name: /Filter/ }));
    await userEvent.click(screen.getByRole("button", { name: "Sifon" }));
    expect(screen.getByText("Dibuat Satu")).toBeInTheDocument();
    expect(screen.queryByText("Rencana Satu")).toBeNull();
  });

  it("ketuk kartu membuka detail", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByText("Buka-n1"));
    expect(screen.getByText("Detail:Nilai Satu")).toBeInTheDocument();
  });

  it("Nilai membuka penilaian dan menyimpan keputusan", async () => {
    m.saveBatchDecisions.mockResolvedValue(undefined);
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByText("Nilai-n1"));
    expect(screen.getByText("Review:n1")).toBeInTheDocument();
    await userEvent.click(screen.getByText("SimpanKeputusan"));
    await waitFor(() => expect(m.saveBatchDecisions).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith("1 disetujui");
  });

  it("Selesai menandai WO selesai", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByRole("tab", { name: /Potong/ }));
    await userEvent.click(screen.getByText("Selesai-a1"));
    await waitFor(() => expect(m.setWoSelesai).toHaveBeenCalled());
  });

  it("Mulai Potong membuka form batch terisi dari rencana, simpan menandai sudah dipotong", async () => {
    m.setWoSelesai.mockResolvedValue(undefined);
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByRole("tab", { name: /Potong/ }));
    await userEvent.click(screen.getByText("Potong-a1"));
    expect(screen.getByText("Batch:a1:D-07-OSK:Gamis:HITAM:tanpa nama")).toBeInTheDocument();
    await userEvent.click(screen.getByText("SimpanBatch"));
    await waitFor(() =>
      expect(m.setWoSelesai).toHaveBeenCalledWith(expect.objectContaining({ id: "a1" }), true),
    );
    expect(screen.getByRole("tab", { name: /Selesai/ })).toHaveAttribute("aria-selected", "true");
  });

  it("hapus lewat dialog konfirmasi", async () => {
    m.deleteSampel.mockResolvedValue(undefined);
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByText("Hapus-n1"));
    await userEvent.click(screen.getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(m.deleteSampel).toHaveBeenCalledWith("n1"));
  });

  it("geser urutan rencana memanggil reorderPlanning", async () => {
    render(<ProduksiSampelPage />);
    await userEvent.click(screen.getByText("Balik"));
    await waitFor(() => expect(m.reorderPlanning).toHaveBeenCalled());
  });

  it("tab kosong menampilkan pesan", async () => {
    mockUseSampels.mockReturnValue({ sampels: [], loading: false });
    render(<ProduksiSampelPage />);
    expect(screen.getByText("Belum ada rencana.")).toBeInTheDocument();
  });
});
