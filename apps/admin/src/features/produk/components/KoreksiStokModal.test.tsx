import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastMock = { success: vi.fn(), error: vi.fn() };
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));

const useStokWarnaRows = vi.fn();
const usePolaBukuPotongan = vi.fn();
const applyMock = vi.fn();
vi.mock("../hooks", () => ({
  useStokWarnaRows: (...args) => useStokWarnaRows(...args),
  usePolaBukuPotongan: (...args) => usePolaBukuPotongan(...args),
  useApplyKoreksiStok: () => ({
    apply: (...args: any[]) => (applyMock as any)(...args),
    applying: false,
  }),
}));

const KoreksiStokModal = (await import("./KoreksiStokModal")).default;

const ROWS = [
  { warna: "HITAM", gudang: 2, cideng: 5, tegalgubug: 0, ngorder: 0, updated_at: "2026-11-01" },
  { warna: "PUTIH", gudang: 2, cideng: 0, tegalgubug: 4, ngorder: 0, updated_at: "2026-09-01" },
];

function renderModal(overrides = {}) {
  return render(
    <KoreksiStokModal
      kode="D-07-OSK"
      size="Midi"
      target={9}
      currentTotal={19}
      onClose={vi.fn()}
      {...overrides}
    />,
  );
}

beforeEach(() => {
  toastMock.success.mockReset();
  toastMock.error.mockReset();
  applyMock.mockReset();
  useStokWarnaRows.mockReturnValue({ rows: ROWS, loading: false });
  usePolaBukuPotongan.mockReturnValue({ pola: null, loading: false });
});

describe("KoreksiStokModal", () => {
  it("menampilkan ringkasan stok tercatat, seharusnya, & yang akan dikurangi", () => {
    renderModal();
    expect(screen.getByText("Benarkan stok Midi")).toBeInTheDocument();
    expect(screen.getByText("19")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument(); // deficit = 19-9
  });

  it("menampilkan rencana potong rata antar warna (gudang dulu, lalu lokasi lain)", () => {
    renderModal();
    expect(screen.getByText("Putih, Gudang")).toBeInTheDocument();
    expect(screen.getByText("Hitam, Gudang")).toBeInTheDocument();
    expect(screen.getByText("Hitam, Cideng")).toBeInTheDocument();
    expect(screen.getByText("Putih, Tegalgubug")).toBeInTheDocument();
    expect(screen.getByText("5 → 2")).toBeInTheDocument();
    expect(screen.getByText("4 → 1")).toBeInTheDocument();
    expect(screen.getByText(/Buku Potongan ukuran ini belum lengkap/)).toBeInTheDocument();
  });

  it("memakai pola Buku Potongan kalau lengkap", () => {
    usePolaBukuPotongan.mockReturnValue({
      pola: {
        expectedRows: [
          { kode: "D-07-OSK", size: "Midi", warna: "HITAM", expected_qty: 7 },
          { kode: "D-07-OSK", size: "Midi", warna: "PUTIH", expected_qty: 0 },
        ],
        soldMap: {},
        dikirimMap: {},
      },
      loading: false,
    });
    renderModal({ currentTotal: 13, target: 7 });
    expect(usePolaBukuPotongan).toHaveBeenCalledWith("D-07-OSK");
    expect(screen.getByText(/Pembagian mengikuti Buku Potongan/)).toBeInTheDocument();
    expect(screen.queryByText("Hitam, Gudang")).not.toBeInTheDocument();
    expect(screen.getByText("Putih, Gudang")).toBeInTheDocument();
    expect(screen.getByText("Putih, Tegalgubug")).toBeInTheDocument();
  });

  it("memuat data stok -> tampil pesan loading, tombol Terapkan nonaktif", () => {
    useStokWarnaRows.mockReturnValue({ rows: [], loading: true });
    renderModal();
    expect(screen.getByText("Memuat data stok...")).toBeInTheDocument();
    expect(screen.getByText("Terapkan")).toBeDisabled();
  });

  it("tidak ada stok yang bisa dikurangi -> pesan kosong, tombol Terapkan nonaktif", () => {
    useStokWarnaRows.mockReturnValue({ rows: [], loading: false });
    renderModal();
    expect(
      screen.getByText("Tidak ada stok yang bisa dikurangi untuk ukuran ini."),
    ).toBeInTheDocument();
    expect(screen.getByText("Terapkan")).toBeDisabled();
  });

  it("stok yang ada tidak cukup -> tampil catatan sisaKurang", () => {
    renderModal({ currentTotal: 50, target: 0 }); // deficit 50, stok yg ada cuma 2+5+2+4=13
    expect(screen.getByText(/Stok yang ada tidak cukup/)).toBeInTheDocument();
    expect(screen.getByText(/hanya bisa dikurangi 13 dari 50/)).toBeInTheDocument();
  });

  it("klik Batal memanggil onClose tanpa apply", () => {
    const onClose = vi.fn();
    renderModal({ onClose });
    fireEvent.click(screen.getByText("Batal"));
    expect(onClose).toHaveBeenCalled();
    expect(applyMock).not.toHaveBeenCalled();
  });

  it("klik area luar (backdrop) memanggil onClose", () => {
    const onClose = vi.fn();
    renderModal({ onClose });
    fireEvent.click(document.querySelector(".aurum-modal-scrim") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("klik Terapkan memanggil apply dgn kode/size/rows/changes, toast sukses, lalu onClose", async () => {
    applyMock.mockResolvedValue(undefined);
    const onClose = vi.fn();
    renderModal({ onClose, currentTotal: 13 });

    fireEvent.click(screen.getByText("Terapkan"));
    await Promise.resolve();
    await Promise.resolve();

    expect(applyMock).toHaveBeenCalledWith({
      kode: "D-07-OSK",
      size: "Midi",
      rows: ROWS,
      changes: expect.arrayContaining([
        expect.objectContaining({ warna: "PUTIH", location: "gudang" }),
      ]),
    });
    expect(toastMock.success).toHaveBeenCalledWith("Stok Midi dikoreksi ke 9.");
    expect(onClose).toHaveBeenCalled();
  });

  it.each([
    { currentTotal: 13, target: 9, akhir: 9 },
    { currentTotal: 20, target: 9, akhir: 2 },
    { currentTotal: 50, target: 5, akhir: 0 },
  ])("pesan sesudahnya menyebut stok yang benar-benar tersisa ($akhir)", async (o) => {
    applyMock.mockResolvedValue(undefined);
    renderModal({ currentTotal: o.currentTotal, target: o.target });
    fireEvent.click(screen.getByText("Terapkan"));
    await Promise.resolve();
    await Promise.resolve();
    const { changes } = applyMock.mock.calls[0]![0];
    const removed = changes.reduce((s, c) => s + c.from - c.to, 0);
    expect(13 - removed).toBe(o.akhir);
    expect(toastMock.success).toHaveBeenCalledWith(`Stok Midi dikoreksi ke ${o.akhir}.`);
  });

  it("apply gagal -> toast error, onClose TIDAK dipanggil", async () => {
    applyMock.mockRejectedValue(new Error("boom"));
    const onClose = vi.fn();
    renderModal({ onClose });

    fireEvent.click(screen.getByText("Terapkan"));
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(toastMock.error).toHaveBeenCalledWith("Gagal koreksi stok: boom");
    expect(onClose).not.toHaveBeenCalled();
  });
});
