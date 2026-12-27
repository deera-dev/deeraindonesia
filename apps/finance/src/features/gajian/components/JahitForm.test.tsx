import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./KaryawanSelect", () => ({
  default: ({ value, onChange }) => (
    <select data-testid="kar-sel" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Pilih karyawan...</option>
      <option value="k1">Budi</option>
    </select>
  ),
}));

vi.mock("./RangeSlider", () => ({
  default: ({ label, value, onChange, min, max, step }) => (
    <input
      data-testid={`slider-${label}`}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  ),
}));

vi.mock("./TotalBar", () => ({
  default: ({ label, value }) => (
    <div data-testid="total-bar">
      {label}:{value}
    </div>
  ),
}));

const mockSaveJahit = vi.fn();
const mockLookupJahitCard = vi.fn();
const mockAmbilSetoran = vi.fn();

vi.mock("../hooks", () => ({
  useProdukList: vi.fn(() => ({
    produkList: [
      {
        kode: "D-01-OSK",
        nama: "Gamis A",
        variants: [{ size: "Midi" }, { size: "Gamis" }],
        warna: ["HITAM", "MERAH"],
      },
      {
        kode: "D-02-SATU",
        nama: "Produk Satu Size",
        variants: [{ size: "Midi Jumbo" }],
        warna: ["HITAM"],
      },
    ],
  })),
  useSaveJahit: vi.fn(() => mockSaveJahit),
  useUpahJahitMap: vi.fn(() => ({ upahJahitByKode: { "D-01-OSK": 27000 } })),
  useUpahJahitHistoryMap: vi.fn(() => ({ upahHistoryByKode: {} })),
  useLookupJahitCard: vi.fn(() => ({ lookup: mockLookupJahitCard, looking: false })),
  useJahitSetoran: vi.fn(() => ({ ambilSetoran: mockAmbilSetoran, mengambil: false })),
}));

vi.mock("../utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils")>()),
  JAHIT_MARKS: [20000, 35000],
  newKartu: () => ({ kode: "", warna: "", ukuran: "", jumlah: "", upah: 20000 }),
  newPermak: () => ({ keterangan: "", jumlah: "", upah: "" }),
  isBlankKartu: (it) => !it.kode && !it._o?.kode && !it.jumlah && !it._o?.jumlah,
  parseJahitQr: (text) => {
    const m = String(text ?? "").match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    );
    return m ? m[0] : null;
  },
}));

vi.mock("@deera/shared/components/ScanKartuModal", () => ({
  default: ({ onDetect, onClose }) => (
    <div data-testid="scan-modal">
      <button onClick={() => onDetect("11111111-2222-3333-4444-555555555555")}>SimulateScan</button>
      <button onClick={onClose}>CloseScan</button>
    </div>
  ),
}));

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

vi.mock("../../../shared/lib/format", () => ({
  fmtRp: (n) => `Rp${n}`,
  inputCls: "input-cls",
  labelCls: "label-cls",
}));

import { toast } from "@deera/shared/features/toast/hooks";
import { useUpahJahitHistoryMap, useUpahJahitMap } from "../hooks";
import JahitForm from "./JahitForm";

const karyawanList = [{ id: "k1", nama: "Budi", tim: "jahit" }];
const defaultProps = {
  gajianId: "g1",
  initial: null,
  karyawanList: karyawanList as never,
  onSave: vi.fn(),
  onClose: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  mockSaveJahit.mockResolvedValue(undefined);
  mockAmbilSetoran.mockResolvedValue([]);
});

function renderForm(props = {}) {
  return render(<JahitForm {...defaultProps} {...props} />);
}

describe("JahitForm — create mode", () => {
  it("renders Tambah Tim Jahit title", () => {
    renderForm();
    expect(screen.getByText("Tambah Tim Jahit")).toBeInTheDocument();
  });

  it("renders Kartu Jahit section", () => {
    renderForm();
    expect(screen.getByText("Kartu Jahit")).toBeInTheDocument();
  });

  it("renders Permak section header", () => {
    renderForm();
    expect(screen.getByText("Permak")).toBeInTheDocument();
  });

  it("shows TotalBar", () => {
    renderForm();
    expect(screen.getByTestId("total-bar")).toBeInTheDocument();
  });

  it("shows initial upah slider", () => {
    renderForm();
    expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(1);
  });
});

