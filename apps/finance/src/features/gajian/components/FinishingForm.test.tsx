import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
  inputCls: "",
  labelCls: "",
}));
vi.mock("../../pengaturan/hooks", () => ({
  useFinanceConfig: vi.fn(() => ({
    config: {
      tarif_gosok: 500,
      tarif_lipat: 300,
      tarif_buang_benang: 200,
      tarif_pasang_pin: 100,
      tarif_hangtag: 150,
      tarif_seri: 250,
      tarif_kancing: 50,
      tarif_lubang: 75,
    },
  })),
}));
const mockSaveFinishing = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useProdukList: vi.fn(() => ({
    produkList: [{ kode: "D-07-OSK" }, { kode: "D-08-RTW" }],
  })),
  useSaveFinishing: vi.fn(() => mockSaveFinishing),
  useKancingHppMap: vi.fn(() => ({ kancingHppByKode: { "D-07-OSK": 5 } })),
  useUnpaidFinishing: vi.fn(),
  useFinishingStatus: vi.fn(),
}));

import { useFinishingStatus, useUnpaidFinishing } from "../hooks";
import FinishingForm from "./FinishingForm";

const financeKaryawanList = [{ id: "k1", nama: "Siti Finishing", tim: "finishing" }];

const status = (kode: string, cut: number, finished = 0) => ({
  kode,
  cut,
  finished,
  back: true,
  rejected: 0,
  settled: false,
});
const retry = vi.fn();
const nothingUnpaid = { offers: [], statuses: [], loading: false, failed: false, retry };

beforeEach(() => {
  vi.clearAllMocks();
  mockSaveFinishing.mockResolvedValue(undefined);
  vi.mocked(useUnpaidFinishing).mockReturnValue(nothingUnpaid);
  vi.mocked(useFinishingStatus).mockImplementation((kode) => ({
    status: kode === "D-07-OSK" ? status(kode, 67, 20) : kode ? status(kode, 0) : null,
    loading: false,
    failed: false,
  }));
});

const chip = (name: string) => screen.getByRole("button", { name });
const sheet = () => within(screen.getByRole("dialog", { name: "Tambah kode" }));

/** Adds a code the way a person does, and opens its row. */
function addKode(kode: string, pcs?: string) {
  fireEvent.click(chip("+ Tambah kode lain"));
  fireEvent.change(sheet().getByLabelText("Kode"), { target: { value: kode } });
  fireEvent.click(sheet().getByRole("button", { name: new RegExp(kode) }));
  if (pcs !== undefined)
    fireEvent.change(sheet().getByLabelText("Jumlah (pcs)"), { target: { value: pcs } });
  fireEvent.click(sheet().getByRole("button", { name: "Tambah ke daftar" }));
  fireEvent.click(chip(`Ubah ${kode}`));
}

describe("FinishingForm", () => {
  it("renders Finishing modal", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("calls saveFinishing on submit", async () => {
    const onSave = vi.fn();
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
  });

  it("meneruskan items yang disimpan + id record ke onSave (utk buka rekonsiliasi stok, permintaan Denny 2026-09)", async () => {
    mockSaveFinishing.mockResolvedValue("gf-123");
    const onSave = vi.fn();
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ items: expect.any(Array), gajianFinishingId: "gf-123" }),
      ),
    );
  });

  it("shows success toast", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Data Finishing disimpan."));
  });

  it("shows error toast when save throws", async () => {
    mockSaveFinishing.mockRejectedValueOnce(new Error("err"));
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Data gaji belum tersimpan. err"),
    );
  });
});

