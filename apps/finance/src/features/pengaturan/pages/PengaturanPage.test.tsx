import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAskConfirm = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => mockAskConfirm }));

const { mockToast, mockConfig, mockSaveConfig } = vi.hoisted(() => ({
  mockToast: { error: vi.fn(), success: vi.fn() },
  mockConfig: { tarif_qc: 1500, tarif_video: 60000 },
  mockSaveConfig: vi.fn().mockResolvedValue(undefined),
}));

const mockNavigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children, title, onBack }) => (
    <div>
      <h1>{title}</h1>
      <button type="button" onClick={onBack}>
        Kembali
      </button>
      {children}
    </div>
  ),
}));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
  inputCls: "",
  labelCls: "",
}));
vi.mock("../utils", () => ({
  DEFAULT_FINANCE_CONFIG: { tarif_qc: 1000, tarif_video: 50000 },
  FINANCE_CONFIG_META: [
    { key: "tarif_qc", label: "Tarif QC", group: "QC" },
    { key: "tarif_video", label: "Video Kreatif / video", group: "Kreatif" },
  ],
}));
vi.mock("../hooks", () => ({
  useFinanceConfig: vi.fn(() => ({ config: mockConfig, loading: false })),
  useSaveFinanceConfig: vi.fn(() => mockSaveConfig),
}));

import * as hooksModule from "../hooks";
import PengaturanPage from "./PengaturanPage";

beforeEach(() => {
  vi.clearAllMocks();
  mockSaveConfig.mockResolvedValue(undefined);
  mockAskConfirm.mockResolvedValue(true);
  vi.mocked(hooksModule.useFinanceConfig).mockReturnValue({
    config: mockConfig as never,
    loading: false,
  } as never);
  vi.mocked(hooksModule.useSaveFinanceConfig).mockReturnValue(mockSaveConfig);
});

describe("PengaturanPage", () => {
  it("renders title", () => {
    render(<PengaturanPage />);
    expect(screen.getByText("Pengaturan Tarif")).toBeInTheDocument();
  });

  it("goes back to Beranda from the back button", () => {
    render(<PengaturanPage />);
    fireEvent.click(screen.getByText("Kembali"));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/" });
  });

  it("shows loading state while config loads", () => {
    vi.mocked(hooksModule.useFinanceConfig).mockReturnValueOnce({
      config: {} as never,
      loading: true,
    } as never);
    render(<PengaturanPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows the tarif error instead of the form when config fails to load", () => {
    const retry = vi.fn();
    vi.mocked(hooksModule.useFinanceConfig).mockReturnValue({
      config: mockConfig as never,
      loading: false,
      failed: true,
      retrying: false,
      retry,
    });
    render(<PengaturanPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Tarif gaji belum terbaca");
    expect(screen.queryByText("Simpan Perubahan")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(retry).toHaveBeenCalled();
  });

  it("renders config fields from FINANCE_CONFIG_META", () => {
    render(<PengaturanPage />);
    expect(screen.getByText("Tarif QC")).toBeInTheDocument();
    expect(screen.getByText(/Video Kreatif/)).toBeInTheDocument();
  });

  it("Simpan Perubahan button is disabled when no dirty fields", () => {
    render(<PengaturanPage />);
    expect(screen.getByText("Simpan Perubahan").closest("button")).toBeDisabled();
  });

  it("calls saveConfig on dirty field submit", async () => {
    render(<PengaturanPage />);
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "2000" } });
    fireEvent.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(mockSaveConfig).toHaveBeenCalledWith(expect.any(String), 2000));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows error toast when saveConfig throws", async () => {
    mockSaveConfig.mockRejectedValueOnce(new Error("server error"));
    render(<PengaturanPage />);
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "2000" } });
    fireEvent.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Tarif belum tersimpan. server error"),
    );
  });

  it("calls saveConfig with default values on reset confirmed", async () => {
    render(<PengaturanPage />);
    fireEvent.click(screen.getByText("Reset Default"));
    await waitFor(() => expect(mockSaveConfig).toHaveBeenCalled());
  });

  it("does not reset when confirm=false", async () => {
    mockAskConfirm.mockResolvedValue(false);
    render(<PengaturanPage />);
    fireEvent.click(screen.getByText("Reset Default"));
    await waitFor(() => expect(mockAskConfirm).toHaveBeenCalled());
    expect(mockSaveConfig).not.toHaveBeenCalled();
  });
});

describe("PengaturanPage — additional branches", () => {
  it("shows error toast when reset throws", async () => {
    mockSaveConfig.mockRejectedValueOnce(new Error("reset fail"));
    render(<PengaturanPage />);
    fireEvent.click(screen.getByText("Reset Default"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Tarif belum di-reset. reset fail"),
    );
  });

  it("fmtRp(0) shown when config value is 0 (Number(val)||0 branch)", async () => {
    vi.mocked(hooksModule.useFinanceConfig).mockReturnValue({
      config: { tarif_qc: 0, tarif_video: 0 } as never,
      loading: false,
    } as never);
    render(<PengaturanPage />);
    await waitFor(() => expect(screen.getAllByText("Rp0").length).toBeGreaterThan(0));
  });

  it("UBAH badge shown for dirty field", async () => {
    render(<PengaturanPage />);
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "9999" } });
    await waitFor(() => expect(screen.getByText("UBAH")).toBeInTheDocument());
  });

  it("val ?? DEFAULT branch: missing key falls back to DEFAULT", async () => {
    vi.mocked(hooksModule.useFinanceConfig).mockReturnValue({
      config: {} as never,
      loading: false,
    } as never);
    render(<PengaturanPage />);
    await waitFor(() => expect(screen.getAllByText("Rp1000").length).toBeGreaterThan(0));
  });
});

describe("PengaturanPage — Number(val)||0 falsy branch in dirtyKeys.map", () => {
  it("saves 0 when dirty field value is '0' (covers || 0 right side)", async () => {
    render(<PengaturanPage />);
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "0" } });
    fireEvent.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(mockSaveConfig).toHaveBeenCalledWith("tarif_qc", 0));
  });
});