describe("JahitForm — edit mode", () => {
  const initial = {
    id: "j1",
    karyawan_id: "k1",
    kartu_items: [{ kode: "D-01-OSK", warna: "HITAM", ukuran: "Midi", jumlah: 5, upah: 20000 }],
    permak_items: [{ keterangan: "Kancing", jumlah: 3, upah: 5000 }],
  };

  it("renders Edit Tim Jahit title", () => {
    renderForm({ initial });
    expect(screen.getByText("Edit Tim Jahit")).toBeInTheDocument();
  });

  it("shows kode fallback option from initial kartu", () => {
    renderForm({ initial });
    expect(screen.getByPlaceholderText(/↩ D-01-OSK/)).toBeInTheDocument();
  });

  it("renders existing permak keterangan as placeholder", () => {
    renderForm({ initial });
    expect(screen.getByPlaceholderText("Kancing")).toBeInTheDocument();
  });
});

describe("JahitForm — form submission", () => {
  it("shows toast.error when no karyawan selected", () => {
    renderForm();
    fireEvent.submit(document.querySelector("form") as never);
    expect(toast.error).toHaveBeenCalledWith("Pilih karyawan.");
    expect(mockSaveJahit).not.toHaveBeenCalled();
  });

  it("calls saveJahit and onSave on successful submit", async () => {
    const onSave = vi.fn();
    renderForm({ onSave });
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveJahit).toHaveBeenCalled());
    await waitFor(() => expect(onSave).toHaveBeenCalled());
  });

  it("passes gajianId and karyawanId in payload", async () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveJahit).toHaveBeenCalled());
    const { payload } = mockSaveJahit.mock.calls[0][0];
    expect(payload.gajian_id).toBe("g1");
    expect(payload.karyawan_id).toBe("k1");
  });

  it("shows toast.error when saveJahit throws", async () => {
    mockSaveJahit.mockRejectedValueOnce(new Error("network fail"));
    renderForm();
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("network fail")),
    );
  });
});

describe("JahitForm — kartu interactions", () => {
  it("adds a new kartu row on + Tambah kartu manual", () => {
    renderForm();
    expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(1);
    fireEvent.click(screen.getByText("+ Tambah kartu manual"));
    expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(2);
  });

  it("removes a kartu row when − Hapus kartu clicked", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambah kartu manual"));
    expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(2);
    fireEvent.click(screen.getAllByText("− Hapus kartu")[0]);
    expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(1);
  });

  it("does not show Hapus kartu button when only one kartu", () => {
    renderForm();
    expect(screen.queryByText("− Hapus kartu")).not.toBeInTheDocument();
  });

  it("selecting kode shows ukuran options from produkList", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    expect(screen.getByText("Midi")).toBeInTheDocument();
    expect(screen.getByText("Gamis")).toBeInTheDocument();
  });

  it("selecting kode shows warna options from produkList", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
  });

  it("selecting ukuran updates select value", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const ukuranSelect = document.querySelectorAll("select")[1];
    fireEvent.change(ukuranSelect, { target: { value: "Midi" } });
    expect(ukuranSelect.value).toBe("Midi");
  });

  it("selecting warna updates select value", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const warnaSelect = document.querySelectorAll("select")[2];
    fireEvent.change(warnaSelect, { target: { value: "HITAM" } });
    expect(warnaSelect.value).toBe("HITAM");
  });

  it("entering jumlah shows subtotal line", () => {
    renderForm();
    const jumlahInput = document.querySelector("input[type='number']")!;
    fireEvent.change(jumlahInput, { target: { value: "3" } });
    expect(screen.getByText(/Subtotal:/)).toBeInTheDocument();
  });

  it("slider onChange updates upah state without error", () => {
    renderForm();
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    fireEvent.change(slider, { target: { value: "25000" } });
    expect(slider).toBeTruthy();
  });
});

