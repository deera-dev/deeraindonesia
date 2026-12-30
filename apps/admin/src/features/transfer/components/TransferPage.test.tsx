import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter } from "../../../shared/testing/TestRouter";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => <nav>Nav</nav> }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));

const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: {
    success: (...a: any[]) => (toastSuccessMock as any)(...a),
    error: (...a: any[]) => (toastErrorMock as any)(...a),
  },
}));

const authState = { user: { email: "admin@deera.id" } };
vi.mock("@deera/shared/features/auth/hooks", () => ({ useAuth: () => authState }));

const transfersState = { transfers: [] as unknown[], loading: false, reload: vi.fn() };
const approveHook = vi.fn();
const rejectHook = vi.fn();
const deleteHook = vi.fn();
const useTransfersMock = vi.fn(() => transfersState);
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: [] }),
}));
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  useTransfers: (...a: unknown[]) => (useTransfersMock as any)(...a),
  usePendingTransferCount: () => pendingCountState.count,
  useApproveTransfer: () => approveHook,
  useRejectTransfer: () => rejectHook,
  useDeleteTransfer: () => deleteHook,
}));

const pendingCountState = { count: 0 };

let lastFormProps = null;
vi.mock("./TransferForm", () => ({
  default: (props) => {
    lastFormProps = props;
    return (
      <div data-testid="transfer-form">
        <button onClick={() => props.onClose()}>FormClose</button>
        <button onClick={() => props.onSaved({ transfer_no: "SJ-SAVED-001", id: "t1", items: [] })}>
          FormSave
        </button>
      </div>
    );
  },
}));

vi.mock("./TransferCard", () => ({
  default: (props) => {
    return (
      <div data-testid="transfer-card" data-no={props.transfer.transfer_no}>
        <button onClick={() => props.onOpen(props.transfer)}>CardOpen</button>
        <button onClick={() => props.onReject(props.transfer)}>CardReject</button>
        <button onClick={() => props.onDelete(props.transfer)}>CardDelete</button>
        <button onClick={() => props.onEdit(props.transfer)}>CardEdit</button>
        <button onClick={() => props.onSuratJalan(props.transfer)}>CardSuratJalan</button>
        <button onClick={() => props.onDuplicate(props.transfer)}>CardDuplicate</button>
      </div>
    );
  },
}));

vi.mock("./SuratJalan", () => ({
  default: ({ transfer, onClose }) => (
    <div data-testid="surat-jalan">
      <span>{transfer.transfer_no}</span>
      <button onClick={onClose}>SuratClose</button>
    </div>
  ),
}));

vi.mock("./ConfirmModal", () => ({
  default: (props) => {
    if (!props.type) return null;
    return (
      <div data-testid="confirm-modal" data-type={props.type}>
        <button onClick={() => props.onConfirm({ reason: "alasan" })}>ConfirmOK</button>
        <button onClick={() => props.onCancel()}>ConfirmCancel</button>
      </div>
    );
  },
}));

const { default: TransferPage } = await import("./TransferPage");

function makeTransfer(overrides = {}) {
  return {
    id: "t1",
    transfer_no: "SJ-20240115-ABC",
    from_location: "gudang",
    to_location: "cideng",
    status: "pending",
    created_by: "kasir@deera.id",
    items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 }],
    ...overrides,
  };
}

beforeEach(() => {
  transfersState.transfers = [];
  transfersState.loading = false;
  transfersState.reload.mockReset();
  approveHook.mockReset().mockResolvedValue(undefined);
  rejectHook.mockReset().mockResolvedValue(undefined);
  deleteHook.mockReset().mockResolvedValue(undefined);
  toastSuccessMock.mockReset();
  toastErrorMock.mockReset();
  pendingCountState.count = 0;
  lastFormProps = null;
});

