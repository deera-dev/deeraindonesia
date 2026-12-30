import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAskConfirm = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => mockAskConfirm }));

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
}));
vi.mock("./EntryCard", () => ({
  default: ({ nama, amount, onEdit, onDelete }) => (
    <div data-testid={`entry-${nama}`}>
      <span>{nama}</span>
      <button onClick={onEdit}>Edit</button>
      <button onClick={onDelete}>Del</button>
    </div>
  ),
}));
vi.mock("./CmtForm", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="cmt-form">
      <button onClick={onClose}>Close</button>
      <button onClick={onSave}>Save</button>
    </div>
  ),
}));
const mockDeleteCmt = vi.fn().mockResolvedValue(undefined);
const mockSyncPendingCmt = vi.fn().mockResolvedValue("new-gaji-cmt-id");
vi.mock("../hooks", () => ({
  useCmt: vi.fn(() => ({
    rows: [
      {
        id: "c1",
        nama_vendor: "Vendor A",
        jumlah_kirim: 100,
        jumlah_terima: 90,
        harga_upah: 5000,
        total_upah: 450000,
      },
    ],
    loading: false,
  })),
  useDeleteCmt: vi.fn(() => mockDeleteCmt),
  usePendingCmtSetoran: vi.fn(() => ({ groups: [], loading: false })),
  useSyncPendingCmtIntoGajian: vi.fn(() => ({
    syncPendingCmt: mockSyncPendingCmt,
    syncing: false,
  })),
}));

import { useCmt, usePendingCmtSetoran } from "../hooks";
import { GajianLockProvider } from "../lock";
import TabCmt from "./TabCmt";

beforeEach(() => {
  vi.clearAllMocks();
  mockDeleteCmt.mockResolvedValue(undefined);
  mockSyncPendingCmt.mockResolvedValue("new-gaji-cmt-id");
  mockAskConfirm.mockResolvedValue(true);
});

describe("TabCmt", () => {
  it("keeps the CMT total in view", () => {
    render(<TabCmt gajianId="g1" />);
    expect(screen.getByRole("status")).toHaveTextContent("Total CMTRp450000");
  });

  it("shows loading state", () => {
    vi.mocked(useCmt).mockReturnValueOnce({ rows: [], loading: true });
    render(<TabCmt gajianId="g1" />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows empty when no rows", () => {
    vi.mocked(useCmt).mockReturnValueOnce({ rows: [], loading: false });
    render(<TabCmt gajianId="g1" />);
    expect(screen.getByText("Belum ada entri.")).toBeInTheDocument();
  });

  it("renders entry card with vendor name", () => {
    render(<TabCmt gajianId="g1" />);
    expect(screen.getByTestId("entry-Vendor A")).toBeInTheDocument();
  });

  it("opens CmtForm on + Ketik manual", () => {
    render(<TabCmt gajianId="g1" />);
    fireEvent.click(screen.getByText("+ Ketik manual"));
    expect(screen.getByTestId("cmt-form")).toBeInTheDocument();
  });

  it("calls deleteCmt on Del with confirm", async () => {
    render(<TabCmt gajianId="g1" />);
    fireEvent.click(screen.getByText("Del"));
    await waitFor(() => expect(mockDeleteCmt).toHaveBeenCalledWith("c1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows an error when delete fails", async () => {
    mockDeleteCmt.mockRejectedValueOnce(new Error("DB error"));
    render(<TabCmt gajianId="g1" />);
    fireEvent.click(screen.getByText("Del"));
    await waitFor(() => expect(mockDeleteCmt).toHaveBeenCalledWith("c1"));
    expect(mockToast.error).toHaveBeenCalledWith("Entri gaji belum terhapus. DB error");
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  describe("Setoran CMT Belum Tergaji (auto-sync)", () => {
    it("tidak render seksi kalau groups kosong", () => {
      render(<TabCmt gajianId="g1" />);
      expect(screen.queryByText("Setoran CMT belum digaji")).toBeNull();
    });

    it("render tiap grup vendor + tombol Tambahkan", () => {
      vi.mocked(usePendingCmtSetoran).mockReturnValueOnce({
        groups: [
          {
            namaVendor: "Vendor B",
            hargaUpah: 7000,
            jumlahKirim: 20,
            jumlahTerima: 18,
            totalUpah: 126000,
            jahitIds: ["j1"],
            fullIds: [],
          },
        ],
        loading: false,
      });
      render(<TabCmt gajianId="g1" />);
      expect(screen.getByText("Setoran CMT belum digaji")).toBeInTheDocument();
      expect(screen.getByText("Vendor B")).toBeInTheDocument();
      expect(screen.getByText("Tambahkan")).toBeInTheDocument();
    });

    it("klik Tambahkan memanggil syncPendingCmt dgn gajianId + group", async () => {
      const group = {
        namaVendor: "Vendor B",
        hargaUpah: 7000,
        jumlahKirim: 20,
        jumlahTerima: 18,
        totalUpah: 126000,
        jahitIds: ["j1"],
        fullIds: [],
      };
      vi.mocked(usePendingCmtSetoran).mockReturnValueOnce({ groups: [group], loading: false });
      render(<TabCmt gajianId="g1" />);
      fireEvent.click(screen.getByText("Tambahkan"));
      await waitFor(() =>
        expect(mockSyncPendingCmt).toHaveBeenCalledWith({ gajianId: "g1", group }),
      );
      expect(mockToast.success).toHaveBeenCalled();
    });

    it("a locked week offers no deposits to add", () => {
      vi.mocked(usePendingCmtSetoran).mockReturnValue({
        groups: [
          { namaVendor: "CMT BUDI", hargaUpah: 8000, jumlahTerima: 40, totalUpah: 320000 },
        ] as never,
        loading: false,
      });
      const { unmount } = render(<TabCmt gajianId="g1" />);
      expect(screen.getByText("Tambahkan")).toBeInTheDocument();
      unmount();
      render(
        <GajianLockProvider status="final">
          <TabCmt gajianId="g1" />
        </GajianLockProvider>,
      );
      expect(screen.queryByText("Tambahkan")).not.toBeInTheDocument();
      vi.mocked(usePendingCmtSetoran).mockReturnValue({ groups: [], loading: false });
    });

    it("gagal sync -> toast.error", async () => {
      mockSyncPendingCmt.mockRejectedValueOnce(new Error("gagal jaringan"));
      const group = {
        namaVendor: "Vendor B",
        hargaUpah: 7000,
        jumlahKirim: 20,
        jumlahTerima: 18,
        totalUpah: 126000,
        jahitIds: ["j1"],
        fullIds: [],
      };
      vi.mocked(usePendingCmtSetoran).mockReturnValueOnce({ groups: [group], loading: false });
      render(<TabCmt gajianId="g1" />);
      fireEvent.click(screen.getByText("Tambahkan"));
      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining("gagal jaringan")),
      );
    });
  });
});