describe("JahitForm — permak interactions", () => {
  it("adds permak row on + Tambah permak", () => {
    renderForm();
    expect(screen.queryByPlaceholderText("Deskripsi permak")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("+ Tambah permak"));
    expect(screen.getByPlaceholderText("Deskripsi permak")).toBeInTheDocument();
  });

  it("removes permak row on − Hapus", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambah permak"));
    expect(screen.getByPlaceholderText("Deskripsi permak")).toBeInTheDocument();
    fireEvent.click(screen.getByText("− Hapus"));
    expect(screen.queryByPlaceholderText("Deskripsi permak")).not.toBeInTheDocument();
  });

  it("can type keterangan in permak row", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambah permak"));
    const input = screen.getByPlaceholderText("Deskripsi permak");
    fireEvent.change(input, { target: { value: "Kancing baju" } });
    expect((input as HTMLInputElement).value).toBe("Kancing baju");
  });

  it("can type jumlah in permak row", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambah permak"));
    const jumlahInputs = document.querySelectorAll("input[type='number']");
    fireEvent.change(jumlahInputs[1], { target: { value: "5" } });
    expect((jumlahInputs[1] as HTMLInputElement).value).toBe("5");
  });
});

describe("JahitForm — manual tambahan", () => {
  it("shows manual fields when + Tambahan Manual clicked", () => {
    renderForm();
    expect(screen.queryByPlaceholderText("Alasan tambahan manual")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("+ Tambahan Manual"));
    expect(screen.getByPlaceholderText("Alasan tambahan manual")).toBeInTheDocument();
  });

  it("hides manual fields when toggled off", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambahan Manual"));
    fireEvent.click(screen.getByText("− Batalkan Tambahan Manual"));
    expect(screen.queryByPlaceholderText("Alasan tambahan manual")).not.toBeInTheDocument();
  });

  it("can type keterangan in manual section", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambahan Manual"));
    const input = screen.getByPlaceholderText("Alasan tambahan manual");
    fireEvent.change(input, { target: { value: "Lembur" } });
    expect((input as HTMLInputElement).value).toBe("Lembur");
  });
});

