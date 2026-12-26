import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createTransferMock = vi.fn();
const updateTransferMock = vi.fn();
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  useCreateTransfer: () => createTransferMock,
  useUpdateTransfer: () => updateTransferMock,
}));

const stokState = { items: [] as unknown[], loading: false };
vi.mock("@deera/shared/features/stok/hooks", () => ({
  useStokByLocation: () => stokState,
}));

let productsState = [];
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: productsState, loading: false }),
}));

let draftState = null;
const saveDraftMock = vi.fn();
const clearDraftMock = vi.fn();
vi.mock("../hooks", () => ({
  readTransferDraft: () => draftState,
  useTransferDraftActions: () => ({ saveDraft: saveDraftMock, clearDraft: clearDraftMock }),
}));

const { default: TransferForm } = await import("./TransferForm");

function makeStokItem(overrides = {}) {
  return {
    id: "s1",
    kode: "D-01-OSK",
    size: "Midi",
    warna: "HITAM",
    gudang: 10,
    cideng: 5,
    tegalgubug: 3,
    ...overrides,
  };
}

beforeEach(() => {
  stokState.items = [];
  stokState.loading = false;
  productsState = [];
  draftState = null;
  saveDraftMock.mockReset();
  clearDraftMock.mockReset();
  createTransferMock.mockReset();
  updateTransferMock.mockReset();
});

// BUG FIX (November 2026, saran admin: "dropdown dari dan ke nya jangan
// default terisi, defaultnya kosong") — Dari/Ke Lokasi transfer BARU
// sekarang default kosong, jadi kebanyakan test perlu pilih lokasi dulu
// secara eksplisit (pilihan PERTAMA, dari kosong, tidak perlu konfirmasi)
// sebelum bisa berinteraksi dgn daftar stok.
async function pilihLokasi(from = "gudang", to?: string) {
  const selects = screen.getAllByRole("combobox");
  await userEvent.selectOptions(selects[0], from);
  if (to) await userEvent.selectOptions(screen.getAllByRole("combobox")[1], to);
}

