import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", () => ({
  inputCls: "",
  labelCls: "",
}));
vi.mock("@deera/shared/lib/constants", () => ({
  SIZE_PRESETS: [
    { size: "Midi" },
    { size: "Midi Jumbo" },
    { size: "Gamis" },
    { size: "Gamis Jumbo" },
  ],
}));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: vi.fn(() => ({
    user: { email: "finance@deera.id", user_metadata: { full_name: "Finance Admin" } },
  })),
}));

const mockLoadReconciliation = vi.fn();
const mockApply = vi.fn();
const mockProdukList = [
  {
    kode: "D-07-OSK",
    nama: "Gamis",
    variants: [{ size: "Midi" }, { size: "Gamis" }],
    warna: ["MERAH", "HITAM"],
  },
  { kode: "D-99-SGL", nama: "Single", variants: [{ size: "Midi" }], warna: ["HITAM"] },
];
vi.mock("../hooks", () => ({
  useProdukList: vi.fn(() => ({ produkList: mockProdukList })),
  useLoadFinishingReconciliation: vi.fn(() => mockLoadReconciliation),
  useApplyFinishingStockIntake: vi.fn(() => ({ apply: mockApply, applying: false })),
}));

import FinishingStockModal from "./FinishingStockModal";

const baseState = {
  "D-07-OSK": {
    kode: "D-07-OSK",
    nama: "Gamis",
    jumlahFinance: 20,
    cardsSum: 20,
    mismatch: false,
    rows: [
      {
        kode: "D-07-OSK",
        size: "Midi",
        warna: "MERAH",
        qtyKartu: 10,
        cardId: "c1",
        stokSaatIni: 2,
        terjualSaatIni: 1,
        qtyDitambahkan: 7,
      },
      {
        kode: "D-07-OSK",
        size: "Midi",
        warna: "HITAM",
        qtyKartu: 10,
        cardId: "c2",
        stokSaatIni: 0,
        terjualSaatIni: 0,
        qtyDitambahkan: 10,
      },
    ],
    soldRows: [
      { size: "Midi", warna: "MERAH", qty: 1 },
      { size: "Midi", warna: "HITAM", qty: 0 },
    ],
    stokRows: [
      { size: "Midi", warna: "MERAH", gudang: 2, cideng: 0, tegalgubug: 0 },
      { size: "Midi", warna: "HITAM", gudang: 0, cideng: 0, tegalgubug: 0 },
    ],
  },
};

const items = [{ kode_produk: "D-07-OSK", nama_produk: "Gamis", jumlah: 20 }];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockLoadReconciliation.mockResolvedValue(clone(baseState));
  mockApply.mockResolvedValue(undefined);
});