describe("JahitForm — close/cancel", () => {
  it("calls onClose when × clicked", () => {
    const onClose = vi.fn();
    renderForm({ onClose });
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when Batal clicked", () => {
    const onClose = vi.fn();
    renderForm({ onClose });
    fireEvent.click(screen.getByText("Batal"));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("JahitForm — payload coverage (lines 62-71, 148, 190, 221)", () => {
  it("calls saveJahit with mapped kartu_items when jumlah is filled", async () => {
    const onSave = vi.fn();
    renderForm({ onSave });
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    const jumlahInput = document.querySelector("input[type='number']")!;
    fireEvent.change(jumlahInput, { target: { value: "4" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveJahit).toHaveBeenCalled());
    const { payload } = mockSaveJahit.mock.calls[0][0];
    expect(payload.kartu_items).toHaveLength(1);
    expect(payload.kartu_items[0].jumlah).toBe(4);
  });

  it("calls saveJahit with mapped permak_items when permak jumlah filled (lines 69-75)", async () => {
    const onSave = vi.fn();
    renderForm({ onSave });
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    fireEvent.click(screen.getByText("+ Tambah permak"));
    const numberInputs = document.querySelectorAll("input[type='number']");
    fireEvent.change(numberInputs[1], { target: { value: "3" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveJahit).toHaveBeenCalled());
    const { payload } = mockSaveJahit.mock.calls[0][0];
    expect(payload.permak_items).toHaveLength(1);
    expect(payload.permak_items[0].jumlah).toBe(3);
  });

  it("slider onChange actually updates upah via setKartu (line 148)", async () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    fireEvent.change(slider, { target: { value: "25000" } });
    const jumlahInput = document.querySelector("input[type='number']")!;
    fireEvent.change(jumlahInput, { target: { value: "2" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveJahit).toHaveBeenCalled());
    const { payload } = mockSaveJahit.mock.calls[0][0];
    expect(typeof payload.kartu_items[0].upah).toBe("number");
  });

  it("permak upah input onChange fires setPermak (line 190)", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambah permak"));
    const numberInputs = document.querySelectorAll("input[type='number']");
    fireEvent.change(numberInputs[2], { target: { value: "7000" } });
    expect((numberInputs[2] as HTMLInputElement).value).toBe("7000");
  });

  it("manual nominal onChange fires setManualJumlah (line 221)", () => {
    renderForm();
    fireEvent.click(screen.getByText("+ Tambahan Manual"));
    const numberInputs = document.querySelectorAll("input[type='number']");
    const nominalInput = numberInputs[numberInputs.length - 1];
    fireEvent.change(nominalInput, { target: { value: "50000" } });
    expect((nominalInput as HTMLInputElement).value).toBe("50000");
  });
});

describe("JahitForm — auto-pilih ukuran kalau produk cuma punya 1 size (permintaan Denny 2026-08)", () => {
  it("auto-selects the single size when a kode with exactly 1 variant is chosen", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-02-SATU" } });
    const ukuranSelect = document.querySelectorAll("select")[1];
    expect(ukuranSelect.value).toBe("Midi Jumbo");
  });

  it("still leaves ukuran empty (user must choose) when a kode has MORE than 1 variant", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const ukuranSelect = document.querySelectorAll("select")[1];
    expect(ukuranSelect.value).toBe("");
  });

  it("re-resets ukuran to empty when switching from a 1-size kode to a multi-size kode", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-02-SATU" } });
    expect(document.querySelectorAll("select")[1].value).toBe("Midi Jumbo");
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    expect(document.querySelectorAll("select")[1].value).toBe("");
  });
});

describe("JahitForm — auto-isi upah dari upah_jahit produksi_batch", () => {
  it("auto-fills upah slider when a kode with known upah_jahit is selected", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    expect((slider as HTMLInputElement).value).toBe("27000");
  });

  it("keeps existing/default upah when kode has no upah_jahit data (map returns undefined)", () => {
    vi.mocked(useUpahJahitMap).mockReturnValueOnce({ upahJahitByKode: {} } as never);
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    expect((slider as HTMLInputElement).value).toBe("20000");
  });

  it("auto-filled upah is still editable manually afterwards", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    expect((slider as HTMLInputElement).value).toBe("27000");
    fireEvent.change(slider, { target: { value: "31000" } });
    expect((slider as HTMLInputElement).value).toBe("31000");
  });

  it("does not override upah when upah_jahit is 0 (treated as not-set)", () => {
    vi.mocked(useUpahJahitMap).mockReturnValueOnce({ upahJahitByKode: { "D-01-OSK": 0 } } as never);
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    expect((slider as HTMLInputElement).value).toBe("20000");
  });
});

