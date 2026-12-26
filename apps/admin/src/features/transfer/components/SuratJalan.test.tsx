import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const download = vi.fn();
const share = vi.fn();
const toastError = vi.fn();
vi.mock("@deera/shared/lib/storeInfo", () => ({
  STORE_INFO: { nama: "Deera Indonesia", wa: "0812-TEST-WA" },
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATION_LABELS: { gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" },
}));
vi.mock("@deera/shared/hooks/useBackButtonClose", () => ({ useBackButtonClose: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: (...a: any[]) => (toastError as any)(...a) },
}));
vi.mock("@deera/shared/lib/suratJalanPdf", () => ({
  SURAT_JALAN_LOGOS: { mark: { src: "/m.png" }, word: { src: "/w.png" } },
  downloadSuratJalanPdf: (...a: any[]) => (download as any)(...a),
  shareSuratJalanPdf: (...a: any[]) => (share as any)(...a),
}));

let productsState = [];
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: productsState, loading: false }),
}));

import SuratJalan from "./SuratJalan";

const baseTransfer = {
  transfer_no: "SJ-20240115-XYZ",
  from_location: "gudang",
  to_location: "cideng",
  status: "pending",
  created_at: "2024-01-15T10:00:00.000Z",
  created_by: "admin@deera.id",
  created_by_name: "Admin Toko",
  items: [
    { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 3 },
    { kode: "D-01-OSK", size: "Gamis", warna: "_", qty: 2 },
    { kode: "D-02-SFN", size: "Midi Jumbo", warna: "", qty: 1 },
  ],
  notes: null,
  approved_by: null,
  approved_at: null,
};

function setup(overrides = {}) {
  const onClose = vi.fn();
  const utils = render(
    <SuratJalan transfer={{ ...baseTransfer, ...overrides } as never} onClose={onClose} />,
  );
  return { onClose, ...utils };
}

describe("SuratJalan transfer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    productsState = [];
    download.mockResolvedValue("downloaded");
    share.mockResolvedValue("shared");
  });

  it("returns null when transfer is null", () => {
    const { container } = render(<SuratJalan transfer={null} onClose={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it("menampilkan logo, nomor, lokasi, pembuat dan WA", () => {
    setup();
    expect(screen.getAllByText(/SJ-20240115-XYZ/).length).toBeGreaterThan(0);
    expect(screen.getByAltText("DEERA")).toHaveAttribute("src", "/w.png");
    expect(screen.getByText("Gudang")).toBeInTheDocument();
    expect(screen.getByText("Cideng")).toBeInTheDocument();
    expect(screen.getByText("Admin Toko")).toBeInTheDocument();
    expect(screen.getByText(/0812-TEST-WA/)).toBeInTheDocument();
  });

  it.each([
    ["pending", "MENUNGGU APPROVAL"],
    ["approved", "DISETUJUI"],
    ["rejected", "DITOLAK"],
  ])("status %s tampil sebagai %s", (status, label) => {
    setup({ status });
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("status tidak dikenal tetap tampil", () => {
    setup({ status: "lain" });
    expect(screen.getByText("lain")).toBeInTheDocument();
  });

  it("isi tabel: grup kode, ukuran, warna, subtotal dan total", () => {
    setup();
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
    expect(screen.getByText("Midi")).toBeInTheDocument();
    expect(screen.getByText("Midi Jumbo")).toBeInTheDocument();
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBe(2);
    expect(screen.getByText("5 pcs")).toBeInTheDocument();
    expect(screen.getByText("1 pcs")).toBeInTheDocument();
    expect(screen.getByText("6 pcs")).toBeInTheDocument();
  });

  it("urutan grup mengikuti urutan produk resmi", () => {
    productsState = [{ kode: "D-02-SFN" } as never, { kode: "D-01-OSK" } as never];
    setup();
    const headers = screen.getAllByText(/^D-(01-OSK|02-SFN)$/);
    expect(headers.map((el) => el.textContent)).toEqual(["D-02-SFN", "D-01-OSK"]);
  });

  it("keterangan hanya tampil kalau ada", () => {
    const { unmount } = setup({ notes: "Kiriman pagi hari ini" });
    expect(screen.getByText("Kiriman pagi hari ini")).toBeInTheDocument();
    unmount();
    setup();
    expect(screen.queryByText("Keterangan")).not.toBeInTheDocument();
  });

  it("info disetujui hanya untuk transfer approved", () => {
    const { unmount } = setup({
      status: "approved",
      approved_by: "kasir@deera.id",
      approved_at: "2024-01-16T08:30:00.000Z",
    });
    expect(screen.getByText(/Disetujui oleh/)).toBeInTheDocument();
    expect(screen.getByText("kasir")).toBeInTheDocument();
    unmount();
    setup();
    expect(screen.queryByText(/Disetujui oleh/)).not.toBeInTheDocument();
  });

  it("tombol tutup, Tutup dan latar memanggil onClose", async () => {
    const user = userEvent.setup();
    const { onClose, container } = setup();
    await user.click(screen.getByText("✕"));
    await user.click(screen.getByText("Tutup"));
    await user.click(container.querySelector(".absolute.inset-0") as never);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("Unduh PDF memakai nama file transfer", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    expect(download.mock.calls[0][1]).toBe("surat-jalan-SJ-20240115-XYZ.pdf");
    expect(download.mock.calls[0][0].no).toBe("SJ-20240115-XYZ");
  });

  it("Bagikan PDF mengirim teks ringkas", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByText("Bagikan PDF"));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(share.mock.calls[0][2]).toBe(
      "Surat Jalan DEERA\nSJ-20240115-XYZ\nDari: Gudang → Cideng\nTotal: 6 pcs",
    );
  });

  it("tombol menampilkan Memproses saat PDF dibuat", async () => {
    download.mockImplementation(() => new Promise(() => {}));
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(screen.getAllByText("Memproses...").length).toBe(2));
  });

  it("gagal membuat PDF menampilkan pesan", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    download.mockRejectedValue(new Error("x"));
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByText("Unduh PDF"));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });
});
