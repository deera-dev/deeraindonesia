import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

// Saran admin: "dropdown dari dan ke nya jangan default terisi": transfer baru
// mulai tanpa lokasi, jadi kebanyakan test memilih lokasi dulu.
const chip = (group: "Dari" | "Ke", name: string) =>
  within(screen.getByRole("group", { name: group })).getByRole("button", { name });
async function pilihLokasi(from = "Gudang", to?: string) {
  await userEvent.click(chip("Dari", from));
  if (to) await userEvent.click(chip("Ke", to));
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tap = (name: string | RegExp) => userEvent.click(button(name));
const plus = () => tap("Tambah 1 seri D-01-OSK Midi");
const card = (kode = "D-01-OSK") =>
  screen.getByRole("heading", { name: kode, level: 3 }).closest("article") as HTMLElement;
const openColors = (kode = "D-01-OSK") => tap(`Ubah warna ${kode}`);
const stepper = (name: string) => screen.getByLabelText(`Jumlah ${name}`);
const submitButton = () => button(/^(Buat Surat Jalan|Perbarui)$/);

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
    render(<TransferForm onClose={onClose} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByTestId("backdrop"));
    expect(onClose).toHaveBeenCalled();
  });

  it("memanggil onClose saat klik Tutup", async () => {
    const onClose = vi.fn();
    render(<TransferForm onClose={onClose} onSaved={vi.fn()} />);
    await userEvent.click(button("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  // Stok ngorder (dibawa keliling toko) bisa jadi "dari" maupun "ke" di
  // Transfer, sama seperti gudang/cideng/tegalgubug, lihat TRANSFER_LOCATIONS
  // di marketDay.js.
  it("Ngorder tersedia sbg pilihan Dari & Ke, dan bisa dipilih sbg asal", async () => {
    stokState.items = [makeStokItem({ ngorder: 2 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    for (const group of ["Dari", "Ke"] as const) {
      for (const name of ["Gudang", "Cideng", "Tegalgubug", "Ngorder"]) {
        expect(chip(group, name)).toHaveAttribute("aria-pressed", "false");
      }
    }
    await pilihLokasi("Ngorder", "Gudang");
    await plus();
    await userEvent.click(submitButton());
    await waitFor(() =>
      expect(createTransferMock).toHaveBeenCalledWith(
        expect.objectContaining({ fromLocation: "ngorder", toLocation: "gudang" }),
      ),
    );
  });

  it("dua tap cukup untuk rute, lalu pilihannya melipat jadi satu baris", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Cideng");
    expect(screen.queryByRole("group", { name: "Dari" })).toBeNull();
    expect(screen.getByRole("region", { name: "Rute" })).toHaveTextContent("Gudang⇄Cideng");
    await tap("Ubah");
    expect(chip("Dari", "Gudang")).toHaveAttribute("aria-pressed", "true");
  });

  it("menampilkan pesan loading stok", async () => {
    stokState.loading = true;
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    expect(screen.getByText(/memuat stok/i)).toBeInTheDocument();
  });

  it("menampilkan pesan stok kosong saat items=[]", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    expect(screen.getByText(/tidak ada stok/i)).toBeInTheDocument();
  });

  it("menampilkan pesan 'tidak ada hasil' saat search tidak match", async () => {
    stokState.items = [makeStokItem()];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    const searchInput = screen.getByPlaceholderText(/cari kode/i);
    await userEvent.type(searchInput, "XYZNOTFOUND");
    expect(screen.getByText(/tidak ada hasil/i)).toBeInTheDocument();
  });

  it("baris produk: kode, ukuran, stok, dan cukup berapa seri", async () => {
    productsState = [{ kode: "D-01-OSK", warna: ["HITAM", "NAVY", "MAROON"] } as never];
    stokState.items = [
      makeStokItem({ gudang: 10 }),
      makeStokItem({ id: "s2", warna: "NAVY", gudang: 4 }),
    ];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    expect(card()).toHaveTextContent("Midi 14 pcs");
    expect(card()).toHaveTextContent("2 dari 3 warna, cukup 4 seri");
  });

  describe("+ 1 seri", () => {
    beforeEach(async () => {
      stokState.items = [
        makeStokItem({ id: "s1", warna: "HITAM", gudang: 5 }),
        makeStokItem({ id: "s2", warna: "NAVY", gudang: 2 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("Gudang", "Cideng");
    });

    it("tap pertama jadi 1 seri, lalu bisa ditambah dan dikurangi", async () => {
      await plus();
      expect(card()).toHaveTextContent("1 seri2 pcs");
      await plus();
      expect(card()).toHaveTextContent("2 seri4 pcs");
      await tap("Kurangi 1 seri D-01-OSK Midi");
      expect(card()).toHaveTextContent("1 seri2 pcs");
      await userEvent.click(submitButton());
      await waitFor(() => expect(createTransferMock).toHaveBeenCalled());
      expect(createTransferMock.mock.calls[0][0].items).toEqual([
        { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 1 },
        { kode: "D-01-OSK", size: "Midi", warna: "NAVY", qty: 1 },
      ]);
    });

    it("seri tidak lengkap tidak pernah masuk sendiri: lembar warna dibuka", async () => {
      await plus();
      await plus();
      await tap("Pilih warna yang masih ada D-01-OSK Midi");
      expect(card()).toHaveTextContent("2 seri4 pcs");
      const sheet = screen.getByRole("dialog", { name: "D-01-OSK" });
      expect(within(sheet).getByLabelText("Jumlah HITAM, Midi")).toHaveValue("2");
    });

    it("pcs di luar seri disebut terpisah", async () => {
      await plus();
      await openColors();
      await userEvent.type(stepper("HITAM, Midi"), "{backspace}4");
      await tap("Selesai");
      expect(card()).toHaveTextContent("1 seri+ 3 pcs");
    });
  });

  it("jumlah per warna lewat Ubah warna, tidak bisa di bawah 0", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    await openColors();
    await tap("Tambah HITAM, Midi");
    expect(stepper("HITAM, Midi")).toHaveValue("1");
    await tap("Kurangi HITAM, Midi");
    expect(stepper("HITAM, Midi")).toHaveValue("");
    expect(button("Kurangi HITAM, Midi")).toBeDisabled();
  });

  it("Kosongkan menghapus semua jumlah dalam satu kode", async () => {
    stokState.items = [
      makeStokItem({ id: "s1", gudang: 5 }),
      makeStokItem({ id: "s2", size: "Gamis", gudang: 5 }),
      makeStokItem({ id: "s3", kode: "D-02-OSK", gudang: 5 }),
    ];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    await plus();
    await tap("Tambah 1 seri D-01-OSK Gamis");
    await tap("Tambah 1 seri D-02-OSK Midi");
    await openColors();
    await tap("Kosongkan");
    await tap("Selesai");
    expect(button("Tambah 1 seri D-01-OSK Midi")).toHaveTextContent("+ 1 seri");
    expect(card("D-02-OSK")).toHaveTextContent("1 seri");
  });

  it("submit tanpa item: tombol submit disabled saat belum ada item dipilih", () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(submitButton()).toBeDisabled();
  });

  it("dari==tujuan: peringatan tampil dan tidak bisa disimpan", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Gudang");
    await plus();
    expect(screen.getByText(/tidak boleh sama/i)).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
    expect(createTransferMock).not.toHaveBeenCalled();
  });

  it("submit berhasil: memanggil createTransfer, onSaved, clearDraft", async () => {
    const savedTransfer = { transfer_no: "SJ-DONE-001", id: "t99", items: [] };
    createTransferMock.mockResolvedValue(savedTransfer);
    stokState.items = [makeStokItem({ gudang: 10 })];
    const onSaved = vi.fn();
    render(<TransferForm onClose={vi.fn()} onSaved={onSaved} />);
    await pilihLokasi("Gudang", "Cideng");
    await plus();
    await userEvent.click(submitButton());
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(savedTransfer));
    expect(clearDraftMock).toHaveBeenCalled();
  });

  it("submit error: menampilkan pesan error", async () => {
    createTransferMock.mockRejectedValue(new Error("Jaringan putus"));
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Cideng");
    await plus();
    await userEvent.click(submitButton());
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

  it("Lokasi lain: isi nama tujuan sendiri, stok di sana tidak bertambah", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Lokasi lain");
    await plus();
    expect(submitButton()).toBeDisabled();
    await userEvent.type(screen.getByPlaceholderText(/Cth: Reseller/i), "Reseller Bandung");
    expect(screen.getByText(/stoknya tidak bertambah di sana/)).toBeInTheDocument();
    await userEvent.click(submitButton());
    await waitFor(() =>
      expect(createTransferMock).toHaveBeenCalledWith(
        expect.objectContaining({ fromLocation: "gudang", toLocation: "Reseller Bandung" }),
      ),
    );
  });

  it("Lokasi lain yang sudah bernama tetap bisa diganti ke tempat di daftar dengan satu tap", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Lokasi lain");
    await userEvent.type(screen.getByLabelText("Nama lokasi tujuan"), "Reseller");
    await userEvent.click(chip("Ke", "Cideng"));
    await plus();
    await userEvent.click(submitButton());
    await waitFor(() =>
      expect(createTransferMock).toHaveBeenCalledWith(
        expect.objectContaining({ fromLocation: "gudang", toLocation: "cideng" }),
      ),
    );
  });

  it("Dari juga bisa diganti dengan satu tap sesudah mengetik lokasi lain", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Lokasi lain");
    await userEvent.type(screen.getByLabelText("Nama lokasi tujuan"), "Reseller");
    await userEvent.click(chip("Dari", "Tegalgubug"));
    expect(screen.getByText("Ganti Lokasi Asal?")).toBeInTheDocument();
  });

  it("rute lokasi lain melipat lewat Selesai, bukan sendiri", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Lokasi lain");
    const route = within(screen.getByRole("region", { name: "Rute" }));
    expect(route.queryByRole("button", { name: "Selesai" })).toBeNull();
    await userEvent.type(screen.getByLabelText("Nama lokasi tujuan"), "Reseller");
    await userEvent.click(screen.getByLabelText("Cari barang"));
    expect(chip("Ke", "Cideng")).toBeInTheDocument();
    await userEvent.click(route.getByRole("button", { name: "Selesai" }));
    expect(screen.queryByRole("group", { name: "Ke" })).toBeNull();
    expect(screen.getByRole("region", { name: "Rute" })).toHaveTextContent("Gudang→Reseller");
  });

  it("bar bawah menyebut jumlah kode dan pcs, lihat isi membuka daftar pilihan", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    await plus();
    await tap(/1 kode, lihat isi/);
    const sheet = screen.getByRole("dialog", { name: "Isi transfer" });
    expect(sheet).toHaveTextContent("D-01-OSKMidi: Hitam 11 pcs");
    await userEvent.click(within(sheet).getByRole("button", { name: "Ubah D-01-OSK" }));
    expect(screen.getByRole("dialog", { name: "D-01-OSK" })).toBeInTheDocument();
  });

  it("catatan ikut tersimpan", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Cideng");
    await tap("+ Catatan");
    await userEvent.type(screen.getByLabelText("Catatan"), "Titip Wulan");
    await plus();
    await userEvent.click(submitButton());
    await waitFor(() =>
      expect(createTransferMock).toHaveBeenCalledWith({
        fromLocation: "gudang",
        toLocation: "cideng",
        notes: "Titip Wulan",
        items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 1 }],
      }),
    );
  });

  it("ganti Dari yang sudah terisi: ditanya dulu, lalu pilihan direset", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    await plus();
    expect(card()).toHaveTextContent("1 seri1 pcs");

    await userEvent.click(chip("Dari", "Cideng"));
    expect(screen.getByText(/Ganti Lokasi Asal/i)).toBeInTheDocument();
    await userEvent.click(screen.getByText("Ya, Ganti"));

    expect(card()).not.toHaveTextContent("1 pcs");
    expect(chip("Dari", "Cideng")).toHaveAttribute("aria-pressed", "true");
  });

  it("ganti Dari dibatalkan → pilihan TIDAK direset", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    await plus();
    await userEvent.click(chip("Dari", "Cideng"));
    await tap("Batal");
    expect(card()).toHaveTextContent("1 seri1 pcs");
    expect(chip("Dari", "Gudang")).toHaveAttribute("aria-pressed", "true");
  });

  it("ganti Ke yang sudah terisi juga ditanya dulu", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Cideng");
    await tap("Ubah");
    await userEvent.click(chip("Ke", "Tegalgubug"));
    expect(screen.getByText(/Ganti Lokasi Tujuan/i)).toBeInTheDocument();
    await userEvent.click(screen.getByText("Ya, Ganti"));
    expect(screen.getByRole("region", { name: "Rute" })).toHaveTextContent("Gudang⇄Tegalgubug");
  });

  it("mengurutkan kode sesuai urutan produk resmi (dari useProducts), bukan alfabet (permintaan Denny 2026-08)", async () => {
    productsState = [
      { kode: "D-009-LDN", created_at: "2026-03-01" } as never,
      { kode: "D-01-DNM", created_at: "2026-01-01" } as never,
    ];
    stokState.items = [
      makeStokItem({ id: "s1", kode: "D-01-DNM", size: "Midi", warna: "BIRU" }),
      makeStokItem({ id: "s2", kode: "D-009-LDN", size: "Midi Jumbo", warna: "COKLAT" }),
    ];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    const kodeHeaders = screen.getAllByRole("heading", { name: /^D-(009-LDN|01-DNM)$/ });
    expect(kodeHeaders.map((el) => el.textContent)).toEqual(["D-009-LDN", "D-01-DNM"]);
  });

  it("kode yang tidak ada di daftar produk ditaruh paling akhir (tiebreak alfabet)", async () => {
    productsState = [{ kode: "D-01-DNM", created_at: "2026-01-01" } as never];
    stokState.items = [
      makeStokItem({ id: "s1", kode: "D-99-ZZZ", size: "Midi", warna: "BIRU" }),
      makeStokItem({ id: "s2", kode: "D-01-DNM", size: "Midi", warna: "HITAM" }),
    ];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang");
    const kodeHeaders = screen.getAllByRole("heading", { name: /^D-(99-ZZZ|01-DNM)$/ });
    expect(kodeHeaders.map((el) => el.textContent)).toEqual(["D-01-DNM", "D-99-ZZZ"]);
  });

  it("tombol tukar membalik Dari dan Ke, dan mereset pilihan barang", async () => {
    stokState.items = [makeStokItem({ gudang: 10 })];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    await pilihLokasi("Gudang", "Cideng");
    await plus();
    expect(card()).toHaveTextContent("1 seri1 pcs");
    await tap(/tukar lokasi/i);
    expect(screen.getByRole("region", { name: "Rute" })).toHaveTextContent("Cideng⇄Gudang");
    expect(card()).not.toHaveTextContent("1 pcs");
    expect(submitButton()).toBeDisabled();
  });

  it("tidak ada tombol tukar sebelum rute lengkap atau saat Ke lokasi lain", async () => {
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /tukar lokasi/i })).toBeNull();
    await pilihLokasi("Gudang", "Lokasi lain");
    await userEvent.type(screen.getByPlaceholderText(/Cth: Reseller/i), "Reseller{Enter}");
    expect(screen.getByRole("region", { name: "Rute" })).toHaveTextContent("Gudang→Reseller");
    expect(screen.queryByRole("button", { name: /tukar lokasi/i })).toBeNull();
  });

  it("mode edit: rute, jumlah, dan catatan terisi dari data lama", () => {
    const init = {
      from_location: "cideng",
      to_location: "tegalgubug",
      notes: "Titipan",
      items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 3 }],
    };
    stokState.items = [makeStokItem()];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
    expect(screen.getByRole("region", { name: "Rute" })).toHaveTextContent("Cideng⇄Tegalgubug");
    expect(screen.getByLabelText("Catatan")).toHaveValue("Titipan");
    expect(card()).toHaveTextContent("3 seri3 pcs");
  });

  it("mode edit: barang yang stoknya sudah kosong disebut, bukan hilang diam-diam", () => {
    const init = {
      from_location: "gudang",
      to_location: "cideng",
      items: [
        { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 3 },
        { kode: "D-09-OSK", size: "Midi", warna: "HITAM", qty: 2 },
      ],
    };
    stokState.items = [makeStokItem()];
    render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
    expect(screen.getByText("1 warna tidak ikut, stoknya sudah kosong di Gudang.")).toBeVisible();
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

      await userEvent.click(submitButton());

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

      await userEvent.click(submitButton());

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

      await userEvent.click(submitButton());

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
      expect(screen.getByRole("region", { name: "Rute" })).toHaveTextContent("Cideng⇄Gudang");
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
      await waitFor(() => expect(card()).toHaveTextContent("4 seri4 pcs"));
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
      await waitFor(() => expect(card()).toHaveTextContent("5 seri5 pcs"));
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
      await waitFor(() => expect(card()).toHaveTextContent("5 seri5 pcs"));
      await userEvent.click(submitButton());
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
  describe("Tanpa pilih warna", () => {
    const DUA_WARNA = [
      makeStokItem({ id: "s1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 10 }),
      makeStokItem({ id: "s2", kode: "D-01-OSK", size: "Midi", warna: "MERAH", gudang: 7 }),
    ];
    const ADA = (n: number) => new RegExp(`ada ${n}, gabungan semua warna`);

    it("ada di lembar warna, dengan total stok semua warna", async () => {
      stokState.items = DUA_WARNA;
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("Gudang");
      await openColors();
      expect(screen.getByText("Hitam")).toBeInTheDocument();
      expect(screen.getByText("Merah")).toBeInTheDocument();
      expect(screen.getByText(ADA(17))).toBeInTheDocument();
    });

    it("tidak ada untuk kode+size yang cuma 1 warna", async () => {
      stokState.items = [makeStokItem({ gudang: 10 })];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("Gudang");
      await openColors();
      expect(screen.queryByText("Tanpa pilih warna")).not.toBeInTheDocument();
    });

    it("jumlah dibatasi total gabungan semua warna", async () => {
      stokState.items = DUA_WARNA;
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("Gudang");
      await openColors();
      await userEvent.type(stepper("Tanpa pilih warna, Midi"), "99");
      expect(stepper("Tanpa pilih warna, Midi")).toHaveValue("17");
    });

    it("dikirim sebagai item warna '_' dgn flag aggregate:true", async () => {
      createTransferMock.mockResolvedValue({ transfer_no: "SJ-TOTAL-001", id: "t200", items: [] });
      stokState.items = DUA_WARNA;
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("Gudang", "Cideng");
      await openColors();
      await tap("Tambah Tanpa pilih warna, Midi");
      await tap("Selesai");
      await userEvent.click(submitButton());

      await waitFor(() =>
        expect(createTransferMock).toHaveBeenCalledWith(
          expect.objectContaining({
            items: [{ kode: "D-01-OSK", size: "Midi", warna: "_", qty: 1, aggregate: true }],
          }),
        ),
      );
    });

    it("mode edit dgn item aggregate: jumlahnya terisi", async () => {
      const init = {
        from_location: "gudang",
        to_location: "cideng",
        items: [{ kode: "D-01-OSK", size: "Midi", warna: "_", qty: 5, aggregate: true }],
      };
      stokState.items = DUA_WARNA;
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
      expect(card()).toHaveTextContent("5 pcs");
      await openColors();
      expect(stepper("Tanpa pilih warna, Midi")).toHaveValue("5");
    });

    // Permintaan user: "bisa ga campuran sekarang ada yang pake warna ada
    // yang pakai total?", ya, keduanya boleh dalam transfer yang sama.
    it("campur: per warna DAN tanpa pilih warna, keduanya terkirim dalam satu transfer", async () => {
      createTransferMock.mockResolvedValue({ transfer_no: "SJ-MIX-001", id: "t300", items: [] });
      stokState.items = DUA_WARNA;
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("Gudang", "Cideng");
      await openColors();
      await tap("Tambah HITAM, Midi");
      await tap("Tambah HITAM, Midi");
      // Sisa yang BELUM dipilih per warna (17 - 2 = 15) jadi batas.
      expect(screen.getByText(ADA(15))).toBeInTheDocument();
      await userEvent.type(stepper("Tanpa pilih warna, Midi"), "4");
      await tap("Selesai");
      await userEvent.click(submitButton());

      await waitFor(() => expect(createTransferMock).toHaveBeenCalled());
      expect(createTransferMock.mock.calls[0][0].items).toEqual([
        { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 2 },
        { kode: "D-01-OSK", size: "Midi", warna: "_", qty: 4, aggregate: true },
      ]);
    });

    it("yang sudah dipilih tanpa warna mengurangi jatah seri dan warna", async () => {
      stokState.items = [
        makeStokItem({ id: "s1", warna: "HITAM", gudang: 5 }),
        makeStokItem({ id: "s2", warna: "MERAH", gudang: 5 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
      await pilihLokasi("Gudang", "Cideng");
      await openColors();
      await userEvent.type(stepper("Tanpa pilih warna, Midi"), "10");
      await userEvent.type(stepper("HITAM, Midi"), "2");
      expect(stepper("HITAM, Midi")).toHaveValue("");
      expect(screen.getAllByText(/ada 5, tinggal bisa 0/)).toHaveLength(2);
      await tap("Selesai");
      expect(card()).toHaveTextContent("10 pcs");
      expect(button("Pilih warna yang masih ada D-01-OSK Midi")).toBeDisabled();
      expect(submitButton()).toBeEnabled();
    });

    it("jumlah lama yang melebihi stok tidak bisa disimpan, alasannya tertulis", async () => {
      const init = {
        from_location: "gudang",
        to_location: "cideng",
        items: [
          { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 },
          { kode: "D-01-OSK", size: "Midi", warna: "_", qty: 7, aggregate: true },
        ],
      };
      stokState.items = [
        makeStokItem({ id: "s1", warna: "HITAM", gudang: 5 }),
        makeStokItem({ id: "s2", warna: "MERAH", gudang: 5 }),
      ];
      render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} initialData={init as never} />);
      expect(screen.getByRole("alert")).toHaveTextContent(
        "D-01-OSK Midi dipilih 12 pcs, stok di Gudang cuma 10. Kurangi dulu.",
      );
      expect(submitButton()).toBeDisabled();
      await openColors();
      await tap("Kurangi Tanpa pilih warna, Midi");
      expect(stepper("Tanpa pilih warna, Midi")).toHaveValue("5");
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });
});
