import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children, headerAction }: any) => (
    <div>
      {headerAction}
      {children}
    </div>
  ),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: [{ kode: "D-07", image: "https://foto.test/d07.jpg" }] }),
}));
vi.mock("@deera/shared/components/ScanKartuModal", () => ({
  default: ({ onDetect }: any) => (
    <div>
      <button
        type="button"
        onClick={() => onDetect("https://deera.id/j/11111111-2222-3333-4444-555555555555")}
      >
        ScanBerhasil
      </button>
      <button type="button" onClick={() => onDetect("bukan-qr")}>
        ScanSalah
      </button>
    </div>
  ),
}));
vi.mock("./JahitDoneSection", () => ({ default: () => <div>Arsip</div> }));
vi.mock("./PrintKartuModal", () => ({ default: () => <div>CetakSatu</div> }));
vi.mock("./PrintKartuBatchModal", () => ({
  default: ({ cards }: any) => <div>CetakBanyak:{cards.length}</div>,
}));

const h = {
  lookup: vi.fn(),
  receive: vi.fn(),
  assign: vi.fn(),
  unassign: vi.fn(),
  done: vi.fn(),
};
const mockCards = vi.fn();

vi.mock("../hooks", () => ({
  useJahitCards: () => mockCards(),
  useKaryawanJahit: () => ({
    karyawanList: [
      { id: "k1", nama: "Sri" },
      { id: "k2", nama: "Yanti" },
    ],
  }),
  useLookupJahitCard: () => ({ lookup: h.lookup }),
  useReceiveCard: () => ({ receive: h.receive, receiving: false }),
  useAssignCards: () => ({ assign: h.assign, assigning: false }),
  useUnassignCard: () => h.unassign,
  useMarkCardDone: () => h.done,
}));

import { useSearchStore } from "@deera/shared/features/search/store";
import { toast } from "@deera/shared/features/toast/hooks";
import ProduksiJahitPage from "./ProduksiJahitPage";

const C = (o: object) => ({
  kode_produk: "D-07",
  size: "Gamis",
  warna: "HITAM",
  qty: 20,
  status: "belum_assign",
  karyawan_id: null,
  karyawan_nama: null,
  created_at: "2026-12-19T00:00:00Z",
  ...o,
});
const data = [
  C({ id: "u1" }),
  C({ id: "s1", karyawan_id: "k1", karyawan_nama: "Sri", warna: "MERAH" }),
  C({
    id: "r1",
    karyawan_id: "k2",
    karyawan_nama: "Yanti",
    status: "ready_finishing",
    warna: "BIRU",
  }),
];

beforeEach(() => {
  vi.clearAllMocks();
  mockCards.mockReturnValue({ cards: data, loading: false });
  h.assign.mockResolvedValue(undefined);
  h.receive.mockResolvedValue(undefined);
  h.unassign.mockResolvedValue(undefined);
  h.done.mockResolvedValue(undefined);
});

