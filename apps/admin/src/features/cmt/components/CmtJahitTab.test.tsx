import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const mockUseCmtJahitKirim = vi.fn();
const mockUseCmtKasbon = vi.fn();
const mockUseGajiCmtFinalizedIds = vi.fn();
const mockBatalKirim = vi.fn();
let mockVendors = [];
vi.mock("../hooks", () => ({
  useCmtJahitKirim: (...a: any[]) => (mockUseCmtJahitKirim as any)(...a),
  useCmtKasbon: (...a: any[]) => (mockUseCmtKasbon as any)(...a),
  useCmtVendors: () => ({ vendors: mockVendors, loading: false }),
  useGajiCmtFinalizedIds: (...a: any[]) => (mockUseGajiCmtFinalizedIds as any)(...a),
  useBatalKirimCmtJahit: () => mockBatalKirim,
}));

vi.mock("./CmtJahitCard", () => ({
  default: ({
    group,
    onSetor,
    onBatal,
    onSuratJalan,
    onInvoice,
    onEdit,
    lokasiVendor,
    onTandaiDibayar,
    kasbonOutstanding,
    dibayar,
  }) => (
    <div data-testid={`cmt-jahit-card-${group.kirimNo}`}>
      <span>{group.namaVendor}</span>
      <span>{group.kirimNo}</span>
      <span data-testid={`kasbon-${group.kirimNo}`}>{kasbonOutstanding}</span>
      <span data-testid={`dibayar-${group.kirimNo}`}>{String(dibayar)}</span>
      <button onClick={() => onSetor(group)}>Setor</button>
      <button onClick={() => onBatal(group)}>Batalkan</button>
      <button onClick={() => onSuratJalan(group)}>Surat Jalan</button>
      <button onClick={() => onInvoice(group)}>Invoice</button>
      <button onClick={() => onEdit(group)}>Edit {group.kirimNo}</button>
      <span data-testid={`lokasi-${group.kirimNo}`}>{lokasiVendor ?? ""}</span>
      <button
        onClick={() =>
          onTandaiDibayar({ group, totalModal: 1000, kasbonDipakai: 0, totalBersih: 1000 })
        }
      >
        Tandai Dibayar {group.kirimNo}
      </button>
    </div>
  ),
}));
vi.mock("./KasbonVendorSection", () => ({
  default: () => <div data-testid="kasbon-vendor-section" />,
}));
vi.mock("./KirimForm", () => ({
  default: ({ onClose }) => (
    <div data-testid="kirim-form">
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));
vi.mock("./SetorModal", () => ({
  default: ({ group, onClose }) => (
    <div data-testid="setor-modal">
      <span>{group.namaVendor}</span>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));
vi.mock("./SuratJalanCmtModal", () => ({
  default: ({ group, onClose }) => (
    <div data-testid="surat-jalan-modal">
      <span>{group.kirimNo}</span>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));
vi.mock("./EditKirimModal", () => ({
  default: ({ group, onClose }) => (
    <div data-testid="edit-kirim-modal">
      <span>{group.kirimNo}</span>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));
vi.mock("./InvoiceCmtModal", () => ({
  default: ({ group, kasbonRows, dibayar, onClose }) => (
    <div data-testid="invoice-modal">
      <span>{group.kirimNo}</span>
      <span data-testid="invoice-kasbon-rows">{kasbonRows.length}</span>
      <span data-testid="invoice-dibayar">{String(dibayar)}</span>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));
vi.mock("./TandaiDibayarModal", () => ({
  default: ({ group, totalModal, onClose }) => (
    <div data-testid="tandai-dibayar-modal">
      <span>{group.kirimNo}</span>
      <span>{totalModal}</span>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));

import CmtJahitTab from "./CmtJahitTab";

const ROW = (o = {}) => ({
  id: "r1",
  kirim_no: "CMT-1",
  nama_vendor: "Vendor A",
  kode_produk: "D-01-OSK",
  size: "Midi",
  warna: "HITAM",
  qty: 10,
  qty_setor: null,
  harga_upah: 7000,
  status: "dikirim",
  tanggal_kirim: "2026-11-18",
  estimasi_selesai: null,
  ...o,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockUseCmtJahitKirim.mockReturnValue({ rows: [ROW({})], loading: false });
  mockUseCmtKasbon.mockReturnValue({ rows: [] });
  mockUseGajiCmtFinalizedIds.mockReturnValue(new Set());
  mockBatalKirim.mockResolvedValue(undefined);
  mockVendors = [];
});

describe("CmtJahitTab", () => {
  it("menampilkan satu CmtJahitCard per grup kirim", () => {
    render(<CmtJahitTab />);
    expect(screen.getByTestId("cmt-jahit-card-CMT-1")).toBeInTheDocument();
    expect(screen.getByText("Vendor A")).toBeInTheDocument();
  });

  it("loading -> teks Memuat", () => {
    mockUseCmtJahitKirim.mockReturnValue({ rows: [], loading: true });
    render(<CmtJahitTab />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("kosong -> teks belum ada pengiriman", () => {
    mockUseCmtJahitKirim.mockReturnValue({ rows: [], loading: false });
    render(<CmtJahitTab />);
    expect(screen.getByText(/Belum ada pengiriman/)).toBeInTheDocument();
  });

  it("klik + Kirim Potongan ke CMT membuka KirimForm", () => {
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("+ Kirim Potongan ke CMT"));
    expect(screen.getByTestId("kirim-form")).toBeInTheDocument();
  });

  it("onSetor dari card membuka SetorModal dengan grup yang benar", () => {
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Setor"));
    expect(screen.getByTestId("setor-modal")).toBeInTheDocument();
  });

  it("onSuratJalan dari card membuka SuratJalanCmtModal", () => {
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Surat Jalan"));
    expect(screen.getByTestId("surat-jalan-modal")).toBeInTheDocument();
    expect(screen.getAllByText("CMT-1").length).toBeGreaterThan(0);
  });

  it("onBatal dari card (konfirmasi Ya) memanggil batalKirim dgn id baris yg belum selesai", async () => {
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Batalkan"));
    fireEvent.click(screen.getByRole("button", { name: "Ya, Batalkan" }));
    await vi.waitFor(() =>
      expect(mockBatalKirim).toHaveBeenCalledWith({ kirimNo: "CMT-1", ids: ["r1"] }),
    );
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("onBatal dari card (konfirmasi dibatalkan) tidak memanggil batalKirim", () => {
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Batalkan"));
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(mockBatalKirim).not.toHaveBeenCalled();
  });

  it("batalKirim gagal -> toast.error", async () => {
    mockBatalKirim.mockRejectedValueOnce(new Error("gagal jaringan"));
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Batalkan"));
    fireEvent.click(screen.getByRole("button", { name: "Ya, Batalkan" }));
    await vi.waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal membatalkan pengiriman"),
      ),
    );
  });

  it("selalu menampilkan KasbonVendorSection", () => {
    render(<CmtJahitTab />);
    expect(screen.getByTestId("kasbon-vendor-section")).toBeInTheDocument();
  });

  it("grup status dikirim/setor masuk aktif (bukan di balik Riwayat)", () => {
    mockUseCmtJahitKirim.mockReturnValue({ rows: [ROW({ status: "dikirim" })], loading: false });
    render(<CmtJahitTab />);
    expect(screen.getByTestId("cmt-jahit-card-CMT-1")).toBeInTheDocument();
    expect(screen.queryByText(/Riwayat \(Selesai & Dibatalkan\)/)).toBeNull();
  });

  it("grup status selesai/batal masuk Riwayat, tersembunyi sampai dibuka", () => {
    mockUseCmtJahitKirim.mockReturnValue({ rows: [ROW({ status: "selesai" })], loading: false });
    render(<CmtJahitTab />);
    expect(screen.getByText("Tidak ada pengiriman aktif.")).toBeInTheDocument();
    expect(screen.getByText(/Riwayat \(Selesai & Dibatalkan\) · 1/)).toBeInTheDocument();
    expect(screen.queryByTestId("cmt-jahit-card-CMT-1")).toBeNull();

    fireEvent.click(screen.getByText(/Riwayat \(Selesai & Dibatalkan\)/));
    expect(screen.getByTestId("cmt-jahit-card-CMT-1")).toBeInTheDocument();
  });

  it("meneruskan kasbonOutstanding per vendor & dibayar ke CmtJahitCard", () => {
    mockUseCmtKasbon.mockReturnValue({
      rows: [{ nama_vendor: "Vendor A", sisa: 15000, status: "belum" }],
    });
    mockUseGajiCmtFinalizedIds.mockReturnValue(new Set());
    render(<CmtJahitTab />);
    expect(screen.getByTestId("kasbon-CMT-1")).toHaveTextContent("15000");
    expect(screen.getByTestId("dibayar-CMT-1")).toHaveTextContent("false");
  });

  it("klik Tandai Dibayar dari card membuka TandaiDibayarModal, Close menutupnya", () => {
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Tandai Dibayar CMT-1"));
    expect(screen.getByTestId("tandai-dibayar-modal")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("tandai-dibayar-modal")).toBeNull();
  });

  it("klik Invoice dari card membuka InvoiceCmtModal dgn kasbon & status dibayar, Close menutupnya", () => {
    mockUseCmtKasbon.mockReturnValue({
      rows: [{ nama_vendor: "Vendor A", sisa: 15000, status: "belum" }],
    });
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Invoice"));
    expect(screen.getByTestId("invoice-modal")).toBeInTheDocument();
    expect(screen.getByTestId("invoice-kasbon-rows")).toHaveTextContent("1");
    expect(screen.getByTestId("invoice-dibayar")).toHaveTextContent("false");

    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("invoice-modal")).toBeNull();
  });

  it("lokasi vendor tersimpan diteruskan ke CmtJahitCard (cocok tanpa beda huruf besar/kecil)", () => {
    mockVendors = [{ nama: "VENDOR A", lokasi: "Cideng" } as never];
    render(<CmtJahitTab />);
    expect(screen.getByTestId("lokasi-CMT-1")).toHaveTextContent("Cideng");
  });

  it("klik Edit dari card membuka EditKirimModal, Close menutupnya", () => {
    render(<CmtJahitTab />);
    fireEvent.click(screen.getByText("Edit CMT-1"));
    expect(screen.getByTestId("edit-kirim-modal")).toHaveTextContent("CMT-1");
    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("edit-kirim-modal")).toBeNull();
  });
});
