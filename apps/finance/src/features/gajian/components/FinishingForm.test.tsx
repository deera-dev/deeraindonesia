import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  useProdukList: vi.fn(() => ({ produkList: [{ kode: "D-07-OSK", nama: "Gamis" }] })),
  useSaveFinishing: vi.fn(() => mockSaveFinishing),
  useProduksiTotalMap: vi.fn(() => ({ produksiTotalByKode: { "D-07-OSK": 67 } })),
  useKancingHppMap: vi.fn(() => ({ kancingHppByKode: { "D-07-OSK": 5 } })),
  useJahit: vi.fn(() => ({ rows: [], loading: false })),
}));

import { useJahit } from "../hooks";
import FinishingForm from "./FinishingForm";

const financeKaryawanList = [{ id: "k1", nama: "Siti Finishing", tim: "finishing" }];

beforeEach(() => {
  vi.clearAllMocks();
  mockSaveFinishing.mockResolvedValue(undefined);
});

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

describe("FinishingForm — pilih produk by kode", () => {
  it("selects produk by kode and sends only the kode in the payload", async () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByTestId("produk-input-0"), { target: { value: "D-07-OSK" } });
    const jumlahInput = document.querySelectorAll("input[data-number-field]")[0];
    fireEvent.change(jumlahInput, { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Siti Finishing" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    const { payload } = mockSaveFinishing.mock.calls[0][0];
    expect(payload.items[0].kode_produk).toBe("D-07-OSK");
    expect(payload.items[0]).not.toHaveProperty("nama_produk");
  });

  it("opsi datalist produk cuma berisi kode, tanpa label nama", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const option = document.querySelector("datalist option[value='D-07-OSK']")!;
    expect(option).not.toBeNull();
    expect(option.getAttribute("label")).toBeNull();
    expect(option).toHaveTextContent("");
  });
});