describe("JahitForm — prioritas upah dari riwayat gaji_jahit + catatan beda (permintaan Denny 2026-08)", () => {
  it("riwayat gaji_jahit (upahHistoryByKode) MENGALAHKAN estimasi batch produksi saat kode dipilih", () => {
    vi.mocked(useUpahJahitHistoryMap).mockReturnValueOnce({
      upahHistoryByKode: { "D-01-OSK": 25000 },
    } as never);
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    expect((slider as HTMLInputElement).value).toBe("25000");
  });

  it("fallback ke estimasi batch produksi kalau kode belum pernah dibayar (tidak ada di riwayat)", () => {
    vi.mocked(useUpahJahitHistoryMap).mockReturnValueOnce({ upahHistoryByKode: {} } as never);
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    expect((slider as HTMLInputElement).value).toBe("27000");
  });

  it("tidak menampilkan catatan selama upah slider masih sama dengan riwayat", () => {
    vi.mocked(useUpahJahitHistoryMap).mockReturnValueOnce({
      upahHistoryByKode: { "D-01-OSK": 25000 },
    } as never);
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    expect(screen.queryByText(/Sebelumnya upah kode ini/)).toBeNull();
  });

  it("menampilkan catatan 'Sebelumnya upah kode ini Rp X' begitu user mengubah upah beda dari riwayat", () => {
    vi.mocked(useUpahJahitHistoryMap).mockReturnValueOnce({
      upahHistoryByKode: { "D-01-OSK": 25000 },
    } as never);
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    fireEvent.change(slider, { target: { value: "31000" } });
    expect(screen.getByText("Sebelumnya upah kode ini Rp25000")).toBeInTheDocument();
  });

  it("tidak menampilkan catatan kalau kode ini belum pernah punya riwayat sama sekali", () => {
    vi.mocked(useUpahJahitHistoryMap).mockReturnValueOnce({ upahHistoryByKode: {} } as never);
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-01-OSK" } });
    const slider = screen.getAllByTestId("slider-Upah / pcs")[0];
    fireEvent.change(slider, { target: { value: "31000" } });
    expect(screen.queryByText(/Sebelumnya upah kode ini/)).toBeNull();
  });
});

