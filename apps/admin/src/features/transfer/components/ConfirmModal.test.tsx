import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ConfirmModal from "./ConfirmModal";

const transfer = {
  transfer_no: "SJ-20240115-ABC",
  created_at: "2024-01-15T10:00:00Z",
  from_location: "gudang",
  to_location: "cideng",
  items: [
    { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 },
    { kode: "D-02-SFN", size: "Gamis", warna: "", qty: 3 },
  ],
};

describe("ConfirmModal", () => {
  it("returns null saat transfer null", () => {
    const { container } = render(
      <ConfirmModal type="reject" transfer={null} onConfirm={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("returns null saat type null", () => {
    const { container } = render(
      <ConfirmModal
        type={null}
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("reject: menampilkan textarea alasan dan tombol Tolak", () => {
    render(
      <ConfirmModal
        type="reject"
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByPlaceholderText(/alasan penolakan/i)).toBeInTheDocument();
    expect(screen.getByText("Tolak")).toBeInTheDocument();
  });

  it("reject: memanggil onConfirm dengan reason saat Tolak diklik", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmModal
        type="reject"
        transfer={transfer as never}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );
    await userEvent.type(screen.getByPlaceholderText(/alasan penolakan/i), "Stok tidak cukup");
    await userEvent.click(screen.getByText("Tolak"));
    expect(onConfirm).toHaveBeenCalledWith({ reason: "Stok tidak cukup" });
  });

  it("reject: memanggil onConfirm dengan reason kosong saat textarea tidak diisi", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmModal
        type="reject"
        transfer={transfer as never}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByText("Tolak"));
    expect(onConfirm).toHaveBeenCalledWith({ reason: "" });
  });

  it("delete: menampilkan transfer_no dan tombol Hapus", () => {
    render(
      <ConfirmModal
        type="delete"
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText("Hapus")).toBeInTheDocument();
    expect(screen.getAllByText(/SJ-20240115-ABC/).length).toBeGreaterThan(0);
  });

  it("delete: memanggil onConfirm tanpa argumen", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmModal
        type="delete"
        transfer={transfer as never}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByText("Hapus"));
    expect(onConfirm).toHaveBeenCalledWith();
  });

  it("memanggil onCancel saat klik backdrop", async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmModal
        type="reject"
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    await userEvent.click(document.querySelector(".aurum-modal-scrim") as never);
    expect(onCancel).toHaveBeenCalled();
  });

  it("memanggil onCancel saat klik Tutup", async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmModal
        type="reject"
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("memanggil onCancel saat klik Batal", async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmModal
        type="reject"
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    await userEvent.click(screen.getByText("Batal"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("loading=true: tombol tidak bisa ditekan dua kali", () => {
    render(
      <ConfirmModal
        type="reject"
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        loading={true}
      />,
    );
    expect(screen.getByRole("button", { name: "Tolak" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
  });

  it("menampilkan no surat jalan di judul", () => {
    render(
      <ConfirmModal
        type="delete"
        transfer={transfer as never}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("heading", { name: `Hapus ${transfer.transfer_no}?` }),
    ).toBeInTheDocument();
  });
});