describe("TransferForm", () => {
  it("menampilkan header 'Buat Transfer Stok' untuk mode baru", () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.getByText(/Buat Transfer Stok/i)).toBeInTheDocument();
  });

  it("menampilkan header 'Edit Transfer' untuk mode edit", () => {
    const init = {
      from_location: "gudang",
      to_location: "cideng",
      notes: "",
      items: [],
    };
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
    expect(screen.getByText(/Edit Transfer/i)).toBeInTheDocument();
  });

  it("memanggil onClose saat klik backdrop", async () => {
    const onClose = vi.fn();
    const { container } = render(<TransferForm onClose={onClose} onSaved={vi.fn()} />);
    await userEvent.click(container.querySelector(".absolute.inset-0") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("memanggil onClose saat klik ✕", async () => {
    const onClose = vi.fn();
    render(<TransferForm onClose={onClose} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByText("✕"));
    expect(onClose).toHaveBeenCalled();
  });

  it("memanggil onClose saat klik Batal", async () => {
    const onClose = vi.fn();
    render(<TransferForm onClose={onClose} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByText("Batal"));
    expect(onClose).toHaveBeenCalled();
  });

  // Stok ngorder (dibawa keliling toko) bisa jadi "dari" maupun "ke" di
  // Transfer, sama seperti gudang/cideng/tegalgubug — lihat TRANSFER_LOCATIONS
  // di marketDay.js.
  it("Ngorder tersedia sbg pilihan Dari & Ke Lokasi, dan bisa dipilih sbg keduanya", async () => {
    stokState.items = [makeStokItem({ ngorder: 2 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    const [fromSelect, toSelect] = screen.getAllByRole("combobox");
    const fromOptionValues = [...(fromSelect as HTMLSelectElement).options].map((o) => o.value);
    const toOptionValues = [...(toSelect as HTMLSelectElement).options].map((o) => o.value);
    expect(fromOptionValues).toEqual(
      expect.arrayContaining(["gudang", "cideng", "tegalgubug", "ngorder"]),
    );
    expect(toOptionValues).toEqual(
      expect.arrayContaining(["gudang", "cideng", "tegalgubug", "ngorder"]),
    );

    await userEvent.selectOptions(fromSelect, "ngorder");
    expect((fromSelect as HTMLInputElement).value).toBe("ngorder");
    await userEvent.selectOptions(toSelect, "gudang");

    await userEvent.click(await screen.findByText("+"));
    await userEvent.click(screen.getByText(/Buat Surat Jalan/));
    await waitFor(() =>
      expect(createTransferMock).toHaveBeenCalledWith(
        expect.objectContaining({ fromLocation: "ngorder", toLocation: "gudang" }),
      ),
    );
  });

  it("menampilkan pesan loading stok", async () => {
    stokState.loading = true;
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    expect(screen.getByText(/memuat stok/i)).toBeInTheDocument();
  });

  it("menampilkan pesan stok kosong saat items=[]", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    expect(screen.getByText(/tidak ada stok/i)).toBeInTheDocument();
  });

  it("menampilkan pesan 'tidak ada hasil' saat search tidak match", async () => {
    stokState.items = [makeStokItem()];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    const searchInput = screen.getByPlaceholderText(/cari kode/i);
    await userEvent.type(searchInput, "XYZNOTFOUND");
    expect(screen.getByText(/tidak ada hasil/i)).toBeInTheDocument();
  });

  it("menampilkan item stok dengan kode, size, warna, dan qty tersedia", async () => {
    stokState.items = [makeStokItem()];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("Midi")).toBeInTheDocument();
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText(/10 pcs tersedia/)).toBeInTheDocument();
  });

  it("stepper +1 menambah qty", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    await userEvent.click(screen.getByText("+"));
    expect(screen.getByDisplayValue("1")).toBeInTheDocument();
  });

  it("stepper -1 mengurangi qty (tidak di bawah 0)", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    await userEvent.click(screen.getByText("+"));
    await userEvent.click(screen.getByText("−"));
    const input = screen.getAllByPlaceholderText("0")[0];
    expect((input as HTMLInputElement).value).toBe("");
  });

  it("Seri Penuh +1 per item kode", async () => {
    stokState.items = [makeStokItem({ id: "s1", size: "Midi", gudang: 5 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    await userEvent.click(screen.getByText("Seri Penuh"));
    expect(screen.getByDisplayValue("1")).toBeInTheDocument();
  });

  it("Reset menghapus semua qty dalam satu kode", async () => {
    stokState.items = [makeStokItem({ id: "s1", gudang: 5 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    await userEvent.click(screen.getByText("+"));
    await userEvent.click(screen.getByText("Reset"));
    const input = screen.getAllByPlaceholderText("0")[0];
    expect((input as HTMLInputElement).value).toBe("");
  });

  it("submit tanpa item: tombol submit disabled saat belum ada item dipilih", () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.getByText("Buat Surat Jalan")).toBeDisabled();
  });

  it("submit dari==tujuan: menampilkan error 'tidak boleh sama'", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang", "gudang");
    await userEvent.click(screen.getByText("+"));
    await userEvent.click(screen.getByText("Buat Surat Jalan"));
    expect(screen.getByText(/tidak boleh sama/i)).toBeInTheDocument();
  });

  it("submit berhasil: memanggil createTransfer, onSaved, clearDraft", async () => {
    const savedTransfer = { transfer_no: "SJ-DONE-001", id: "t99", items: [] };
    createTransferMock.mockResolvedValue(savedTransfer);
    stokState.items = [makeStokItem({ gudang: 10 })];
    const onSaved = vi.fn();
    render(<TransferForm onClose={vi.fn()} onSaved={onSaved} />);
    await pilihLokasi("gudang", "cideng");
    await userEvent.click(screen.getByText("+"));
    await userEvent.click(screen.getByText("Buat Surat Jalan"));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(savedTransfer));
    expect(clearDraftMock).toHaveBeenCalled();
  });

  it("submit error: menampilkan pesan error", async () => {
    createTransferMock.mockRejectedValue(new Error("Jaringan putus"));
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang", "cideng");
    await userEvent.click(screen.getByText("+"));
    await userEvent.click(screen.getByText("Buat Surat Jalan"));
    await waitFor(() => expect(screen.getByText("Jaringan putus")).toBeInTheDocument());
  });

  it("banner draft tersimpan saat ada draft dengan selected", () => {
    (draftState as any) = {
      fromLoc: "gudang",
      toLoc: "cideng",
      selected: { "D-01-OSK__Midi__HITAM": 2 },
      notes: "",
    };
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.getByText(/draft tersimpan dipulihkan/i)).toBeInTheDocument();
  });

  it("Hapus draft memanggil clearDraft dan menyembunyikan banner", async () => {
    (draftState as any) = {
      fromLoc: "gudang",
      toLoc: "cideng",
      selected: { "D-01-OSK__Midi__HITAM": 2 },
      notes: "",
    };
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByText("Hapus draft"));
    expect(clearDraftMock).toHaveBeenCalled();
    expect(screen.queryByText(/draft tersimpan/i)).not.toBeInTheDocument();
  });

  it("Lokasi lain → toggle custom to-loc input", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByText(/lokasi lain/i));
    expect(screen.getByPlaceholderText(/Cth: Reseller/i)).toBeInTheDocument();
  });

  it("customToLoc kosong: tombol submit disabled saat teks lokasi belum diisi", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    await userEvent.click(screen.getByText("+"));
    await userEvent.click(screen.getByText(/lokasi lain/i));
    expect(screen.getByText("Buat Surat Jalan")).toBeDisabled();
  });

  it("RingkasanAccordion toggle buka/tutup", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    await userEvent.click(screen.getByText("+"));
    expect(screen.getByText(/ringkasan transfer/i)).toBeInTheDocument();
    await userEvent.click(screen.getByText(/ringkasan transfer/i));
    expect(screen.getAllByText("D-01-OSK").length).toBeGreaterThan(0);
  });

  it("fromLoc change (lewat dialog konfirmasi) mereset selected", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    const fromSelect = screen.getAllByRole("combobox")[0];
    await userEvent.selectOptions(fromSelect, "gudang");
    await userEvent.click(screen.getByText("+"));
    expect(screen.getByDisplayValue("1")).toBeInTheDocument();

    await userEvent.selectOptions(fromSelect, "cideng");
    expect(screen.getByText(/Ganti Lokasi Asal/i)).toBeInTheDocument();
    await userEvent.click(screen.getByText("Ya, Ganti"));

    expect(screen.queryByDisplayValue("1")).not.toBeInTheDocument();
  });

  it("ganti Dari Lokasi yang sudah terisi dibatalkan → selected TIDAK direset", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    const fromSelect = screen.getAllByRole("combobox")[0];
    await userEvent.selectOptions(fromSelect, "gudang");
    await userEvent.click(screen.getByText("+"));

    await userEvent.selectOptions(fromSelect, "cideng");
    expect(screen.getByText(/Ganti Lokasi Asal/i)).toBeInTheDocument();
    await userEvent.click(screen.getAllByText("Batal").at(-1)!);

    expect(screen.getByDisplayValue("1")).toBeInTheDocument();
    expect(fromSelect).toHaveValue("gudang");
  });

  it("warningnya muncul saat from==to (preset)", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang", "gudang");
    expect(screen.getByText(/tidak boleh sama/i)).toBeInTheDocument();
  });

  it("mengurutkan kode sesuai urutan produk resmi (dari useProducts), bukan alfabet (permintaan Denny 2026-08)", async () => {
    productsState = [
      { kode: "D-009-LDN", nama: "Midi Jumbo X", created_at: "2026-03-01" } as never,
      { kode: "D-01-DNM", nama: "Midi Y", created_at: "2026-01-01" } as never,
    ];
    stokState.items = [
      makeStokItem({ id: "s1", kode: "D-01-DNM", size: "Midi", warna: "BIRU" }),
      makeStokItem({ id: "s2", kode: "D-009-LDN", size: "Midi Jumbo", warna: "COKLAT" }),
    ];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    const kodeHeaders = screen.getAllByText(/^D-(009-LDN|01-DNM)$/);
    expect(kodeHeaders.map((el) => el.textContent)).toEqual(["D-009-LDN", "D-01-DNM"]);
  });

  it("kode yang tidak ada di daftar produk ditaruh paling akhir (tiebreak alfabet)", async () => {
    productsState = [{ kode: "D-01-DNM", nama: "Midi Y", created_at: "2026-01-01" } as never];
    stokState.items = [
      makeStokItem({ id: "s1", kode: "D-99-ZZZ", size: "Midi", warna: "BIRU" }),
      makeStokItem({ id: "s2", kode: "D-01-DNM", size: "Midi", warna: "HITAM" }),
    ];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang");
    const kodeHeaders = screen.getAllByText(/^D-(99-ZZZ|01-DNM)$/);
    expect(kodeHeaders.map((el) => el.textContent)).toEqual(["D-01-DNM", "D-99-ZZZ"]);
  });

  it("tombol swap menukar Dari Lokasi <-> Ke Lokasi (preset)", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang", "cideng");
    const selects = screen.getAllByRole("combobox");
    expect(selects[0]).toHaveValue("gudang");
    expect(selects[1]).toHaveValue("cideng");

    await userEvent.click(screen.getByRole("button", { name: /tukar lokasi/i }));

    expect(selects[0]).toHaveValue("cideng");
    expect(selects[1]).toHaveValue("gudang");
  });

  it("tombol swap mereset pilihan barang (fromLoc berubah -> stokItems scope beda)", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang", "cideng");
    await userEvent.click(screen.getByText("+"));
    expect(screen.getByDisplayValue("1")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /tukar lokasi/i }));

    expect(screen.queryByDisplayValue("1")).not.toBeInTheDocument();
  });

  it("tombol swap disabled saat belum pilih lokasi (preset)", () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.getByRole("button", { name: /tukar lokasi/i })).toBeDisabled();
  });

  it("tombol swap disabled saat Ke Lokasi custom (tidak ada swap simetris)", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang", "cideng");
    await userEvent.click(screen.getByText(/lokasi lain/i));
    expect(screen.getByRole("button", { name: /tukar lokasi/i })).toBeDisabled();
  });

  it("klik swap saat custom aktif tidak mengubah apa pun (no-op)", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("gudang", "cideng");
    await userEvent.click(screen.getByText(/lokasi lain/i));
    const swapBtn = screen.getByRole("button", { name: /tukar lokasi/i });
    await userEvent.click(swapBtn);
    const selects = screen.getAllByRole("combobox");
    expect(selects[0]).toHaveValue("gudang");
  });

  it("mode edit: mengisi initialData ke form (from/to/notes)", () => {
    const init = {
      from_location: "cideng",
      to_location: "tegalgubug",
      items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 3 }],
    };
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
    const selects = screen.getAllByRole("combobox");
    expect(selects[0]).toHaveValue("cideng");
  });

  // BUG FIX (November 2026) — laporan admin: "Edit Transfer" malah bikin
  // transfer BARU (handleSubmit SELALU memanggil createTransfer, tidak
  // pernah updateTransfer, walau tombolnya sendiri bilang "Perbarui"),
  // transfer lama tetap nyangkut pending tanpa tersentuh. Kalau admin
  // approve keduanya, stok dipindah 2x utk barang yang sama.
  describe("submit mode edit — BUG FIX: update yang lama, bukan bikin baru", () => {
    function makeEditInit(overrides = {}) {
      return {
        id: "t50",
        transfer_no: "SJ-EDIT-001",
        status: "pending",
        from_location: "gudang",
        to_location: "cideng",
        notes: "catatan lama",
        items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 3 }],
        ...overrides,
      };
    }

    it("memanggil updateTransfer(initialData, payload) — BUKAN createTransfer sama sekali", async () => {
      const init = makeEditInit();
      stokState.items = [makeStokItem({ gudang: 10 })];
      updateTransferMock.mockResolvedValue(undefined);
      const onSaved = vi.fn();
      render(<TransferForm onClose={vi.fn()} onSaved={onSaved} initialData={init as never} />);

      await userEvent.click(screen.getByText("Perbarui"));

      await waitFor(() =>
        expect(updateTransferMock).toHaveBeenCalledWith(
          init,
          expect.objectContaining({
            fromLocation: "gudang",
            toLocation: "cideng",
            notes: "catatan lama",
            items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 3 }],
          }),
        ),
      );
      expect(createTransferMock).not.toHaveBeenCalled();
      expect(onSaved).toHaveBeenCalledWith(init);
    });

    it("TIDAK memanggil clearDraft (draft itu cuma utk transfer baru, bukan edit)", async () => {
      stokState.items = [makeStokItem({ gudang: 10 })];
      updateTransferMock.mockResolvedValue(undefined);
      render(
        <TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={makeEditInit() as never} />,
      );

      await userEvent.click(screen.getByText("Perbarui"));

      await waitFor(() => expect(updateTransferMock).toHaveBeenCalled());
      expect(clearDraftMock).not.toHaveBeenCalled();
    });

    it("gagal update → menampilkan pesan error, onSaved tidak dipanggil", async () => {
      stokState.items = [makeStokItem({ gudang: 10 })];
      updateTransferMock.mockRejectedValue(new Error("Hanya transfer pending yang bisa diedit."));
      const onSaved = vi.fn();
      render(
        <TransferForm onClose={vi.fn()} onSaved={onSaved} initialData={makeEditInit() as never} />,
      );

      await userEvent.click(screen.getByText("Perbarui"));

      await waitFor(() =>
        expect(screen.getByText("Hanya transfer pending yang bisa diedit.")).toBeInTheDocument(),
      );
      expect(onSaved).not.toHaveBeenCalled();
    });
  });

  describe("mode duplicate (Salin & Balik)", () => {
    function makeDuplicateData(overrides = {}) {
      return {
        from_location: "cideng",
        to_location: "gudang",
        notes: "Salin & balik dari SJ-20260101-ABC",
        items: [
          { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 10 },
          { kode: "D-02-SFN", size: "Gamis", warna: "", qty: 5 },
        ],
        ...overrides,
      };
    }

    it("menampilkan header 'Salin & Balik Transfer'", () => {
      render(
        <TransferForm onClose={vi.fn()} onSaved={vi.fn()} duplicateData={makeDuplicateData()} />,
      );
      expect(screen.getByText(/Salin & Balik Transfer/i)).toBeInTheDocument();
    });

    it("lokasi dari/ke terisi dari duplicateData (sudah dibalik oleh caller) + notes terisi", () => {
      render(
        <TransferForm onClose={vi.fn()} onSaved={vi.fn()} duplicateData={makeDuplicateData()} />,
      );
      const selects = screen.getAllByRole("combobox");
      expect(selects[0]).toHaveValue("cideng");
      expect(selects[1]).toHaveValue("gudang");
      expect(screen.getByDisplayValue(/Salin & balik dari SJ-20260101-ABC/)).toBeInTheDocument();
    });

    it("qty di-cap ke stok riil yang tersedia sekarang (stok < qty asli)", async () => {
      stokState.items = [
        makeStokItem({ kode: "D-01-OSK", size: "Midi", warna: "HITAM", cideng: 4 }),
      ];
      render(
        <TransferForm
          onClose={vi.fn()}
          onSaved={vi.fn()}
          duplicateData={makeDuplicateData({
            items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 10 }],
          })}
        />,
      );
      await waitFor(() => expect(screen.getByDisplayValue("4")).toBeInTheDocument());
    });

    it("qty tidak berubah kalau stok riil >= qty asli (di-cap ke qty asli, bukan stok penuh)", async () => {
      stokState.items = [
        makeStokItem({ kode: "D-01-OSK", size: "Midi", warna: "HITAM", cideng: 20 }),
      ];
      render(
        <TransferForm
          onClose={vi.fn()}
          onSaved={vi.fn()}
          duplicateData={makeDuplicateData({
            items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 }],
          })}
        />,
      );
      await waitFor(() => expect(screen.getByDisplayValue("5")).toBeInTheDocument());
    });

    it("item dgn stok riil 0 di-drop dan dihitung sbg info 'tidak disertakan'", async () => {
      stokState.items = [
        makeStokItem({ kode: "D-01-OSK", size: "Midi", warna: "HITAM", cideng: 10 }),
      ];
      render(
        <TransferForm onClose={vi.fn()} onSaved={vi.fn()} duplicateData={makeDuplicateData()} />,
      );
      await waitFor(() =>
        expect(
          screen.getByText(/1 item tidak disertakan karena stoknya sudah kosong/i),
        ).toBeInTheDocument(),
      );
    });

    it("submit mode duplicate memanggil createTransfer (transfer BARU, bukan update)", async () => {
      const savedTransfer = { transfer_no: "SJ-BALIK-001", id: "t100", items: [] };
      createTransferMock.mockResolvedValue(savedTransfer);
      stokState.items = [
        makeStokItem({ kode: "D-01-OSK", size: "Midi", warna: "HITAM", cideng: 10 }),
      ];
      const onSaved = vi.fn();
      render(
        <TransferForm
          onClose={vi.fn()}
          onSaved={onSaved}
          duplicateData={makeDuplicateData({
            items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 }],
          })}
        />,
      );
      await waitFor(() => expect(screen.getByDisplayValue("5")).toBeInTheDocument());
      await userEvent.click(screen.getByText("Buat Surat Jalan"));
      await waitFor(() => expect(onSaved).toHaveBeenCalledWith(savedTransfer));
      expect(createTransferMock).toHaveBeenCalledWith(
        expect.objectContaining({
          fromLocation: "cideng",
          toLocation: "gudang",
          items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 }],
        }),
      );
    });

    it("mode duplicate tidak menampilkan banner draft tersimpan walau ada draft lama", () => {
      (draftState as any) = {
        fromLoc: "gudang",
        toLoc: "cideng",
        selected: { "D-01-OSK__Midi__HITAM": 2 },
        notes: "",
      };
      render(
        <TransferForm onClose={vi.fn()} onSaved={vi.fn()} duplicateData={makeDuplicateData()} />,
      );
      expect(screen.queryByText(/draft tersimpan dipulihkan/i)).not.toBeInTheDocument();
    });
  });

  // Transfer Tanpa Warna (Desember 2026) — permintaan: transfer ke pasar
  // bisa masukin TOTAL qty per kode+size tanpa pilih warna, supaya SO
  // lengkap per-warna cukup di Gudang saja. Lihat migrasi
  // 20261203_transfer_tanpa_warna.sql. Tab "Per Warna" dan "Tanpa Warna
  // (Total)" BISA DICAMPUR dalam satu transfer — bukan mode eksklusif —
  // karena RPC approve_transfer memproses item satu per satu secara
  // berurutan terhadap stok yang live.
  describe("tab Tanpa Warna (Total)", () => {
    it("tab Per Warna / Tanpa Warna selalu tampil, termasuk saat edit", () => {
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      expect(screen.getByText("Per Warna")).toBeInTheDocument();
      expect(screen.getByText(/Tanpa Warna \(Total\)/)).toBeInTheDocument();

      const init = {
        from_location: "gudang",
        to_location: "cideng",
        items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 3 }],
      };
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
      expect(screen.getAllByText("Per Warna").length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Tanpa Warna \(Total\)/).length).toBeGreaterThan(0);
    });

    it("klik Tanpa Warna menggabungkan semua warna kode+size jadi satu baris dgn total stok", async () => {
      stokState.items = [
        makeStokItem({ id: "s1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 10 }),
        makeStokItem({ id: "s2", kode: "D-01-OSK", size: "Midi", warna: "MERAH", gudang: 7 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("gudang");
      expect(screen.getByText("HITAM")).toBeInTheDocument();
      expect(screen.getByText("MERAH")).toBeInTheDocument();

      await userEvent.click(screen.getByText(/Tanpa Warna \(Total\)/));

      expect(screen.queryByText("HITAM")).not.toBeInTheDocument();
      expect(screen.queryByText("MERAH")).not.toBeInTheDocument();
      expect(screen.getByText(/17 pcs tersedia \(gabungan semua warna\)/)).toBeInTheDocument();
    });

    it("kode+size dgn cuma 1 warna disembunyikan dari tab Tanpa Warna", async () => {
      stokState.items = [
        makeStokItem({ id: "s1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 10 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("gudang");
      await userEvent.click(screen.getByText(/Tanpa Warna \(Total\)/));
      expect(screen.getByText(/cuma 1 warna/i)).toBeInTheDocument();
    });

    it("qty di tab Tanpa Warna di-cap ke total gabungan semua warna", async () => {
      stokState.items = [
        makeStokItem({ id: "s1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 10 }),
        makeStokItem({ id: "s2", kode: "D-01-OSK", size: "Midi", warna: "MERAH", gudang: 7 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("gudang");
      await userEvent.click(screen.getByText(/Tanpa Warna \(Total\)/));

      const input = screen.getByPlaceholderText("0");
      await userEvent.type(input, "99");
      expect((input as HTMLInputElement).value).toBe("17");
    });

    it("submit tab Tanpa Warna mengirim item warna '_' dgn flag aggregate:true", async () => {
      const savedTransfer = { transfer_no: "SJ-TOTAL-001", id: "t200", items: [] };
      createTransferMock.mockResolvedValue(savedTransfer);
      stokState.items = [
        makeStokItem({ id: "s1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 10 }),
        makeStokItem({ id: "s2", kode: "D-01-OSK", size: "Midi", warna: "MERAH", gudang: 7 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("gudang", "cideng");
      await userEvent.click(screen.getByText(/Tanpa Warna \(Total\)/));
      await userEvent.click(screen.getByText("+"));
      await userEvent.click(screen.getByText("Buat Surat Jalan"));

      await waitFor(() =>
        expect(createTransferMock).toHaveBeenCalledWith(
          expect.objectContaining({
            items: [{ kode: "D-01-OSK", size: "Midi", warna: "_", qty: 1, aggregate: true }],
          }),
        ),
      );
    });

    it("mode edit dgn item aggregate: qty terisi di tab Tanpa Warna", async () => {
      const init = {
        from_location: "gudang",
        to_location: "cideng",
        items: [{ kode: "D-01-OSK", size: "Midi", warna: "_", qty: 5, aggregate: true }],
      };
      stokState.items = [
        makeStokItem({ id: "s1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 10 }),
        makeStokItem({ id: "s2", kode: "D-01-OSK", size: "Midi", warna: "MERAH", gudang: 7 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
      await userEvent.click(screen.getAllByText(/Tanpa Warna \(Total\)/)[0]);
      expect(await screen.findByDisplayValue("5")).toBeInTheDocument();
    });

    // Permintaan user: "bisa ga campuran sekarang ada yang pake warna ada
    // yang pakai total?" — jawabannya ya, keduanya boleh dipilih sekaligus
    // dalam transfer yang sama.
    it("campur: pilih qty di tab Per Warna DAN tab Tanpa Warna, keduanya terkirim dalam satu transfer", async () => {
      const savedTransfer = { transfer_no: "SJ-MIX-001", id: "t300", items: [] };
      createTransferMock.mockResolvedValue(savedTransfer);
      stokState.items = [
        makeStokItem({ id: "s1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 10 }),
        makeStokItem({ id: "s2", kode: "D-01-OSK", size: "Midi", warna: "MERAH", gudang: 7 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("gudang", "cideng");

      // Tab Per Warna: pilih 2 HITAM.
      const hitamRow = screen.getByText("HITAM").closest("div.flex-1")!.parentElement;
      await userEvent.click(within(hitamRow as never).getByText("+"));
      await userEvent.click(within(hitamRow as never).getByText("+"));

      // Tab Tanpa Warna: sisa yang BELUM dipilih per-warna (17 - 2 = 15) jadi batas, pilih 4.
      await userEvent.click(screen.getByText(/Tanpa Warna \(Total\)/));
      expect(screen.getByText(/15 pcs tersedia/)).toBeInTheDocument();
      const totalInput = screen.getByPlaceholderText("0");
      await userEvent.type(totalInput, "4");

      await userEvent.click(screen.getByText("Buat Surat Jalan"));

      await waitFor(() =>
        expect(createTransferMock).toHaveBeenCalledWith(
          expect.objectContaining({
            items: expect.arrayContaining([
              { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 2 },
              { kode: "D-01-OSK", size: "Midi", warna: "_", qty: 4, aggregate: true },
            ]),
          }),
        ),
      );
      expect(createTransferMock.mock.calls[0][0].items).toHaveLength(2);
    });
  });
});
