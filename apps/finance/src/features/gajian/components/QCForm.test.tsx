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
  useFinanceConfig: vi.fn(() => ({ config: { tarif_qc: 1500 } })),
}));
const mockSaveQC = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useProdukList: vi.fn(() => ({ produkList: [{ kode: "D-07-OSK", nama: "Gamis" }] })),
  useSaveQC: vi.fn(() => mockSaveQC),
  useFinishing: vi.fn(() => ({ record: null, loading: false })),
  useCmt: vi.fn(() => ({ rows: [], loading: false })),
  useQC: vi.fn(() => ({ rows: [], loading: false, failed: false })),
}));

import { useCmt, useFinishing, useQC } from "../hooks";
import QCForm from "./QCForm";

beforeEach(() => {
  vi.clearAllMocks();
  mockSaveQC.mockResolvedValue(undefined);
  vi.mocked(useFinishing).mockReturnValue({ record: null, loading: false });
  vi.mocked(useCmt).mockReturnValue({ rows: [], loading: false });
  vi.mocked(useQC).mockReturnValue({ rows: [], loading: false, failed: false });
});

describe("QCForm", () => {
  it("renders Tambah QC title", () => {
    render(<QCForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Tambah QC")).toBeInTheDocument();
  });

  it("shows error when no karyawan selected", async () => {
    render(<QCForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Pilih karyawan."));
  });

  it("calls saveQC on valid submit", async () => {
    const onSave = vi.fn();
    render(
      <QCForm
        gajianId="g1"
        karyawanList={[{ id: "k1", nama: "RINI", tim: "qc" } as never]}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "RINI" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveQC).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
  });

  it("shows success toast", async () => {
    render(
      <QCForm
        gajianId="g1"
        karyawanList={[{ id: "k1", nama: "RINI", tim: "qc" } as never]}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "RINI" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Entri QC disimpan."));
  });
});

describe("QCForm: siapa yang QC", () => {
  const two = [
    { id: "k1", nama: "RINI", tim: "qc" },
    { id: "k2", nama: "DEWI", tim: "qc" },
  ];
  it("starts with the only QC person chosen", async () => {
    render(
      <QCForm
        gajianId="g1"
        karyawanList={[two[0]] as never}
        onSave={vi.fn()}
        onSaveNext={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByText("Simpan & Lanjut")).not.toBeInTheDocument();
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveQC).toHaveBeenCalled());
    expect(mockSaveQC.mock.calls[0][0].payload.karyawan_id).toBe("k1");
  });

  it("asks who when there are two", async () => {
    render(<QCForm gajianId="g1" karyawanList={two as never} onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Pilih karyawan."));
    fireEvent.click(screen.getByRole("button", { name: "DEWI" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveQC).toHaveBeenCalled());
    expect(mockSaveQC.mock.calls[0][0].payload.karyawan_id).toBe("k2");
  });
});

describe("QCForm — pilih produk by kode", () => {
  it("selects produk by kode and sends only the kode in the payload", async () => {
    render(
      <QCForm
        gajianId="g1"
        karyawanList={[{ id: "k1", nama: "RINI", tim: "qc" } as never]}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Kode dan catatan"));
    fireEvent.change(screen.getByLabelText("Kode"), { target: { value: "D-07-OSK" } });
    fireEvent.click(screen.getByRole("button", { name: "RINI" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveQC).toHaveBeenCalled());
    const { payload } = mockSaveQC.mock.calls[0][0];
    expect(payload.kode_produk).toBe("D-07-OSK");
    expect(payload).not.toHaveProperty("nama_produk");
  });

  it("offers only the kode, without a product name", () => {
    render(<QCForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Kode dan catatan"));
    expect(document.querySelector("datalist option[value='D-07-OSK']")).not.toBeNull();
    expect(screen.queryByText(/Gamis/)).not.toBeInTheDocument();
  });

  it("does not save a half-typed kode", async () => {
    render(
      <QCForm
        gajianId="g1"
        karyawanList={[{ id: "k1", nama: "RINI", tim: "qc" } as never]}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Kode dan catatan"));
    fireEvent.change(screen.getByLabelText("Kode"), { target: { value: "D-07" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining("D-07 tidak ada")),
    );
    expect(mockSaveQC).not.toHaveBeenCalled();
  });
});

describe("QCForm — auto-isi Jumlah QC dari total Finishing (permintaan Denny 2026-09)", () => {
  function mockFinishingItems(items) {
    vi.mocked(useFinishing).mockReturnValue({
      record: { id: "f1", items } as never,
      loading: false,
    });
  }

  it("TAMBAH baru: jumlah QC otomatis terisi total SEMUA kode Finishing digabung (20+5+10=35)", () => {
    mockFinishingItems([
      { kode_produk: "D-01", jumlah: 20 },
      { kode_produk: "D-02", jumlah: 5 },
      { kode_produk: "D-03", jumlah: 10 },
    ]);
    render(<QCForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    const qtyInput = screen.getByLabelText("Jumlah QC (pcs)");
    expect((qtyInput as HTMLInputElement).value).toBe("35");
    expect(screen.getByText(/Dari Finishing/)).toBeInTheDocument();
    expect(screen.getByText(/35 pcs/)).toBeInTheDocument();
  });

  it("admin tetap bisa EDIT angka otomatis itu sebelum simpan", async () => {
    mockFinishingItems([{ kode_produk: "D-01", jumlah: 20 }]);
    render(
      <QCForm
        gajianId="g1"
        karyawanList={[{ id: "k1", nama: "RINI", tim: "qc" } as never]}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const qtyInput = screen.getByLabelText("Jumlah QC (pcs)");
    expect((qtyInput as HTMLInputElement).value).toBe("20");
    fireEvent.change(qtyInput, { target: { value: "18" } });
    expect((qtyInput as HTMLInputElement).value).toBe("18");
    fireEvent.click(screen.getByRole("button", { name: "RINI" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveQC).toHaveBeenCalled());
    const { payload } = mockSaveQC.mock.calls[0][0];
    expect(payload.jumlah_pcs).toBe(18);
  });

  it("belum ada data Finishing sama sekali: TIDAK auto-isi, tetap kosong dgn placeholder 0", () => {
    render(<QCForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    const qtyInput = screen.getByLabelText("Jumlah QC (pcs)");
    expect((qtyInput as HTMLInputElement).value).toBe("");
    expect((qtyInput as HTMLInputElement).placeholder).toBe("0");
    expect(screen.queryByText(/Dari Finishing/)).not.toBeInTheDocument();
  });

  it("mode EDIT (entri sudah ada): TIDAK auto-isi dari Finishing, placeholder tetap angka lama", () => {
    mockFinishingItems([{ kode_produk: "D-01", jumlah: 20 }]);
    render(
      <QCForm
        gajianId="g1"
        initial={{ id: "qc1", jumlah_pcs: 7, karyawan_id: "k1" } as never}
        karyawanList={[{ id: "k1", nama: "RINI", tim: "qc" } as never]}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const qtyInput = screen.getByLabelText("Jumlah QC (pcs)");
    expect((qtyInput as HTMLInputElement).value).toBe("");
    expect((qtyInput as HTMLInputElement).placeholder).toBe("7");
    expect(screen.queryByText(/Dari Finishing/)).not.toBeInTheDocument();
  });

  it("saat kirim TANPA diedit, payload memakai angka otomatis dari Finishing", async () => {
    mockFinishingItems([
      { kode_produk: "D-01", jumlah: 20 },
      { kode_produk: "D-02", jumlah: 5 },
      { kode_produk: "D-03", jumlah: 10 },
    ]);
    render(
      <QCForm
        gajianId="g1"
        karyawanList={[{ id: "k1", nama: "RINI", tim: "qc" } as never]}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "RINI" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveQC).toHaveBeenCalled());
    const { payload } = mockSaveQC.mock.calls[0][0];
    expect(payload.jumlah_pcs).toBe(35);
  });

  it("shows CMT setoran of the period as info without adding it to the QC amount", () => {
    vi.mocked(useFinishing).mockReturnValue({
      record: { items: [{ jumlah: 555 }] } as never,
      loading: false,
    });
    vi.mocked(useCmt).mockReturnValue({
      rows: [{ jumlah_terima: 100 } as never, { jumlah_terima: 17 } as never],
      loading: false,
    });
    render(<QCForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText(/Setoran CMT:/)).toHaveTextContent("117 pcs");
    expect(screen.getByLabelText("Jumlah QC (pcs)")).toHaveValue("555");
  });

  it("hides the CMT info when the period has no CMT setoran", () => {
    render(<QCForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByText(/Setoran CMT:/)).not.toBeInTheDocument();
  });
});

describe("QCForm: someone who already has an entry this week", () => {
  const rini = { id: "k1", nama: "RINI", tim: "qc" };
  const dewi = { id: "k2", nama: "DEWI", tim: "qc" };
  const count = () => screen.getByLabelText("Jumlah QC (pcs)");
  const submit = () => fireEvent.submit(document.querySelector("form") as never);
  function open(karyawanList: unknown[], props = {}) {
    render(
      <QCForm
        gajianId="g1"
        karyawanList={karyawanList as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
        {...props}
      />,
    );
  }
  beforeEach(() => {
    vi.mocked(useFinishing).mockReturnValue({
      record: { id: "f1", items: [{ kode_produk: "D-01", jumlah: 35 }] } as never,
      loading: false,
    });
    vi.mocked(useQC).mockReturnValue({
      rows: [{ id: "q1", karyawan_id: "k1", jumlah_pcs: 35 }] as never,
      loading: false,
      failed: false,
    });
  });

  it("warns and leaves the count empty, so a second entry is never one tap", async () => {
    open([rini]);
    expect(screen.getByText(/sudah punya entri minggu ini/)).toBeInTheDocument();
    expect(count()).toHaveValue("");
    submit();
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Isi dulu jumlah QC buat entri kedua ini."),
    );
    expect(mockSaveQC).not.toHaveBeenCalled();
    fireEvent.change(count(), { target: { value: "5" } });
    submit();
    await waitFor(() => expect(mockSaveQC).toHaveBeenCalledTimes(1));
    expect(mockSaveQC.mock.calls[0][0].payload).toMatchObject({
      karyawan_id: "k1",
      jumlah_pcs: 5,
      total_upah: 7500,
    });
  });

  it("still fills in the count for a colleague without an entry", () => {
    open([rini, dewi]);
    fireEvent.click(screen.getByRole("button", { name: "DEWI" }));
    expect(count()).toHaveValue("35");
    expect(screen.queryByText(/sudah punya entri/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "RINI" }));
    expect(count()).toHaveValue("");
  });

  it("does not warn when the entry itself is being changed", () => {
    open([rini], { initial: { id: "q1", karyawan_id: "k1", jumlah_pcs: 35, total_upah: 52500 } });
    expect(screen.queryByText(/sudah punya entri/)).not.toBeInTheDocument();
  });

  it("fills in nothing while this week's entries are unknown", () => {
    vi.mocked(useQC).mockReturnValue({ rows: [], loading: true, failed: false });
    open([rini]);
    expect(count()).toHaveValue("");
  });
});