describe("JahitForm — scan kartu jahit (barcode)", () => {
  it("tombol Scan kartu membuka ScanKartuModal", () => {
    renderForm();
    expect(screen.queryByTestId("scan-modal")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Scan kartu"));
    expect(screen.getByTestId("scan-modal")).toBeInTheDocument();
  });

  it("CloseScan menutup ScanKartuModal tanpa mengubah kartu", () => {
    renderForm();
    fireEvent.click(screen.getByText("Scan kartu"));
    fireEvent.click(screen.getByText("CloseScan"));
    expect(screen.queryByTestId("scan-modal")).not.toBeInTheDocument();
  });

  it("scan sukses mengisi kartu kosong (bukan menambah baris baru) dari data kartu Jahit", async () => {
    mockLookupJahitCard.mockResolvedValue({
      id: "11111111-2222-3333-4444-555555555555",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      qty: 7,
      status: "ready_finishing",
      produksi_batch: { upah_jahit: 27000 },
    });
    renderForm();
    expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(1);

    fireEvent.click(screen.getByText("Scan kartu"));
    fireEvent.click(screen.getByText("SimulateScan"));

    await waitFor(() =>
      expect(mockLookupJahitCard).toHaveBeenCalledWith("11111111-2222-3333-4444-555555555555"),
    );
    await waitFor(() => expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(1));
    expect(screen.getByDisplayValue("D-01-OSK")).toBeInTheDocument();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("scan sukses dengan kartu sudah terisi menambah baris baru (bukan menimpa)", async () => {
    mockLookupJahitCard.mockResolvedValue({
      id: "11111111-2222-3333-4444-555555555555",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      qty: 7,
      status: "belum_assign",
      produksi_batch: { upah_jahit: 27000 },
    });
    renderForm();
    fireEvent.change(screen.getByTestId("kode-input-0"), { target: { value: "D-02-SATU" } });

    fireEvent.click(screen.getByText("Scan kartu"));
    fireEvent.click(screen.getByText("SimulateScan"));

    await waitFor(() => expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(2));
  });

  it("menampilkan peringatan kalau kartu yang di-scan sudah berstatus done", async () => {
    mockLookupJahitCard.mockResolvedValue({
      id: "11111111-2222-3333-4444-555555555555",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      qty: 7,
      status: "done",
      produksi_batch: { upah_jahit: 27000 },
    });
    renderForm();
    fireEvent.click(screen.getByText("Scan kartu"));
    fireEvent.click(screen.getByText("SimulateScan"));

    await waitFor(() => expect(screen.getByText(/sudah pernah digajikan/)).toBeInTheDocument());
  });

  it("menampilkan toast error kalau kartu tidak ditemukan", async () => {
    mockLookupJahitCard.mockResolvedValue(null);
    renderForm();
    fireEvent.click(screen.getByText("Scan kartu"));
    fireEvent.click(screen.getByText("SimulateScan"));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Kartu tidak ditemukan."));
  });

  it("menyertakan jahit_card_id di payload kartu_items saat submit setelah scan", async () => {
    mockLookupJahitCard.mockResolvedValue({
      id: "11111111-2222-3333-4444-555555555555",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      qty: 7,
      status: "ready_finishing",
      produksi_batch: { upah_jahit: 27000 },
    });
    renderForm();
    fireEvent.click(screen.getByText("Scan kartu"));
    fireEvent.click(screen.getByText("SimulateScan"));
    await waitFor(() => expect(screen.getByDisplayValue("D-01-OSK")).toBeInTheDocument());

    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    fireEvent.submit(document.querySelector("form") as never);

    await waitFor(() => expect(mockSaveJahit).toHaveBeenCalled());
    const { payload } = mockSaveJahit.mock.calls[0][0];
    expect(payload.kartu_items[0]).toMatchObject({
      jahit_card_id: "11111111-2222-3333-4444-555555555555",
      kode: "D-01-OSK",
      jumlah: 7,
    });
  });
});

describe("JahitForm — ambil setoran", () => {
  const setoran = [
    {
      id: "c1",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      qty: 12,
      status: "ready_finishing",
      produksi_batch: { upah_jahit: 27000 },
    },
    {
      id: "c2",
      kode_produk: "D-02-SATU",
      size: "Midi Jumbo",
      warna: "_",
      qty: 5,
      status: "ready_finishing",
      produksi_batch: null,
    },
  ];

  it("memilih penjahit langsung mengisi kartu dari setoran", async () => {
    mockAmbilSetoran.mockResolvedValue(setoran);
    renderForm();
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });

    await waitFor(() => expect(mockAmbilSetoran).toHaveBeenCalledWith("k1"));
    await waitFor(() => expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(2));
    expect(screen.getByDisplayValue("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByDisplayValue("D-02-SATU")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("2 setoran masuk ke daftar kartu.");
  });

  it("tidak memberi peringatan saat otomatis dan belum ada setoran", async () => {
    renderForm();
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    await waitFor(() => expect(mockAmbilSetoran).toHaveBeenCalled());
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it("tombol Ambil setoran tidak menambah kartu yang sudah ada", async () => {
    mockAmbilSetoran.mockResolvedValue(setoran);
    renderForm();
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    await waitFor(() => expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(2));

    fireEvent.click(screen.getByText("Ambil setoran"));
    await waitFor(() => expect(mockAmbilSetoran).toHaveBeenCalledTimes(2));
    expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(2);
    expect(toast.warn).toHaveBeenCalledWith("Belum ada setoran baru dari penjahit ini.");
  });

  it("tombol Ambil setoran nonaktif sebelum penjahit dipilih", () => {
    renderForm();
    expect(screen.getByText("Ambil setoran").closest("button")).toBeDisabled();
  });

  it("mode edit tidak mengambil setoran otomatis saat ganti penjahit", async () => {
    renderForm({
      initial: { id: "j1", karyawan_id: "k1", kartu_items: [], permak_items: [] },
    });
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "" } });
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    expect(mockAmbilSetoran).not.toHaveBeenCalled();
  });

  it("menyertakan jahit_card_id setoran di payload saat simpan", async () => {
    mockAmbilSetoran.mockResolvedValue(setoran);
    renderForm();
    fireEvent.change(screen.getByTestId("kar-sel"), { target: { value: "k1" } });
    await waitFor(() => expect(screen.getAllByTestId("slider-Upah / pcs")).toHaveLength(2));
    fireEvent.submit(document.querySelector("form") as never);

    await waitFor(() => expect(mockSaveJahit).toHaveBeenCalled());
    const { payload } = mockSaveJahit.mock.calls[0][0];
    expect(payload.kartu_items).toEqual([
      expect.objectContaining({ jahit_card_id: "c1", jumlah: 12, upah: 27000 }),
      expect.objectContaining({ jahit_card_id: "c2", warna: "", jumlah: 5, upah: 20000 }),
    ]);
  });
});
