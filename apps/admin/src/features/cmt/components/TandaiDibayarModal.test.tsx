import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "a@b.com" } }),
}));

const mockTandaiDibayar = vi.fn();
vi.mock("../hooks", () => ({
  useTandaiCmtJahitDibayarLangsung: () => ({ tandaiDibayar: mockTandaiDibayar, submitting: false }),
}));

import TandaiDibayarModal from "./TandaiDibayarModal";

const GROUP = {
  kirimNo: "CMT-1",
  namaVendor: "Pak Erik",
  rows: [
    { id: "r1", status: "setor" },
    { id: "r2", status: "setor" },
    { id: "r3", status: "batal" },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockTandaiDibayar.mockResolvedValue(undefined);
});

describe("TandaiDibayarModal", () => {
  it("menampilkan total modal, tanpa baris kasbon kalau kasbonDipakai 0", () => {
    render(
      <TandaiDibayarModal
        group={GROUP as never}
        totalModal={100000}
        kasbonDipakai={0}
        totalBersih={100000}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getAllByText("100.000")).toHaveLength(2);
    expect(screen.queryByText(/Dikurangi Kasbon/)).toBeNull();
  });

  it("menampilkan baris kasbon & total bersih kalau kasbonDipakai > 0", () => {
    render(
      <TandaiDibayarModal
        group={GROUP as never}
        totalModal={100000}
        kasbonDipakai={30000}
        totalBersih={70000}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Dikurangi Kasbon Pak Erik/)).toBeInTheDocument();
    expect(screen.getByText("-30.000")).toBeInTheDocument();
    expect(screen.getByText("70.000")).toBeInTheDocument();
  });

  it("klik Konfirmasi Dibayar memanggil tandaiDibayar tanpa baris berstatus batal", async () => {
    const onClose = vi.fn();
    render(
      <TandaiDibayarModal
        group={GROUP as never}
        totalModal={100000}
        kasbonDipakai={0}
        totalBersih={100000}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByText("Konfirmasi Dibayar"));

    await vi.waitFor(() => expect(mockTandaiDibayar).toHaveBeenCalled());
    expect(mockTandaiDibayar).toHaveBeenCalledWith({
      kirimNo: "CMT-1",
      namaVendor: "Pak Erik",
      ids: ["r1", "r2"],
      totalModal: 100000,
      user: { email: "a@b.com" },
    });
    expect(mockToast.success).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("gagal konfirmasi -> toast.error, modal tetap terbuka", async () => {
    mockTandaiDibayar.mockRejectedValueOnce(new Error("gagal jaringan"));
    const onClose = vi.fn();
    render(
      <TandaiDibayarModal
        group={GROUP as never}
        totalModal={100000}
        kasbonDipakai={0}
        totalBersih={100000}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByText("Konfirmasi Dibayar"));

    await vi.waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menandai sudah dibayar"),
      ),
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("klik Batal memanggil onClose tanpa submit", () => {
    const onClose = vi.fn();
    render(
      <TandaiDibayarModal
        group={GROUP as never}
        totalModal={100000}
        kasbonDipakai={0}
        totalBersih={100000}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByText("Batal"));
    expect(onClose).toHaveBeenCalled();
    expect(mockTandaiDibayar).not.toHaveBeenCalled();
  });
});
