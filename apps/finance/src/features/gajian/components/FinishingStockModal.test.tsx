import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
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
    variants: [{ size: "Midi" }, { size: "Gamis" }],
    warna: ["MERAH", "HITAM"],
  },
  { kode: "D-99-SGL", variants: [{ size: "Midi" }], warna: ["HITAM"] },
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

const items = [{ kode_produk: "D-07-OSK", jumlah: 20 }];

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
    expect(screen.getByText("Masukkan Sekarang").closest("button")).toBeDisabled();
    resolveFn(clone(baseState));
  });

  it("calls useLoadFinishingReconciliation with the provided items once on mount", () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(mockLoadReconciliation).toHaveBeenCalledTimes(1);
    expect(mockLoadReconciliation).toHaveBeenCalledWith(items, "gf-1");
  });

  it("renders per-kode section with rows after loading", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    expect(screen.getByText("1 kode siap")).toBeInTheDocument();
    expect(screen.getByText(/20 pcs dari finishing 20 pcs/)).toBeInTheDocument();
    expect(screen.getByText("Midi · MERAH")).toBeInTheDocument();
    expect(document.querySelectorAll("select")).toHaveLength(0);
    expect(screen.getByText(/Total tambah ke Gudang/)).toBeInTheDocument();
    expect(screen.getByText("17 pcs")).toBeInTheDocument();
  });

  it("leaves out a code with more pieces than were finished, and says why", async () => {
    mockLoadReconciliation.mockResolvedValue({
      "D-07-OSK": { ...structuredClone(baseState["D-07-OSK"]), mismatch: true, jumlahFinance: 15 },
    });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(
      await screen.findByText(/Baris di bawah 20 pcs, padahal yang difinishing 15 pcs/),
    ).toBeInTheDocument();
    expect(screen.getByText("1 kode perlu dicek")).toBeInTheDocument();
    expect(screen.getByText("Finishing: 15 pcs")).toBeInTheDocument();
    expect(screen.getByText("Masukkan Sekarang").closest("button")).toBeDisabled();

    const qty = document.querySelectorAll("input[data-number-field]")[1]!;
    fireEvent.change(qty, { target: { value: "5" } });
    expect(screen.queryByText(/padahal yang difinishing/)).not.toBeInTheDocument();
    expect(document.querySelectorAll("input[data-number-field]")).toHaveLength(2);
    expect(screen.getByText("Masukkan Sekarang").closest("button")).toBeEnabled();
  });

  it("takes fewer pieces than were finished only once the rest is marked as broken or lost", async () => {
    mockLoadReconciliation.mockResolvedValue({
      "D-07-OSK": { ...structuredClone(baseState["D-07-OSK"]), mismatch: true, jumlahFinance: 22 },
    });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    const tick = await screen.findByRole("checkbox", { name: /2 pcs itu rusak atau hilang/ });
    expect(screen.getByText("Masukkan Sekarang").closest("button")).toBeDisabled();
    fireEvent.click(tick);
    fireEvent.change(document.querySelectorAll("input[data-number-field]")[0]!, {
      target: { value: "9" },
    });
    expect(screen.getByRole("checkbox", { name: /3 pcs itu rusak/ })).not.toBeChecked();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByText("Masukkan Sekarang"));
    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
    expect(mockApply.mock.calls[0]![0].rows.map((r) => r.qtyKartu)).toEqual([9, 10]);
  });

  it("puts in the codes that fit and leaves the others out", async () => {
    const other = structuredClone(baseState["D-07-OSK"]);
    mockLoadReconciliation.mockResolvedValue({
      ...clone(baseState),
      "D-99-SGL": {
        ...other,
        kode: "D-99-SGL",
        jumlahFinance: 8,
        mismatch: true,
        rows: [{ ...other.rows[1], kode: "D-99-SGL", cardId: "c9" }],
      },
    });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    fireEvent.click(await screen.findByText("Masukkan 1 kode"));
    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
    expect(mockApply.mock.calls[0]![0].rows.map((r) => r.cardId)).toEqual(["c1", "c2"]);
    expect(screen.getByText("17 pcs")).toBeInTheDocument();
  });

  it("adds nothing for a code that is all in stock or sold", async () => {
    const state = structuredClone(baseState["D-07-OSK"]);
    state.rows = state.rows.map((r) => ({ ...r, qtyDitambahkan: 0 }));
    mockLoadReconciliation.mockResolvedValue({ "D-07-OSK": { ...state, jumlahFinance: 9 } });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(await screen.findByText(/Tidak ada yang ditambah/)).toBeInTheDocument();
    expect(screen.getByText("0 pcs")).toBeInTheDocument();
  });

  it("does not show mismatch banner when state.mismatch is false", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    expect(screen.queryByText(/beda dengan catatan Finance/)).not.toBeInTheDocument();
  });

  it("adds a manual row when '+ Tambah baris manual' clicked", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    const selectsBefore = document.querySelectorAll("select");
    fireEvent.click(screen.getByText("+ Tambah baris manual"));
    const selectsAfter = document.querySelectorAll("select");
    expect(selectsAfter.length).toBe(selectsBefore.length + 2);
  });

  it("removes any row, card rows too", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    expect(screen.getAllByText("− Hapus baris")).toHaveLength(2);
    fireEvent.click(screen.getByText("+ Tambah baris manual"));
    expect(screen.getAllByText("− Hapus baris")).toHaveLength(3);
    fireEvent.click(screen.getAllByText("− Hapus baris")[0]!);
    expect(screen.getAllByText("− Hapus baris")).toHaveLength(2);
    expect(screen.queryByText("MERAH", { selector: "p" })).not.toBeInTheDocument();
  });

  it("recalculates qtyDitambahkan when editing qtyKartu of an existing row", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    const qtyInputs = document.querySelectorAll("input[data-number-field]");
    fireEvent.change(qtyInputs[0], { target: { value: "5" } });
    fireEvent.click(screen.getByRole("checkbox"));
    await waitFor(() => expect(screen.getByText("12 pcs")).toBeInTheDocument());
  });

  it("Lewati button calls onClose without calling apply", async () => {
    const onClose = vi.fn();
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={onClose} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Batal"));
    expect(mockApply).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Konfirmasi & Update Stok calls apply with flattened rows + user info, then closes", async () => {
    mockApply.mockResolvedValueOnce({ ditambahkan: 7, dilewati: 0 });
    const onClose = vi.fn();
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={onClose} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Masukkan Sekarang"));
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
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Masukkan Sekarang"));
    await waitFor(() =>
      expect(mockToast.success).toHaveBeenCalledWith(
        "Stok Gudang disinkronkan (+0 pcs). 2 baris sudah pernah masuk stok, dilewati.",
      ),
    );
  });

  it("excludes incomplete manual rows (no size/warna) from apply payload", async () => {
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Ubah"));
    fireEvent.click(screen.getByText("+ Tambah baris manual"));
    fireEvent.click(screen.getByText("Masukkan Sekarang"));
    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
    expect(mockApply.mock.calls[0][0].rows).toHaveLength(2);
  });

  it("shows error toast and does not close when apply throws", async () => {
    mockApply.mockRejectedValueOnce(new Error("db down"));
    const onClose = vi.fn();
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={onClose} />);
    await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
    fireEvent.click(screen.getByText("Masukkan Sekarang"));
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
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      fireEvent.click(screen.getByText("Ubah"));
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      const qtyInputs = document.querySelectorAll("input[data-number-field]");
      const manualQtyInput = qtyInputs[qtyInputs.length - 1];
      expect(manualQtyInput).toHaveValue("");
      expect(manualQtyInput).toHaveAttribute("placeholder", "0");
    });

    it("baris AUTO (dari kartu asli) tetap menampilkan angka kartu sungguhan sbg value, bukan kosong", async () => {
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      fireEvent.click(screen.getByText("Ubah"));
      const qtyInputs = document.querySelectorAll("input[data-number-field]");
      expect(qtyInputs[0]).toHaveValue("10");
      expect(qtyInputs[1]).toHaveValue("10");
    });

    it("mengetik di baris manual tetap memicu recalc qtyDitambahkan yang benar", async () => {
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      fireEvent.click(screen.getByText("Ubah"));
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      const qtyInputs = document.querySelectorAll("input[data-number-field]");
      const manualQtyInput = qtyInputs[qtyInputs.length - 1];
      fireEvent.change(manualQtyInput, { target: { value: "6" } });
      const rowsText = document.querySelectorAll("b.text-aurum-accent");
      expect(rowsText[rowsText.length - 1]).toHaveTextContent("6");
    });

    it("baris manual yg diseed dari riwayat (qtyKartuPlaceholder) tampil kosong dgn placeholder = qty riwayat", async () => {
      mockLoadReconciliation.mockResolvedValue({
        "D-07-OSK": {
          kode: "D-07-OSK",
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
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      const qtyInput = document.querySelector("input[data-number-field]")!;
      expect(qtyInput).toHaveValue("");
      expect(qtyInput).toHaveAttribute("placeholder", "18");
    });
  });

  describe("Ukuran/Warna baris manual — auto-select kalau cuma 1 opsi (Task D #3)", () => {
    const singleOptionState = {
      "D-99-SGL": {
        kode: "D-99-SGL",
        jumlahFinance: 8,
        cardsSum: 0,
        mismatch: true,
        rows: [],
        soldRows: [{ size: "Midi", warna: "HITAM", qty: 1 }],
        stokRows: [{ size: "Midi", warna: "HITAM", gudang: 2, cideng: 0, tegalgubug: 0 }],
      },
    };
    const singleItems = [{ kode_produk: "D-99-SGL", jumlah: 8 }];

    it("baris manual baru langsung terisi Ukuran+Warna kalau produk cuma punya 1 opsi masing-masing", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(singleOptionState));
      render(
        <FinishingStockModal items={singleItems} gajianFinishingId="gf-1" onClose={vi.fn()} />,
      );
      await waitFor(() => expect(screen.getByText("D-99-SGL")).toBeInTheDocument());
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
      await waitFor(() => expect(screen.getByText("D-99-SGL")).toBeInTheDocument());
      fireEvent.click(screen.getByText("+ Tambah baris manual"));
      expect(
        screen.getByText((_, node) => node?.textContent === "Stok saat ini: 2"),
      ).toBeInTheDocument();
      expect(
        screen.getByText((_, node) => node?.textContent === "Terjual/dikirim: 1"),
      ).toBeInTheDocument();
    });

    it("tetap kosong (bukan auto-terpilih) kalau produk punya lebih dari 1 opsi ukuran/warna", async () => {
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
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
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      expect(screen.getByText("1 kode perlu dicek")).toBeInTheDocument();
      expect(screen.getByText(/Perbaiki baris yang ditandai/)).toBeInTheDocument();
    });

    it("baris warna basi jadi editable (select) walau punya cardId, dgn peringatan merah", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(staleState));
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      expect(screen.getAllByText(/sudah tidak ada di produk. Pilih yang benar/)).toHaveLength(1);
      const warnaSelects = Array.from(document.querySelectorAll("select")).filter((s) =>
        Array.from(s.options).some(
          (o) => o.value === "BIRU" || o.value === "MERAH" || o.value === "HITAM",
        ),
      );
      expect(warnaSelects.length).toBeGreaterThan(0);
    });

    it("a code with a stale color can't go in until it is corrected", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(staleState));
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      expect(screen.getByText("Masukkan Sekarang").closest("button")).toBeDisabled();
    });

    it("setelah warna basi dikoreksi ke warna yang valid, Konfirmasi bisa jalan normal", async () => {
      mockLoadReconciliation.mockResolvedValue(clone(staleState));
      render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
      await waitFor(() => expect(screen.getByText("D-07-OSK")).toBeInTheDocument());
      const warnaSelect = Array.from(document.querySelectorAll("select")).find((s) =>
        Array.from(s.options).some((o) => o.value === "MERAH"),
      );
      fireEvent.change(warnaSelect as never, { target: { value: "HITAM" } });
      fireEvent.click(screen.getByText("Masukkan Sekarang"));
      await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
      expect(mockToast.error).not.toHaveBeenCalled();
    });
  });
});

