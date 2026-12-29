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
vi.mock("../components/StatCard", () => ({
  default: ({ label, value, sub, onClick }) => (
    <div onClick={onClick} data-testid={`stat-${label}`}>
      {value} {sub}
    </div>
  ),
}));
vi.mock("../components/SectionHeader", () => ({
  default: ({ children }) => <p>{children}</p>,
}));
vi.mock("../components/TindakanList", () => ({
  default: ({ items, onBuatGajian, onBukaGajian, onPettycash }) => (
    <div data-testid="tindakan">
      {items.length}
      <button onClick={onBuatGajian}>t-buat</button>
      <button onClick={() => onBukaGajian("gx")}>t-buka</button>
      <button onClick={onPettycash}>t-pc</button>
    </div>
  ),
}));
vi.mock("../components/GajianRecentCard", () => ({
  default: ({ g, onClick }) => (
    <div data-testid={`gajian-${g.id}`} onClick={onClick}>
      {g.tanggal_sabtu}
    </div>
  ),
}));

import { useNavigate } from "@tanstack/react-router";
import { useDashboardStats } from "../hooks";
import DashboardPage from "./DashboardPage";

const BASE = {
  sabtuIni: "2026-07-04",
  gajianMingguIni: null,
  gajianLalu: { id: "g2", tanggal_sabtu: "2026-06-27", total_gaji: 9000000 },
  perluTindakan: [{ key: "baru", kind: "gajian-baru", tanggal: "2026-07-04" }],
  gajianRecent: [],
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

beforeEach(() => vi.clearAllMocks());

describe("DashboardPage", () => {
  it("shows loading state", () => {
    renderPage({ loading: true });
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("has no subtitle under Beranda", () => {
    renderPage();
    expect(screen.queryByText(/Minggu ini/)).toBeNull();
  });

  it("passes the action list and wires its buttons", () => {
    const { navigate } = renderPage();
    expect(screen.getByTestId("tindakan")).toHaveTextContent("1");
    fireEvent.click(screen.getByText("t-buka"));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "gx" } });
    fireEvent.click(screen.getByText("t-pc"));
    expect(navigate).toHaveBeenCalledWith({ to: "/pettycash" });
  });

  it("renders the three summary numbers", () => {
    renderPage();
    expect(screen.getByTestId("stat-Saldo Petty Cash")).toHaveTextContent("Rp300000");
    expect(screen.getByTestId("stat-Total Sisa Kasbon")).toHaveTextContent("Rp150000");
    expect(screen.getByTestId("stat-Total Sisa Kasbon")).toHaveTextContent("2 kasbon belum lunas");
    expect(screen.getByTestId("stat-Gaji Minggu Lalu")).toHaveTextContent("Rp9000000");
    expect(screen.getByTestId("stat-Gaji Minggu Lalu")).toHaveTextContent("Sabtu 2026-06-27");
  });

  it("summary cards open their pages", () => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByTestId("stat-Saldo Petty Cash"));
    expect(navigate).toHaveBeenCalledWith({ to: "/pettycash" });
    fireEvent.click(screen.getByTestId("stat-Total Sisa Kasbon"));
    expect(navigate).toHaveBeenCalledWith({ to: "/kasbon" });
    fireEvent.click(screen.getByTestId("stat-Gaji Minggu Lalu"));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "g2" } });
  });

  it("shows a dash when there is no earlier gajian", () => {
    renderPage({ gajianLalu: null });
    expect(screen.getByTestId("stat-Gaji Minggu Lalu")).toHaveTextContent("— Belum ada gajian");
  });

  it("quick button creates this week's gajian and opens it in one tap", async () => {
    mockBuat.mockResolvedValueOnce("gnew");
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("Buat Gajian Minggu Ini"));
    expect(mockBuat).toHaveBeenCalledWith("2026-07-04");
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "gnew" } }),
    );
  });

  it("Buat in the action list also creates the gajian directly", async () => {
    mockBuat.mockResolvedValueOnce("gnew");
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("t-buat"));
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "gnew" } }),
    );
  });

  it("shows an error when the gajian can't be created", async () => {
    mockBuat.mockRejectedValueOnce(new Error("sudah ada"));
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("Buat Gajian Minggu Ini"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Gajian belum dibuat. sudah ada"),
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it("quick button opens this week's gajian when it exists", () => {
    const { navigate } = renderPage({
      gajianMingguIni: { id: "g1", tanggal_sabtu: "2026-07-04" },
    });
    fireEvent.click(screen.getByText("Buka Gajian Minggu Ini"));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "g1" } });
  });

  it("quick buttons open Petty Cash and Kasbon", () => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("Catat Petty Cash"));
    expect(navigate).toHaveBeenCalledWith({ to: "/pettycash" });
    fireEvent.click(screen.getByText("Catat Kasbon"));
    expect(navigate).toHaveBeenCalledWith({ to: "/kasbon" });
  });

  it("shows empty gajian message when list is empty", () => {
    renderPage();
    expect(screen.getByText("Belum ada data gajian.")).toBeInTheDocument();
  });

  it("opens a recent gajian on click", () => {
    const { navigate } = renderPage({
      gajianRecent: [{ id: "g1", tanggal_sabtu: "2026-07-04", status: "final" }],
    });
    fireEvent.click(screen.getByTestId("gajian-g1"));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian/$id", params: { id: "g1" } });
  });
});
