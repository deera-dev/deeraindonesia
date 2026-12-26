import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import DeleteConfirmModal from "./DeleteConfirmModal";

const pengiriman = { pengiriman_no: "KRM-1", nama_penerima: "Budi" };

describe("DeleteConfirmModal", () => {
  it("returns null saat pengiriman null", () => {
    const { container } = render(
      <DeleteConfirmModal
        pengiriman={null}
        onConfirm={() => {}}
        onCancel={() => {}}
        loading={false}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("menampilkan nomor & nama penerima", () => {
    render(
      <DeleteConfirmModal
        pengiriman={pengiriman as never}
        onConfirm={() => {}}
        onCancel={() => {}}
        loading={false}
      />,
    );
    expect(screen.getByText("Hapus pengiriman KRM-1?")).toBeInTheDocument();
    expect(screen.getByText(/ke Budi akan dihapus permanen/)).toBeInTheDocument();
  });

  it("memanggil onConfirm saat tombol Hapus diklik", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <DeleteConfirmModal
        pengiriman={pengiriman as never}
        onConfirm={onConfirm}
        onCancel={() => {}}
        loading={false}
      />,
    );
    await user.click(screen.getByText("Hapus"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("memanggil onCancel saat tombol Batal atau ✕ atau backdrop diklik", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const { container } = render(
      <DeleteConfirmModal
        pengiriman={pengiriman as never}
        onConfirm={() => {}}
        onCancel={onCancel}
        loading={false}
      />,
    );
    await user.click(screen.getByText("Batal"));
    await user.click(screen.getByRole("button", { name: "Tutup" }));
    await user.click(container.querySelector(".aurum-modal-scrim") as never);
    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it("disable tombol saat loading", () => {
    render(
      <DeleteConfirmModal
        pengiriman={pengiriman as never}
        onConfirm={() => {}}
        onCancel={() => {}}
        loading={true}
      />,
    );
    expect(screen.getByRole("button", { name: /Hapus/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
  });
});