describe("FinishingForm — wajib pilih karyawan (finishing = 1 orang tetap)", () => {
  it("submit tanpa pilih karyawan -> toast error, tidak memanggil saveFinishing", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={
          [...financeKaryawanList, { id: "k2", nama: "Ani", tim: "finishing" }] as never
        }
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Pilih karyawan."));
    expect(mockSaveFinishing).not.toHaveBeenCalled();
  });

  it("menyertakan karyawan_id terpilih di payload yang disimpan", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.karyawan_id).toBe("k1");
  });

  it("satu-satunya orang finishing langsung terpilih, tidak perlu ditap", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    expect(mockSaveFinishing.mock.calls[0][0].payload.karyawan_id).toBe("k1");
  });

  it("hanya menampilkan karyawan tim finishing", () => {
    const mixedList = [
      { id: "k1", nama: "Siti Finishing", tim: "finishing" },
      { id: "k2", nama: "Budi Jahit", tim: "jahit" },
    ];
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={mixedList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Siti Finishing")).toBeInTheDocument();
    expect(screen.queryByText("Budi Jahit")).not.toBeInTheDocument();
  });

  it("record LAMA dgn karyawan_id tersimpan -> nama itu yang terpilih", () => {
    const initial = { id: "f1", karyawan_id: "k1", items: [] };
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        initial={initial as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Siti Finishing" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("FinishingForm — Kancing per pcs (auto-kalkulasi, bukan total manual)", () => {
  it("menghitung kancing_qty = jumlah x kancing per pcs, tidak perlu kalkulasi manual lagi", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    addKode("D-07-OSK", "42");
    const kancingPerPcsInput = screen.getByTestId("kancing-per-pcs-0");
    fireEvent.change(kancingPerPcsInput, { target: { value: "8" } });
    expect(screen.getByText("Kancing, 336 buah")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0]).toMatchObject({ jumlah: 42, kancing_per_pcs: 8, kancing_qty: 336 });
  });

  it("record LAMA (cuma py kancing_qty total, tanpa kancing_per_pcs) tetap kepakai kalau field tidak diketik ulang", async () => {
    const initial = {
      id: "f1",
      items: [{ kode_produk: "D-07-OSK", jumlah: 42, kancing_qty: 336 }],
    };
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        initial={initial as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0]).toMatchObject({ jumlah: 42, kancing_per_pcs: 8, kancing_qty: 336 });
  });
});

describe("FinishingForm — Kancing per pcs otomatis dari Template HPP (permintaan Denny 2026-09, kancing saling terhubung)", () => {
  it("entri BARU, kode dipilih, field Kancing/pcs dibiarkan kosong -> placeholder & payload pakai nilai HPP (5)", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    addKode("D-07-OSK", "10");

    const kancingInput = screen.getByTestId("kancing-per-pcs-0");
    expect((kancingInput as HTMLInputElement).placeholder).toBe("5");

    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0]).toMatchObject({ kancing_per_pcs: 5, kancing_qty: 50 });
  });

  it("kode belum punya Template HPP sama sekali -> placeholder tetap 0, TIDAK error", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    addKode("D-99-XXX", "3");
    expect((screen.getByTestId("kancing-per-pcs-0") as HTMLInputElement).placeholder).toBe("0");
  });

  it("admin ketik manual -> nilai manual MENANG, bukan fallback HPP", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    addKode("D-07-OSK", "10");
    fireEvent.change(screen.getByTestId("kancing-per-pcs-0"), { target: { value: "3" } });

    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0]).toMatchObject({ kancing_per_pcs: 3, kancing_qty: 30 });
  });

  it("record LAMA yang py snapshot kancing_per_pcs sendiri TETAP diutamakan drpd fallback HPP", async () => {
    const initial = {
      id: "f1",
      items: [{ kode_produk: "D-07-OSK", jumlah: 42, kancing_qty: 84 }],
    };
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        initial={initial as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0]).toMatchObject({ kancing_per_pcs: 2, kancing_qty: 84 });
  });
});

describe("FinishingForm — opsi Lubang (toggle per produk, qty terpisah dari Kancing)", () => {
  it("input Lubang/pcs tersembunyi sebelum 'Pakai lubang' dipilih", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("lubang-per-pcs-0")).not.toBeInTheDocument();
  });

  it("'Pakai lubang' menampilkan input Lubang/pcs, hitung lubang_qty = jumlah x lubang/pcs", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    addKode("D-08-RTW", "42");

    fireEvent.click(screen.getByRole("button", { name: "Pakai lubang" }));
    const lubangInput = screen.getByTestId("lubang-per-pcs-0");
    fireEvent.change(lubangInput, { target: { value: "3" } });
    expect(screen.getByText("Lubang, 126 buah")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0]).toMatchObject({
      pakai_lubang: true,
      lubang_per_pcs: 3,
      lubang_qty: 126,
    });
  });

  it("TIDAK menghitung biaya/qty lubang kalau toggle tidak dicentang, walau field sempat diisi lalu di-uncheck", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    addKode("D-08-RTW", "42");

    fireEvent.click(screen.getByRole("button", { name: "Pakai lubang" }));
    fireEvent.change(screen.getByTestId("lubang-per-pcs-0"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Tidak" }));

    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0]).toMatchObject({
      pakai_lubang: false,
      lubang_per_pcs: 0,
      lubang_qty: 0,
    });
  });
});