describe("ProduksiJahitPage", () => {
  it("opens on every card per tailor, each with its status, and the finished ones below", async () => {
    render(<ProduksiJahitPage />);
    expect(screen.getAllByRole("tab")[0]).toHaveTextContent(/^Semua$/);
    expect(screen.getByRole("tab", { name: "Semua" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("region", { name: "Belum dibagikan" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Sri" })).toHaveTextContent("Di penjahit");
    expect(screen.getByRole("region", { name: "Yanti" })).toHaveTextContent("Disetor");
    expect(screen.queryByText("Arsip")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /^Udah selesai/ }));
    expect(screen.getByText("Arsip")).toBeInTheDocument();
  });

  it("a link to what is at the tailors lands on that tab", () => {
    useSearchStore.setState({ target: { page: "/produksi/jahit", tab: "penjahit" } });
    render(<ProduksiJahitPage />);
    expect(screen.getByRole("tab", { name: /^Di penjahit/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("tab Di penjahit: Belum dibagikan dan per penjahit, dengan foto kodenya", async () => {
    const { container } = render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("tab", { name: /^Di penjahit/ }));
    expect(container.querySelectorAll('img[src*="d07.jpg"]')).toHaveLength(2);
    expect(screen.getByRole("tab", { name: /Di penjahit\s*2/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("region", { name: "Belum dibagikan" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Sri" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Yanti" })).toBeNull();
  });

  it("tab Disetor menampilkan setoran dan catatan gaji", async () => {
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("tab", { name: /Disetor/ }));
    expect(screen.getByRole("region", { name: "Yanti" })).toBeInTheDocument();
    expect(screen.getByText(/dihitung di Gajian Finance/)).toBeInTheDocument();
  });

  it("tab Selesai menampilkan arsip", async () => {
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("tab", { name: "Selesai" }));
    expect(screen.getByText("Arsip")).toBeInTheDocument();
  });

  it("Bagikan kartu yang belum dibagikan ke penjahit", async () => {
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("button", { name: "Bagikan" }));
    await userEvent.click(screen.getByRole("radio", { name: "Sri" }));
    await userEvent.click(screen.getByRole("button", { name: "Bagikan ke Sri" }));
    await waitFor(() =>
      expect(h.assign).toHaveBeenCalledWith(
        expect.objectContaining({ cardIds: ["u1"], karyawanId: "k1", karyawanNama: "Sri" }),
      ),
    );
    expect(toast.success).toHaveBeenCalledWith("1 kartu dibagikan ke Sri");
  });

  it("ketuk kartu penjahit lalu Setor menyimpan setoran", async () => {
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByText("Gamis · MERAH"));
    await userEvent.click(screen.getByRole("button", { name: "Setor" }));
    await userEvent.click(screen.getByRole("button", { name: "Simpan setoran" }));
    await waitFor(() =>
      expect(h.receive).toHaveBeenCalledWith(
        expect.objectContaining({ cardId: "s1", karyawanId: "k1", qty: 20, kode: "D-07" }),
      ),
    );
  });

  it("scan kartu belum dibagikan membuka Bagikan, lalu scanner terbuka lagi", async () => {
    h.lookup.mockResolvedValue(data[0]);
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("button", { name: "Scan" }));
    await userEvent.click(screen.getByText("ScanBerhasil"));
    await userEvent.click(await screen.findByRole("radio", { name: "Yanti" }));
    await userEvent.click(screen.getByRole("button", { name: "Bagikan ke Yanti" }));
    expect(await screen.findByText("ScanBerhasil")).toBeInTheDocument();
  });

  it("scan kartu yang sudah di penjahit langsung membuka Setor", async () => {
    h.lookup.mockResolvedValue(data[1]);
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("button", { name: "Scan" }));
    await userEvent.click(screen.getByText("ScanBerhasil"));
    expect(await screen.findByRole("button", { name: "Simpan setoran" })).toBeInTheDocument();
  });

  it("scan kartu yang sudah disetor atau QR salah memberi pesan", async () => {
    h.lookup.mockResolvedValue(data[2]);
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("button", { name: "Scan" }));
    await userEvent.click(screen.getByText("ScanBerhasil"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Kartu ini sudah disetor."));
    await userEvent.click(screen.getByRole("button", { name: "Scan" }));
    await userEvent.click(screen.getByText("ScanSalah"));
    expect(toast.error).toHaveBeenCalledWith("QR tidak dikenali, bukan kartu jahit.");
  });

  it("batalkan setoran dan tandai selesai dari lembar aksi", async () => {
    render(<ProduksiJahitPage />);
    await userEvent.click(screen.getByRole("tab", { name: /Disetor/ }));
    await userEvent.click(screen.getByText("Gamis · BIRU"));
    await userEvent.click(screen.getByRole("button", { name: "Batalkan setoran" }));
    await waitFor(() =>
      expect(h.unassign).toHaveBeenCalledWith(expect.objectContaining({ cardId: "r1" })),
    );
    await userEvent.click(screen.getByText("Gamis · BIRU"));
    await userEvent.click(screen.getByRole("button", { name: "Tandai selesai" }));
    await waitFor(() =>
      expect(h.done).toHaveBeenCalledWith(expect.objectContaining({ cardId: "r1" })),
    );
  });

  it("cari menyaring kartu", async () => {
    render(<ProduksiJahitPage />);
    await userEvent.type(screen.getByPlaceholderText("Cari kode, warna, penjahit"), "sri");
    expect(screen.queryByRole("region", { name: "Belum dibagikan" })).toBeNull();
    expect(screen.getByRole("region", { name: "Sri" })).toBeInTheDocument();
  });

  it("kosong menampilkan pesan", () => {
    mockCards.mockReturnValue({ cards: [], loading: false });
    render(<ProduksiJahitPage />);
    expect(screen.getByText(/Kartu terbuat otomatis/)).toBeInTheDocument();
  });
});
