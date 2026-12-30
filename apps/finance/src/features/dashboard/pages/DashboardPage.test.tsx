import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: vi.fn(() => vi.fn()),
}));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children, title, subtitle }) => (
    <div>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      {children}
    </div>
  ),
}));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
  fmtTanggalPendek: vi.fn((v) => v || ""),
}));
const mockBuat = vi.hoisted(() => vi.fn());
const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../hooks", () => ({
  useDashboardStats: vi.fn(),
  useBuatGajian: vi.fn(() => ({ buatGajian: mockBuat, creating: false })),
}));
const mockProgress = vi.hoisted(() => vi.fn());
vi.mock("../../gajian", () => ({ useGajianTimProgress: mockProgress }));

import { useSearchStore } from "@deera/shared/features/search/store";
import { useNavigate } from "@tanstack/react-router";
import { useDashboardStats } from "../hooks";
import DashboardPage from "./DashboardPage";

const BASE = {
  sabtuIni: "2026-07-04",
  gajianMingguIni: null,
  gajianLalu: { id: "g2", tanggal_sabtu: "2026-06-27", total_gaji: 9000000 },
  perluTindakan: [],
  pettycashSaldo: 300000,
  kasbonCount: 2,
  totalSisaKasbon: 150000,
  loading: false,
};

function renderPage(over = {}) {
  vi.mocked(useDashboardStats).mockReturnValue({ ...BASE, ...over } as never);
  const navigate = vi.fn();
  vi.mocked(useNavigate).mockReturnValue(navigate);
  render(<DashboardPage />);
  return { navigate };
}

const PEKAN_INI = { id: "g1", tanggal_sabtu: "2026-07-04", status: "draft" };

beforeEach(() => {
  vi.clearAllMocks();
  useSearchStore.setState({ target: null });
  mockProgress.mockReturnValue({
    tim: [{ filled: true }, { filled: true }, { filled: false }],
    loading: false,
  });
});

describe("DashboardPage", () => {
  it("shows the two form buttons while the numbers still load", () => {
    renderPage({ loading: true });
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Catat pengeluaran" })).toBeEnabled();
    expect(mockProgress).not.toHaveBeenCalled();
  });

  it.each([
    ["Catat pengeluaran", "/pettycash"],
    ["Kasbon baru", "/kasbon"],
  ])("%s opens the form directly", (name, page) => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByRole("button", { name }));
    expect(useSearchStore.getState().target).toEqual({ page, create: true });
    expect(navigate).toHaveBeenCalledWith({ to: page });
  });

  it("creates this week's gajian and opens it in one tap", async () => {
    mockBuat.mockResolvedValueOnce("gnew");
    const { navigate } = renderPage();
    expect(screen.getByText("Belum dibuat")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Buat" }));
    expect(mockBuat).toHaveBeenCalledWith("2026-07-04");
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "gnew" } }),
    );
  });

  it("shows an error when the gajian can't be created", async () => {
    mockBuat.mockRejectedValueOnce(new Error("sudah ada"));
    const { navigate } = renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Buat" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Gajian belum dibuat. sudah ada"),
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it("says how far this week is and continues it", () => {
    const { navigate } = renderPage({ gajianMingguIni: PEKAN_INI });
    expect(mockProgress).toHaveBeenCalledWith("g1");
    expect(screen.getByText("2 dari 3 tim sudah diisi")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lanjut isi" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "g1" } });
  });

  it("a locked week only offers to open it", () => {
    renderPage({ gajianMingguIni: { ...PEKAN_INI, status: "final" } });
    expect(screen.getByText("Sudah dikunci")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buka" })).toBeInTheDocument();
    expect(mockProgress).not.toHaveBeenCalled();
  });

  it("wires the other actions", () => {
    const { navigate } = renderPage({
      gajianMingguIni: PEKAN_INI,
      perluTindakan: [
        { key: "d", kind: "gajian-draft", tanggal: "2026-06-20", gajianId: "gx" },
        { key: "p", kind: "pettycash-habis", saldo: 0 },
      ],
    });
    fireEvent.click(screen.getByRole("button", { name: "Buka" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "gx" } });
    fireEvent.click(screen.getByRole("button", { name: "Isi ulang" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/pettycash" });
  });

  it("shows the three numbers and each opens its page", () => {
    const { navigate } = renderPage();
    const saldo = screen.getByRole("button", { name: /Saldo kas/ });
    const kasbon = screen.getByRole("button", { name: /Sisa kasbon/ });
    const lalu = screen.getByRole("button", { name: /Gaji minggu lalu/ });
    expect(saldo).toHaveTextContent("Rp300000");
    expect(kasbon).toHaveTextContent("2 kasbon belum lunasRp150000");
    expect(lalu).toHaveTextContent("Sabtu, 2026-06-27Rp9000000");
    fireEvent.click(saldo);
    expect(navigate).toHaveBeenLastCalledWith({ to: "/pettycash" });
    fireEvent.click(kasbon);
    expect(navigate).toHaveBeenLastCalledWith({ to: "/kasbon" });
    expect(useSearchStore.getState().target).toEqual({ page: "/kasbon", tab: "belum" });
    fireEvent.click(lalu);
    expect(navigate).toHaveBeenLastCalledWith({ to: "/gajian/$id", params: { id: "g2" } });
  });

  it("says so when there is no earlier gajian", () => {
    renderPage({ gajianLalu: null });
    expect(screen.getByRole("button", { name: /Gaji minggu lalu/ })).toBeDisabled();
    expect(screen.getByText("Belum ada gajian")).toBeInTheDocument();
  });
});
