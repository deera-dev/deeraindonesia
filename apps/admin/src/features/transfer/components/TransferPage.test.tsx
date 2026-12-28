import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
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
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  useTransfers: () => transfersState,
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

let lastCardProps = {};
vi.mock("./TransferCard", () => ({
  default: (props) => {
    lastCardProps = props;
    return (
      <div data-testid="transfer-card" data-no={props.transfer.transfer_no}>
        <button onClick={() => props.onApprove(props.transfer)}>CardApprove</button>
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

let lastConfirmProps = null;
vi.mock("./ConfirmModal", () => ({
  default: (props) => {
    if (!props.type) return null;
    lastConfirmProps = props;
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
  lastCardProps = {};
  lastConfirmProps = null;
});

describe("TransferPage", () => {
  it("menampilkan loading saat loading=true", () => {
    transfersState.loading = true;
    render(<TransferPage />);
    expect(screen.getByText(/memuat data/i)).toBeInTheDocument();
  });

  it("menampilkan pesan kosong dan tombol buat pertama saat transfers empty", () => {
    render(<TransferPage />);
    expect(screen.getByText(/belum ada transfer/i)).toBeInTheDocument();
    expect(screen.getByText(/buat transfer pertama/i)).toBeInTheDocument();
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

  it("CardApprove → ConfirmModal type=approve, ConfirmOK memanggil approveHook + reload", async () => {
    transfersState.transfers = [makeTransfer()];
    render(<TransferPage />);
    await userEvent.click(screen.getByText("CardApprove"));
    expect(screen.getByTestId("confirm-modal").dataset.type).toBe("approve");
    await userEvent.click(screen.getByText("ConfirmOK"));
    await waitFor(() => expect(approveHook).toHaveBeenCalled());
    expect(transfersState.reload).toHaveBeenCalled();
    expect(toastSuccessMock).toHaveBeenCalled();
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
    await userEvent.click(screen.getByText("CardApprove"));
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
    await userEvent.click(screen.getByText("CardApprove"));
    await userEvent.click(screen.getByText("ConfirmOK"));
    await waitFor(() => expect(toastErrorMock).toHaveBeenCalledWith("jaringan error"));
  });

  it("tab status diubah saat klik tab", async () => {
    render(<TransferPage />);
    await userEvent.click(screen.getByText("Disetujui"));
    expect(screen.getByText("Disetujui")).toBeInTheDocument();
  });

  it("date preset custom: menampilkan input tanggal", async () => {
    render(<TransferPage />);
    await userEvent.click(screen.getByText("Custom"));
    expect(screen.getAllByDisplayValue("")[0]).toHaveAttribute("type", "date");
  });

  it("judul Transfer Stok tanpa tab Pengiriman (sudah jadi halaman Kirim ke Ekspedisi)", () => {
    render(<TransferPage />);
    expect(screen.getByRole("heading", { name: "Transfer Stok" })).toBeInTheDocument();
    expect(screen.getByText("Belum ada transfer")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pengiriman" })).not.toBeInTheDocument();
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
    act(() => result.current.setTarget({ page: "/stok/transfer", create: true }));
    expect(screen.getByTestId("transfer-form")).toBeInTheDocument();
  });
});