describe("a batch that went into stock when it was saved", () => {
  const fromBatch = { inStock: 10, unchecked: 10, counted: false };
  const state = (jumlahFinance) => {
    const s = clone(baseState);
    Object.assign(s["D-07-OSK"], {
      jumlahFinance,
      batchStock: [
        {
          kode: "D-07-OSK",
          batch_id: "b1",
          size: "Midi",
          warna: "MERAH",
          qty: 10,
          in_stock: 10,
          unchecked: 10,
          counted: false,
        },
      ],
      stokRows: [{ size: "Midi", warna: "MERAH", gudang: 10, cideng: 0, tegalgubug: 0 }],
      soldRows: [],
      rows: [{ ...s["D-07-OSK"].rows[0], batchId: "b1", qtyDitambahkan: 0, fromBatch }],
    });
    return s;
  };

  it("is only matched", async () => {
    mockLoadReconciliation.mockResolvedValue(state(10));
    mockApply.mockResolvedValue({ ditambahkan: 0, dikurangi: 0, dilewati: 0 });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(await screen.findByText(/Sudah masuk Gudang sejak produksinya dicatat/)).toBeVisible();
    expect(screen.getByText("sudah di stok")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Masukkan Sekarang"));
    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
  });

  it("8 of 10 finished: lower the row, and Gudang goes down by 2", async () => {
    mockLoadReconciliation.mockResolvedValue(state(8));
    mockApply.mockResolvedValue({ ditambahkan: 0, dikurangi: 2, dilewati: 0 });
    render(<FinishingStockModal items={items} gajianFinishingId="gf-1" onClose={vi.fn()} />);
    expect(await screen.findByText(/Kalau 2 pcs itu rusak atau hilang/)).toBeInTheDocument();
    expect(screen.getByText("Masukkan Sekarang").closest("button")).toBeDisabled();
    expect(
      screen.getByText("10 pcs sudah masuk Gudang sejak dicatat, 10 belum dicek."),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByDisplayValue("10"), { target: { value: "8" } });
    expect(screen.getByText(/Dikurangi dari Gudang/)).toHaveTextContent("2 pcs");
    fireEvent.click(screen.getByText("Masukkan Sekarang"));
    await waitFor(() =>
      expect(mockToast.success).toHaveBeenCalledWith("Stok Gudang disinkronkan (−2 pcs)."),
    );
  });
});