describe("TransferPage", () => {
  it("menampilkan loading saat loading=true", () => {
    transfersState.loading = true;
    render(<TransferPage />);
    expect(screen.getByText(/memuat data/i)).toBeInTheDocument();
  });

  it("menampilkan pesan kosong dan tombol buat pertama saat transfers empty", async () => {
    render(<TransferPage />);
    expect(screen.getByText("Belum ada transfer")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Menunggu" }));
    expect(screen.getByText(/tidak ada transfer yang menunggu/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat transfer" })).toBeInTheDocument();
  });

  it("menampilkan TransferCard untuk setiap transfer", () => {
    transfersState.transfers = [makeTransfer(), makeTransfer({ id: "t2", transfer_no: "SJ-2" })];
    render(<TransferPage />);
    expect(screen.getAllByTestId("transfer-card")).toHaveLength(2);
  });

  it("pending count badge tampil saat pendingCount > 0", () => {
    pendingCountState.count = 3;
    render(<TransferPage />);
    expect(screen.getByRole("heading", { name: "Transfer Stok" }).parentElement).toHaveTextContent(
      "3",
    );
  });

  it("klik Transfer membuka TransferForm", async () => {
    render(<TransferPage />);
    await userEvent.click(screen.getByRole("button", { name: "Transfer Baru" }));
    expect(screen.getByTestId("transfer-form")).toBeInTheDocument();
  });

  it("FormClose menutup TransferForm", async () => {
    render(<TransferPage />);
    await userEvent.click(screen.getByRole("button", { name: "Transfer Baru" }));
    await userEvent.click(screen.getByText("FormClose"));
    expect(screen.queryByTestId("transfer-form")).not.toBeInTheDocument();
  });

  it("FormSave langsung membuka SuratJalan tanpa konfirmasi dan memanggil reload", async () => {
    render(<TransferPage />);
    await userEvent.click(screen.getByRole("button", { name: "Transfer Baru" }));
    await userEvent.click(screen.getByText("FormSave"));
    await waitFor(() => expect(screen.getByTestId("surat-jalan")).toBeInTheDocument());
    expect(screen.queryByTestId("confirm-modal")).not.toBeInTheDocument();
    expect(transfersState.reload).toHaveBeenCalled();
  });

  it("SuratClose menutup SuratJalan", async () => {
    render(<TransferPage />);
    await userEvent.click(screen.getByRole("button", { name: "Transfer Baru" }));
    await userEvent.click(screen.getByText("FormSave"));
    await userEvent.click(screen.getByText("SuratClose"));
    expect(screen.queryByTestId("surat-jalan")).not.toBeInTheDocument();
  });

  it("Setujui: isi lengkap terbuka dulu, baru approveHook + reload", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardOpen"));
    expect(approveHook).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toHaveTextContent("D-01-OSKMidi: Hitam 5");
    await userEvent.click(screen.getByRole("button", { name: "Setujui 5 pcs" }));
    await waitFor(() => expect(approveHook).toHaveBeenCalledTimes(1));
    expect(approveHook).toHaveBeenCalledWith(transfersState.transfers[0]);
    expect(transfersState.reload).toHaveBeenCalled();
    expect(toastSuccessMock).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("menutup isi transfer tidak menyetujui apa pun", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardOpen"));
    await userEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(approveHook).not.toHaveBeenCalled();
  });

  it("CardReject → ConfirmModal type=reject, ConfirmOK memanggil rejectHook dengan reason", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardReject"));
    await userEvent.click(screen.getByText("ConfirmOK"));
    await waitFor(() => expect(rejectHook).toHaveBeenCalledWith(expect.anything(), "alasan"));
    expect(transfersState.reload).toHaveBeenCalled();
  });

  it("CardDelete → ConfirmModal type=delete, ConfirmOK memanggil deleteHook + reload", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardDelete"));
    expect(screen.getByTestId("confirm-modal").dataset.type).toBe("delete");
    await userEvent.click(screen.getByText("ConfirmOK"));
    await waitFor(() => expect(deleteHook).toHaveBeenCalled());
    expect(transfersState.reload).toHaveBeenCalled();
  });

  it("ConfirmCancel menutup ConfirmModal", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardReject"));
    await userEvent.click(screen.getByText("ConfirmCancel"));
    expect(screen.queryByTestId("confirm-modal")).not.toBeInTheDocument();
  });

  it("CardSuratJalan membuka SuratJalan langsung (tanpa confirm)", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardSuratJalan"));
    expect(screen.getByTestId("surat-jalan")).toBeInTheDocument();
  });

  it("CardEdit membuka TransferForm dengan initialData", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardEdit"));
    expect(screen.getByTestId("transfer-form")).toBeInTheDocument();
    expect((lastFormProps! as any).initialData).toBeTruthy();
  });

  it("CardDuplicate membuka TransferForm dengan duplicateData: lokasi dibalik & notes referensi transfer asal", async () => {
    transfersState.transfers = [
      makeTransfer({ transfer_no: "SJ-ASAL-001", from_location: "gudang", to_location: "cideng" }),
    ];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardDuplicate"));
    expect(screen.getByTestId("transfer-form")).toBeInTheDocument();
    expect((lastFormProps! as any).duplicateData).toEqual({
      from_location: "cideng",
      to_location: "gudang",
      notes: "Salin & balik dari SJ-ASAL-001",
      items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 }],
    });
  });

  it("CardDuplicate lalu FormSave → langsung membuka SuratJalan (transfer baru, bukan update)", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardDuplicate"));
    await userEvent.click(screen.getByText("FormSave"));
    await waitFor(() => expect(screen.getByTestId("surat-jalan")).toBeInTheDocument());
  });

  // BUG FIX (November 2026) — laporan admin: "Edit Transfer" malah bikin
  // transfer BARU. Root cause ASLI ada di TransferForm.jsx (selalu
  // memanggil createTransfer, tidak pernah updateTransfer — lihat
  // TransferForm.test.jsx utk fix-nya). TransferPage sendiri cuma
  // melakukan UI bookkeeping (tutup form, toast, reload) setelah
  // TransferForm melaporkan simpan sukses lewat onSaved — TIDAK pernah
  // memanggil update sendiri (handleEditSaved/updateHook yang dulu ada di
  // sini ternyata dead code, tidak pernah benar2 terpasang ke alur nyata,
  // makanya sudah dihapus).
  it("CardEdit lalu FormSave → menutup form, toast, reload (TransferForm sendiri yang sudah menyimpan)", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardEdit"));
    await userEvent.click(screen.getByText("FormSave"));
    await waitFor(() => expect(transfersState.reload).toHaveBeenCalled());
    expect(toastSuccessMock).toHaveBeenCalledWith("Transfer SJ-SAVED-001 diperbarui.");
    expect(screen.queryByTestId("transfer-form")).not.toBeInTheDocument();
  });

  it("handleConfirm error: memanggil toast.error", async () => {
    approveHook.mockRejectedValue(new Error("jaringan error"));
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardOpen"));
    await userEvent.click(screen.getByRole("button", { name: "Setujui 5 pcs" }));
    await waitFor(() => expect(toastErrorMock).toHaveBeenCalledWith("jaringan error"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("opens on all transfers, with Semua first in the row", () => {
    render(<TransferPage />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "Semua",
      "Menunggu",
      "Disetujui",
      "Ditolak",
    ]);
    expect(screen.getByRole("tab", { name: "Semua" })).toHaveAttribute("aria-selected", "true");
    expect(useTransfersMock).toHaveBeenLastCalledWith("all", null, null);
  });

  it("shows long lists in steps, but never holds back a waiting transfer", async () => {
    transfersState.transfers = Array.from({ length: 50 }, (_, i) =>
      makeTransfer({
        id: `t${i}`,
        transfer_no: `SJ-${i}`,
        status: i === 49 ? "pending" : "approved",
      }),
    );
    render(<TransferPage />);
    const cards = () => screen.getAllByTestId("transfer-card").map((c) => c.dataset.no);
    expect(cards()).toHaveLength(41);
    expect(cards()).toContain("SJ-49");
    await userEvent.click(screen.getByRole("button", { name: "Tampilkan lebih banyak" }));
    expect(cards()).toHaveLength(50);
    expect(screen.queryByRole("button", { name: "Tampilkan lebih banyak" })).toBeNull();
  });

  it("Semua dan Menunggu lengkap tanpa batas tanggal; tanggal hanya di Disetujui dan Ditolak", async () => {
    render(<TransferPage />);
    expect(screen.queryByRole("group", { name: "Periode" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Menunggu" }));
    expect(useTransfersMock).toHaveBeenLastCalledWith("pending", null, null);
    expect(screen.queryByRole("group", { name: "Periode" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Disetujui" }));
    expect(screen.getByRole("group", { name: "Periode" })).toBeInTheDocument();
    const [status, from, to] = useTransfersMock.mock.lastCall as unknown as string[];
    expect(status).toBe("approved");
    expect(from).toMatch(/-01$/);
    expect(to! >= from!).toBe(true);
  });

  it("Pilih tanggal menampilkan input tanggal", async () => {
    render(<TransferPage />);
    await userEvent.click(screen.getByRole("tab", { name: "Ditolak" }));
    await userEvent.click(screen.getByText("Pilih tanggal"));
    expect(screen.getByLabelText("Dari")).toHaveAttribute("type", "date");
    expect(screen.getByLabelText("Sampai")).toHaveAttribute("type", "date");
  });

  it("judul Transfer Stok tanpa tab Pengiriman (sudah jadi halaman Kirim ke Ekspedisi)", () => {
    render(<TransferPage />);
    expect(screen.getByRole("heading", { name: "Transfer Stok" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pengiriman" })).not.toBeInTheDocument();
  });

  it("a notification (?tab=pending) opens on the waiting ones", () => {
    render(
      <TestRouter initialEntries={["/stok/transfer?tab=pending"]}>
        <TransferPage />
      </TestRouter>,
    );
    expect(screen.getByRole("tab", { name: "Menunggu" })).toHaveAttribute("aria-selected", "true");
  });

  it("?baru=1 dari Beranda langsung membuka form transfer", () => {
    render(
      <TestRouter initialEntries={["/stok/transfer?baru=1"]}>
        <TransferPage />
      </TestRouter>,
    );
    expect(screen.getByTestId("transfer-form")).toBeInTheDocument();
  });
});

describe("hasil pencarian segalanya", () => {
  it("membuka status dan tanggal transfer yang dipilih, lalu form baru", () => {
    const { result } = renderHook(() => useSearchDialog());
    act(() =>
      result.current.setTarget({ page: "/stok/transfer", tab: "approved", date: "2026-12-22" }),
    );
    render(<TransferPage />, { wrapper: TestRouter });
    expect(screen.getAllByDisplayValue("2026-12-22")).toHaveLength(2);
    expect(useTransfersMock).toHaveBeenLastCalledWith("approved", "2026-12-22", "2026-12-22");
    act(() => result.current.setTarget({ page: "/stok/transfer", create: true }));
    expect(screen.getByTestId("transfer-form")).toBeInTheDocument();
  });

  it("Buka transfer dari Persiapan Pasar langsung menampilkan isinya", () => {
    transfersState.transfers = [makeTransfer({ id: "t9" })];
    const { result } = renderHook(() => useSearchDialog());
    act(() => result.current.setTarget({ page: "/stok/transfer", tab: "pending", open: "t9" }));
    render(<TransferPage />, { wrapper: TestRouter });
    expect(screen.getByRole("dialog", { name: "Gudang → Cideng" })).toBeInTheDocument();
  });

  it("status tanpa tanggal menampilkan semuanya", () => {
    const { result } = renderHook(() => useSearchDialog());
    act(() => result.current.setTarget({ page: "/stok/transfer", tab: "rejected" }));
    render(<TransferPage />, { wrapper: TestRouter });
    expect(useTransfersMock).toHaveBeenLastCalledWith("rejected", null, null);
  });
});