describe("FinishingForm — acuan Produksi & HPP saat pilih produk", () => {
  it("tidak menampilkan acuan sebelum produk dipilih", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Total produksi/)).not.toBeInTheDocument();
  });

  it("menampilkan acuan Produksi (pcs) & HPP Kancing (/pcs) setelah kode dipilih", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByTestId("produk-input-0"), { target: { value: "D-07-OSK" } });
    expect(screen.getByText("Total produksi 67 pcs, kancing di HPP 5 per pcs")).toBeInTheDocument();
  });

  it("acuan HPP disembunyikan kalau kode belum punya Template HPP (beda dari HPP kancing_qty=0)", () => {
    render(
      <FinishingForm
        gajianId="g1"
        karyawanList={financeKaryawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByTestId("produk-input-0"), { target: { value: "D-99-XXX" } });
    expect(screen.getByText("Total produksi 0 pcs")).toBeInTheDocument();
    expect(screen.queryByText(/kancing di HPP/)).not.toBeInTheDocument();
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
    const jumlahInput = document.querySelectorAll("input[data-number-field]")[0];
    const kancingPerPcsInput = screen.getByTestId("kancing-per-pcs-0");
    fireEvent.change(jumlahInput, { target: { value: "42" } });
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
    fireEvent.change(screen.getByTestId("produk-input-0"), { target: { value: "D-07-OSK" } });
    const jumlahInput = document.querySelectorAll("input[data-number-field]")[0];
    fireEvent.change(jumlahInput, { target: { value: "10" } });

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
    fireEvent.change(screen.getByTestId("produk-input-0"), { target: { value: "D-99-XXX" } });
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
    fireEvent.change(screen.getByTestId("produk-input-0"), { target: { value: "D-07-OSK" } });
    const jumlahInput = document.querySelectorAll("input[data-number-field]")[0];
    fireEvent.change(jumlahInput, { target: { value: "10" } });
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
    const jumlahInput = document.querySelectorAll("input[data-number-field]")[0];
    fireEvent.change(jumlahInput, { target: { value: "42" } });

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
    const jumlahInput = document.querySelectorAll("input[data-number-field]")[0];
    fireEvent.change(jumlahInput, { target: { value: "42" } });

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
    const jumlahInput = document.querySelectorAll("input[data-number-field]")[0];
    fireEvent.change(jumlahInput, { target: { value: "10" } });
    fireEvent.change(screen.getByTestId("kancing-per-pcs-0"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Pakai lubang" }));
    fireEvent.change(screen.getByTestId("lubang-per-pcs-0"), { target: { value: "1" } });

    expect(screen.getByText("Finishing")).toBeInTheDocument();
    expect(screen.getByText("Rp15000")).toBeInTheDocument();
    expect(screen.getByText("Kancing, 20 buah")).toBeInTheDocument();
    expect(screen.getByText("Rp1000")).toBeInTheDocument();
    expect(screen.getByText("Lubang, 10 buah")).toBeInTheDocument();
    expect(screen.getByText("Rp750")).toBeInTheDocument();
  });
});

describe("FinishingForm: kode dari Jahit minggu ini", () => {
  const sewn = [
    {
      kartu_items: [
        { kode: "D-07-OSK", jumlah: 12 },
        { kode: "D-08-RTW", jumlah: 10 },
      ],
    },
    { kartu_items: [{ kode: "D-07-OSK", jumlah: "24" }] },
  ];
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
  const chip = (name: string) => screen.getByRole("button", { name });
  async function saved() {
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveFinishing).toHaveBeenCalled());
    return mockSaveFinishing.mock.calls[0][0].payload;
  }

  beforeEach(() => {
    vi.mocked(useJahit).mockReturnValue({ rows: sewn, loading: false } as never);
  });

  it("adds nothing by itself, a code only comes in after a tap", async () => {
    open();
    expect(screen.queryByTestId("produk-input-0")).not.toBeInTheDocument();
    expect((await saved()).items).toEqual([]);
  });

  it("one tap adds the code with its sewn pcs, and saves the same as typing it", async () => {
    open();
    fireEvent.click(chip("D-07-OSK, 36 pcs"));
    fireEvent.click(chip("D-08-RTW, 10 pcs"));
    expect(chip("D-07-OSK, 36 pcs")).toHaveAttribute("aria-pressed", "true");
    expect(await saved()).toEqual({
      gajian_id: "g1",
      karyawan_id: "k1",
      items: [
        {
          kode_produk: "D-07-OSK",
          jumlah: 36,
          kancing_per_pcs: 5,
          kancing_qty: 180,
          pakai_lubang: false,
          lubang_per_pcs: 0,
          lubang_qty: 0,
        },
        {
          kode_produk: "D-08-RTW",
          jumlah: 10,
          kancing_per_pcs: 0,
          kancing_qty: 0,
          pakai_lubang: false,
          lubang_per_pcs: 0,
          lubang_qty: 0,
        },
      ],
      total_upah: 46 * 1500 + 180 * 50,
    });
  });

  it("the pcs can be changed on the row, a second tap on the chip takes the code out", async () => {
    open();
    fireEvent.click(chip("D-07-OSK, 36 pcs"));
    fireEvent.click(chip("Kurangi D-07-OSK"));
    expect(screen.getByLabelText("Jumlah D-07-OSK")).toHaveValue("35");
    fireEvent.click(chip("D-08-RTW, 10 pcs"));
    fireEvent.click(chip("D-08-RTW, 10 pcs"));
    const { items } = await saved();
    expect(items.map((it) => [it.kode_produk, it.jumlah])).toEqual([["D-07-OSK", 35]]);
  });

  it("a code that is saved already is opened, never thrown out by its chip", async () => {
    open({
      id: "f1",
      karyawan_id: "k1",
      total_upah: 30000,
      items: [{ kode_produk: "D-07-OSK", jumlah: 20 }],
    });
    fireEvent.click(chip("D-07-OSK, 36 pcs"));
    expect(screen.getByTestId("produk-input-0")).toBeInTheDocument();
    const { items } = await saved();
    expect(items.map((it) => [it.kode_produk, it.jumlah])).toEqual([["D-07-OSK", 20]]);
  });

  it("+ Kode lain opens an empty row for a code that was not sewn this week", () => {
    open();
    fireEvent.click(chip("+ Kode lain"));
    expect(screen.getByTestId("produk-input-0")).toHaveValue("");
  });
});