describe("FinishingStockModal (permintaan Denny 2026-09)", () => {
  it("shows loading state before reconciliation resolves", () => {
    let resolveFn;
    mockLoadReconciliation.mockReturnValue(new Promise((r) => (resolveFn = r)));
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(screen.getByText("Memuat rekonsiliasi...")).toBeInTheDocument();
    resolveFn(clone(baseState));
  });

  it("opens wide and keeps Konfirmasi disabled while loading", () => {
    let resolveFn;
    mockLoadReconciliation.mockReturnValue(new Promise((r) => (resolveFn = r)));
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(screen.getByRole("dialog")).toHaveClass("aurum-modal--wide");
    expect(screen.getByText("Konfirmasi & Update Stok").closest("button")).toBeDisabled();
    resolveFn(clone(baseState));
  });

  it("calls useLoadFinishingReconciliation with the provided items once on mount", () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(mockLoadReconciliation).toHaveBeenCalledTimes(1);
    expect(mockLoadReconciliation).toHaveBeenCalledWith(items);
  });

  it("renders per-kode section with rows after loading", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    expect(screen.getByText("✓ 1 kode cocok otomatis")).toBeInTheDocument();
    expect(screen.getByText(/Kartu 20 pcs = Finance 20 pcs/)).toBeInTheDocument();
    expect(screen.getByText("Midi · MERAH")).toBeInTheDocument();
    expect(document.querySelectorAll("select")).toHaveLength(0);
    expect(screen.getByText(/Total tambah ke Gudang/)).toBeInTheDocument();
    expect(screen.getByText("17 pcs")).toBeInTheDocument();
  });

  it("shows mismatch warning banner when state.mismatch is true", async () => {
    mockLoadReconciliation.mockResolvedValue({
      "D-07-OSK": { ...structuredClone(baseState["D-07-OSK"]), mismatch: true, cardsSum: 15 },
    });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() =>
      expect(
        screen.getByText(/totalnya 15 pcs, beda dengan catatan Finance \(20 pcs\)/),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("⚠ 1 kode perlu dicek")).toBeInTheDocument();
    expect(screen.getByText("Finance: 20 pcs")).toBeInTheDocument();
  });

  it("does not show mismatch banner when state.mismatch is false", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    expect(screen.queryByText(/beda dengan catatan Finance/)).not.toBeInTheDocument();
  });

  it("adds a manual row when '+ Tambah baris manual' clicked", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    const selectsBefore = document.querySelectorAll("select");
    fireEvent.click(screen.getByText("+ Tambah baris manual"));
    const selectsAfter = document.querySelectorAll("select");
    expect(selectsAfter.length).toBe(selectsBefore.length + 2);
  });

  it("removes a manual row when '− Hapus baris' clicked, but existing card rows have no remove button", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    expect(screen.queryByText("− Hapus baris")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("+ Tambah baris manual"));
    expect(screen.getByText("− Hapus baris")).toBeInTheDocument();
    fireEvent.click(screen.getByText("− Hapus baris"));
    expect(screen.queryByText("− Hapus baris")).not.toBeInTheDocument();
  });

  it("recalculates qtyDitambahkan when editing qtyKartu of an existing row", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    const qtyInputs = document.querySelectorAll('input[type="number"]');
    fireEvent.change(qtyInputs[0], { target: { value: "5" } });
    await waitFor(() => expect(screen.getByText("12 pcs")).toBeInTheDocument());
  });

  it("Lewati button calls onClose without calling apply", async () => {
    const onClose = vi.fn();
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={onClose} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Lewati"));
    expect(mockApply).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Konfirmasi & Update Stok calls apply with flattened rows + user info, then closes", async () => {
    mockApply.mockResolvedValueOnce({ ditambahkan: 7, dilewati: 0 });
    const onClose = vi.fn();
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={onClose} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Konfirmasi & Update Stok"));
    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
    const arg = mockApply.mock.calls[0][0];
    expect(arg.gajianFinishingId).toBe("gf-1");
    expect(arg.userEmail).toBe("finance@deera.id");
    expect(arg.userName).toBe("Finance Admin");
    expect(arg.rows).toHaveLength(2);
    expect(mockToast.success).toHaveBeenCalledWith("Stok Gudang disinkronkan (+7 pcs).");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("toast menyebut baris yang dilewati karena sudah pernah masuk stok", async () => {
    mockApply.mockResolvedValueOnce({ ditambahkan: 0, dilewati: 2 });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Konfirmasi & Update Stok"));
    await waitFor(() =>
      expect(mockToast.success).toHaveBeenCalledWith(
        "Stok Gudang disinkronkan (+0 pcs). 2 baris sudah pernah masuk stok, dilewati.",
      ),
    );
  });

  it("excludes incomplete manual rows (no size/warna) from apply payload", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    fireEvent.click(screen.getByText("+ Tambah baris manual"));
    fireEvent.click(screen.getByText("Konfirmasi & Update Stok"));
    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
    expect(mockApply.mock.calls[0][0].rows).toHaveLength(2);
  });

  it("shows error toast and does not close when apply throws", async () => {
    mockApply.mockRejectedValueOnce(new Error("db down"));
    const onClose = vi.fn();
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={onClose} />);
    await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
    fireEvent.click(screen.getByText("Konfirmasi & Update Stok"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Stok belum diperbarui. db down"),
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows error toast when loading reconciliation fails", async () => {
    mockLoadReconciliation.mockRejectedValueOnce(new Error("network error"));
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        "Data stok finishing belum bisa dimuat. Koneksi internet terputus. Cek internet lalu coba lagi.",
      ),
    );
  });

  describe("Qty Kartu — placeholder bukan default 0 (Task 3)", () => {
    it("baris manual baru (+ Tambah baris manual) tampil KOSONG dgn placeholder '0', BUKAN pre-filled '0'", async () => {
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      fireEvent.click(screen.getByText("Ubah"));
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      const qtyInputs = document.querySelectorAll('input[type="number"]');
      const manualQtyInput = qtyInputs[qtyInputs.length - 1];
      expect(manualQtyInput).toHaveValue(null);
      expect(manualQtyInput).toHaveAttribute("placeholder", "0");
    });

    it("baris AUTO (dari kartu asli) tetap menampilkan angka kartu sungguhan sbg value, bukan kosong", async () => {
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      fireEvent.click(screen.getByText("Ubah"));
      const qtyInputs = document.querySelectorAll('input[type="number"]');
      expect(qtyInputs[0]).toHaveValue(10);
      expect(qtyInputs[1]).toHaveValue(10);
    });

    it("mengetik di baris manual tetap memicu recalc qtyDitambahkan yang benar", async () => {
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      fireEvent.click(screen.getByText("Ubah"));
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      const qtyInputs = document.querySelectorAll('input[type="number"]');
      const manualQtyInput = qtyInputs[qtyInputs.length - 1];
      fireEvent.change(manualQtyInput, { target: { value: "6" } });
      await waitFor(() => expect(screen.getByText("23 pcs")).toBeInTheDocument());
    });

    it("baris manual yg diseed dari riwayat (qtyKartuPlaceholder) tampil kosong dgn placeholder = qty riwayat", async () => {
      mockLoadReconciliation.mockResolvedValue({
        "D-07-OSK": {
          kode: "D-07-OSK",
          nama: "Gamis",
          jumlahFinance: 20,
          cardsSum: 0,
          mismatch: true,
          rows: [
            {
              kode: "D-07-OSK",
              size: "Midi",
              warna: "MERAH",
              qtyKartu: "",
              qtyKartuPlaceholder: 18,
              cardId: null,
              stokSaatIni: 0,
              terjualSaatIni: 0,
              qtyDitambahkan: 0,
            },
          ],
          soldRows: [],
          stokRows: [],
        },
      });
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      const qtyInput = document.querySelector('input[type="number"]');
      expect(qtyInput).toHaveValue(null);
      expect(qtyInput).toHaveAttribute("placeholder", "18");
    });
  });

  describe("Ukuran/Warna baris manual — auto-select kalau cuma 1 opsi (Task D #3)", () => {
    const singleOptionState = {
      "D-99-SGL": {
        kode: "D-99-SGL",
        nama: "Single",
        jumlahFinance: 8,
        cardsSum: 0,
        mismatch: true,
        rows: [],
        soldRows: [{ size: "Midi", warna: "HITAM", qty: 1 }],
        stokRows: [{ size: "Midi", warna: "HITAM", gudang: 2, cideng: 0, tegalgubug: 0 }],
      },
    };
    const singleItems = [{ kode_produk: "D-99-SGL", nama_produk: "Single", jumlah: 8 }];

    it("baris manual baru langsung terisi Ukuran+Warna kalau produk cuma punya 1 opsi masing-masing", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(singleOptionState));
      render(
        <FinishingStockModal items={singleItems} gajianFinishingId="gf-1" onClose={vi.fn()} />,
      );
      await waitFor(() => expect(screen.getByText(/D-99-SGL — Single/)).toBeInTheDocument());
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      const selects = document.querySelectorAll("select");
      const [sizeSelect, warnaSelect] = selects;
      expect(sizeSelect).toHaveValue("Midi");
      expect(warnaSelect).toHaveValue("HITAM");
    });

    it("stokSaatIni/terjualSaatIni langsung ke-lookup (recalc) begitu size+warna auto-terisi", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(singleOptionState));
      render(
        <FinishingStockModal items={singleItems} gajianFinishingId="gf-1" onClose={vi.fn()} />,
      );
      await waitFor(() => expect(screen.getByText(/D-99-SGL — Single/)).toBeInTheDocument());
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      expect(
        screen.getByText((_, node) => node?.textContent === "Stok saat ini: 2"),
      ).toBeInTheDocument();
      expect(
        screen.getByText((_, node) => node?.textContent === "Sudah terjual: 1"),
      ).toBeInTheDocument();
    });

    it("tetap kosong (bukan auto-terpilih) kalau produk punya lebih dari 1 opsi ukuran/warna", async () => {
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      fireEvent.click(screen.getByText("Ubah"));
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      const selects = document.querySelectorAll("select");
      const sizeSelect = selects[selects.length - 2];
      const warnaSelect = selects[selects.length - 1];
      expect(sizeSelect).toHaveValue("");
      expect(warnaSelect).toHaveValue("");
    });
  });

  describe("Baris kartu dgn warna/ukuran yang sudah tidak ada di produk (laporan: 'warna jadi banyak')", () => {
    const staleState = {
      "D-07-OSK": {
        ...structuredClone(baseState["D-07-OSK"]),
        rows: [
          structuredClone(baseState["D-07-OSK"].rows[0]),
          { ...structuredClone(baseState["D-07-OSK"].rows[1]), warna: "BIRU" },
        ],
      },
    };

    it("kode dgn baris warna basi TIDAK auto-collapse ke ringkasan, walau mismatch=false", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(staleState));
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      expect(screen.getByText("⚠ 1 kode perlu dicek")).toBeInTheDocument();
      expect(screen.getByText(/sudah tidak ada di daftar produk kode ini/)).toBeInTheDocument();
    });

    it("baris warna basi jadi editable (select) walau punya cardId, dgn peringatan merah", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(staleState));
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      expect(screen.getAllByText(/sudah tidak ada di daftar produk sekarang/)).toHaveLength(1);
      const warnaSelects = Array.from(document.querySelectorAll("select")).filter((s) =>
        Array.from(s.options).some(
          (o) => o.value === "BIRU" || o.value === "MERAH" || o.value === "HITAM",
        ),
      );
      expect(warnaSelects.length).toBeGreaterThan(0);
    });

    it("Konfirmasi diblokir (toast error, apply tidak dipanggil) selama baris warna basi belum dikoreksi", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(staleState));
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      fireEvent.click(screen.getByText("Konfirmasi & Update Stok"));
      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith(
          "Perbaiki dulu ukuran/warna yang sudah tidak ada di produk: D-07-OSK",
        ),
      );
      expect(mockApply).not.toHaveBeenCalled();
    });

    it("setelah warna basi dikoreksi ke warna yang valid, Konfirmasi bisa jalan normal", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(staleState));
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText(/D-07-OSK — Gamis/)).toBeInTheDocument());
      const warnaSelect = Array.from(document.querySelectorAll("select")).find((s) =>
        Array.from(s.options).some((o) => o.value === "MERAH"),
      );
      fireEvent.change(warnaSelect, { target: { value: "HITAM" } });
      fireEvent.click(screen.getByText("Konfirmasi & Update Stok"));
      await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
      expect(mockToast.error).not.toHaveBeenCalled();
    });
  });
});