describe("FinishingForm — breakdown Total Finishing/Kancing/Lubang", () => {
  it("menampilkan breakdown total per komponen sesuai input", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    addKode("D-08-RTW", "10");
    fireEvent.change(screen.getByTestId("kancing-per-pcs-0"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Pakai lubang" }));
    fireEvent.change(screen.getByTestId("lubang-per-pcs-0"), { target: { value: "1" } });

    expect(screen.getByText("Finishing, 10 pcs")).toBeInTheDocument();
    expect(screen.getByText("Rp15000")).toBeInTheDocument();
    expect(screen.getByText("Kancing, 20 buah")).toBeInTheDocument();
    expect(screen.getByText("Rp1000")).toBeInTheDocument();
    expect(screen.getByText("Lubang, 10 buah")).toBeInTheDocument();
    expect(screen.getByText("Rp750")).toBeInTheDocument();
  });
});

describe("FinishingForm: codes still to pay", () => {
  function open(initial: unknown = null) {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        initial={initial as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
  }
  async function saved() {
    fireEvent.submit(document.querySelector("#finishing-form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    return mockSaveFinishing.mock.calls[0][0].payload;
  }
  const pcsOf = (items: { kode_produk: string; jumlah: number }[]) =>
    items.map((it) => [it.kode_produk, it.jumlah]);

  beforeEach(() => {
    vi.mocked(useUnpaidFinishing).mockReturnValue({
      ...nothingUnpaid,
      offers: [
        { kode: "D-07-OSK", pcs: 36 },
        { kode: "D-08-RTW", pcs: 10 },
      ],
      statuses: [status("D-07-OSK", 40, 4), status("D-08-RTW", 10)],
    });
  });

  it("adds nothing by itself, a code only comes in after a tap", async () => {
    open();
    expect(screen.getByText("Belum ada kode.")).toBeInTheDocument();
    expect((await saved()).items).toEqual([]);
  });

  it("one tap adds the code with its pcs, buttons and pay", async () => {
    open();
    fireEvent.click(chip("D-07-OSK, 36 pcs"));
    fireEvent.click(chip("D-08-RTW, 10 pcs"));
    expect(chip("D-07-OSK, 36 pcs")).toHaveAttribute("aria-pressed", "true");
    const none = { pakai_lubang: false, lubang_per_pcs: 0, lubang_qty: 0 };
    expect(await saved()).toEqual({
      gajian_id: "g1",
      karyawan_id: "k1",
      items: [
        { kode_produk: "D-07-OSK", jumlah: 36, kancing_per_pcs: 5, kancing_qty: 180, ...none },
        { kode_produk: "D-08-RTW", jumlah: 10, kancing_per_pcs: 0, kancing_qty: 0, ...none },
      ],
      total_upah: 46 * 1500 + 180 * 50,
    });
  });

  it("a second tap takes the code out, but never a number that was changed", async () => {
    open();
    fireEvent.click(chip("D-08-RTW, 10 pcs"));
    fireEvent.click(chip("D-08-RTW, 10 pcs"));
    expect(screen.getByText("Belum ada kode.")).toBeInTheDocument();
    fireEvent.click(chip("D-07-OSK, 36 pcs"));
    fireEvent.click(chip("Kurangi D-07-OSK"));
    fireEvent.click(chip("D-07-OSK, 36 pcs"));
    expect(chip("Tutup D-07-OSK")).toBeInTheDocument();
    expect(pcsOf((await saved()).items)).toEqual([["D-07-OSK", 35]]);
  });

  it("an entry that is saved already keeps every number, also when the list arrives later", async () => {
    vi.mocked(useUnpaidFinishing).mockReturnValue({ ...nothingUnpaid, loading: true });
    const item = { kode_produk: "D-08-RTW", jumlah: 20 };
    const entry = { id: "f1", karyawan_id: "k1", total_upah: 35000, items: [item] };
    const form = (
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        initial={entry as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );
    const { rerender } = render(form);
    expect(screen.getByText("Mencari kode yang belum digaji...")).toBeInTheDocument();
    vi.mocked(useUnpaidFinishing).mockReturnValue({
      ...nothingUnpaid,
      statuses: [status("D-08-RTW", 40, 20)],
    });
    rerender(form);
    const payload = await saved();
    expect(pcsOf(payload.items)).toEqual([["D-08-RTW", 20]]);
    expect(payload.total_upah).toBe(35000);
    expect(useUnpaidFinishing).toHaveBeenCalledWith("g1", ["D-08-RTW"]);
  });

  it("says when more is entered than is left, counting the saved pcs as free", () => {
    vi.mocked(useUnpaidFinishing).mockReturnValue({
      ...nothingUnpaid,
      statuses: [status("D-07-OSK", 40, 40)],
    });
    open({ id: "f1", karyawan_id: "k1", items: [{ kode_produk: "D-07-OSK", jumlah: 20 }] });
    expect(screen.queryByText(/Lebih/)).not.toBeInTheDocument();
    fireEvent.click(chip("Tambah D-07-OSK"));
    expect(screen.getByText("Lebih 1 pcs dari yang belum digaji.")).toBeInTheDocument();
    fireEvent.click(chip("Ubah D-07-OSK"));
    expect(
      screen.getByText("Produksi 40 pcs, 20 sudah digaji finishing, sisa 20"),
    ).toBeInTheDocument();
  });

  it("any other code is searched by its number and gets what is left", async () => {
    vi.mocked(useUnpaidFinishing).mockReturnValue(nothingUnpaid);
    open();
    fireEvent.click(chip("+ Tambah kode lain"));
    fireEvent.click(sheet().getByRole("button", { name: "Tambah ke daftar" }));
    expect(sheet().getByRole("alert")).toHaveTextContent("Pilih kodenya dulu.");
    fireEvent.change(sheet().getByLabelText("Kode"), { target: { value: "07" } });
    fireEvent.click(sheet().getByRole("button", { name: "D-07-OSK" }));
    expect(sheet().getByLabelText("Jumlah (pcs)")).toHaveValue("47");
    expect(sheet().getByText(/sisa 47/)).toBeInTheDocument();
    fireEvent.click(sheet().getByRole("button", { name: "Tambah ke daftar" }));
    expect(pcsOf((await saved()).items)).toEqual([["D-07-OSK", 47]]);
  });

  it("a number that was typed first is not replaced by the answer", () => {
    vi.mocked(useFinishingStatus).mockReturnValue({ status: null, loading: true, failed: false });
    open();
    fireEvent.click(chip("+ Tambah kode lain"));
    fireEvent.click(sheet().getByRole("button", { name: "D-07-OSK" }));
    fireEvent.change(sheet().getByLabelText("Jumlah (pcs)"), { target: { value: "12" } });
    vi.mocked(useFinishingStatus).mockReturnValue({
      status: status("D-07-OSK", 67),
      loading: false,
      failed: false,
    });
    fireEvent.click(sheet().getByRole("button", { name: "Tambah ke daftar" }));
    expect(screen.getByLabelText("Jumlah D-07-OSK")).toHaveValue("12");
  });

  it("a code that is in the list is opened, not added twice", async () => {
    open();
    fireEvent.click(chip("D-07-OSK, 36 pcs"));
    fireEvent.click(chip("+ Tambah kode lain"));
    fireEvent.click(sheet().getByRole("button", { name: "D-07-OSK" }));
    fireEvent.click(sheet().getByRole("button", { name: "Buka di daftar" }));
    expect(chip("Tutup D-07-OSK")).toBeInTheDocument();
    fireEvent.click(chip("Hapus kode ini"));
    expect((await saved()).items).toEqual([]);
  });

  it("shows the first codes and the rest on request, and can load again after a failure", () => {
    const offers = Array.from({ length: 11 }, (_, i) => ({ kode: `D-${20 + i}-ABC`, pcs: 5 }));
    vi.mocked(useUnpaidFinishing).mockReturnValue({ ...nothingUnpaid, offers, failed: true });
    open();
    expect(screen.queryByText("D-30-ABC, 5 pcs")).not.toBeInTheDocument();
    fireEvent.click(chip("Lihat 3 kode lagi"));
    expect(screen.getByText("D-30-ABC, 5 pcs")).toBeInTheDocument();
    fireEvent.click(chip("Coba lagi"));
    expect(retry).toHaveBeenCalled();
  });
});
