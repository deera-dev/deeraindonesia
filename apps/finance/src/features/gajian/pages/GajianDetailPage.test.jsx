import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: vi.fn(() => vi.fn()),
  useParams: vi.fn(),
}));
vi.mock("../../pengaturan", () => ({
  FinanceConfigError: () => <div data-testid="FinanceConfigError" />,
}));
vi.mock("../../karyawan", () => ({
  useKaryawanAktif: vi.fn(() => ({ karyawan: [], loading: false })),
}));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children, title, headerAction, onBack }) => (
    <div>
      <h1>{title || "Detail Gajian"}</h1>
      <button type="button" onClick={onBack}>
        Kembali
      </button>
      {headerAction}
      {children}
    </div>
  ),
}));
vi.mock("../../../shared/lib/format", () => ({
  fmtTanggalPendek: vi.fn((v) => v || ""),
}));
vi.mock("../utils", () => ({
  TABS: ["Potong", "Jahit", "Finishing", "QC", "Kreatif", "CMT", "Tambahan", "Ringkasan"],
}));

vi.mock("../components/TabPotong", () => ({
  default: ({ gajianId }) => <div data-testid="TabPotong">TabPotong-{gajianId}</div>,
}));
vi.mock("../components/TabJahit", () => ({
  default: ({ gajianId }) => <div data-testid="TabJahit">TabJahit-{gajianId}</div>,
}));
vi.mock("../components/TabFinishing", () => ({
  default: ({ gajianId }) => <div data-testid="TabFinishing">TabFinishing-{gajianId}</div>,
}));
vi.mock("../components/TabQC", () => ({
  default: ({ gajianId }) => <div data-testid="TabQC">TabQC-{gajianId}</div>,
}));
vi.mock("../components/TabKreatif", () => ({
  default: ({ gajianId }) => <div data-testid="TabKreatif">TabKreatif-{gajianId}</div>,
}));
vi.mock("../components/TabCmt", () => ({
  default: ({ gajianId }) => <div data-testid="TabCmt">TabCmt-{gajianId}</div>,
}));
vi.mock("../components/TabTambahan", () => ({
  default: ({ gajianId }) => <div data-testid="TabTambahan">TabTambahan-{gajianId}</div>,
}));
vi.mock("../components/TabRingkasan", () => ({
  default: ({ gajianId }) => <div data-testid="TabRingkasan">TabRingkasan-{gajianId}</div>,
}));

vi.mock("../hooks", () => ({
  useGajianDetail: vi.fn(() => ({
    gajian: { id: "g1", tanggal_sabtu: "2026-07-04", status: "draft" },
    loading: false,
  })),
}));

import { useNavigate, useParams } from "@tanstack/react-router";
import { useGajianDetail } from "../hooks";
import GajianDetailPage from "./GajianDetailPage";

function renderPage(id = "g1") {
  const navigate = vi.fn();
  useNavigate.mockReturnValue(navigate);
  useParams.mockReturnValue({ id });
  render(<GajianDetailPage />);
  return { navigate };
}

beforeEach(() => vi.clearAllMocks());

describe("GajianDetailPage", () => {
  it("shows the tarif error banner slot above the tabs", () => {
    renderPage();
    expect(screen.getByTestId("FinanceConfigError")).toBeInTheDocument();
  });
  it("shows loading when loading=true", () => {
    useGajianDetail.mockReturnValueOnce({ gajian: null, loading: true });
    renderPage();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows not found when gajian=null and not loading", () => {
    useGajianDetail.mockReturnValueOnce({ gajian: null, loading: false });
    renderPage();
    expect(screen.getByText("Periode tidak ditemukan.")).toBeInTheDocument();
  });

  it("renders tab buttons", () => {
    renderPage();
    expect(screen.getByText("Potong")).toBeInTheDocument();
    expect(screen.getByText("Jahit")).toBeInTheDocument();
    expect(screen.getByText("Ringkasan")).toBeInTheDocument();
  });

  it("renders TabPotong by default", () => {
    renderPage();
    expect(screen.getByTestId("TabPotong")).toBeInTheDocument();
  });

  it("switches to TabJahit when Jahit tab clicked", () => {
    renderPage();
    fireEvent.click(screen.getByText("Jahit"));
    expect(screen.getByTestId("TabJahit")).toBeInTheDocument();
  });

  it("shows status badge", () => {
    renderPage();
    expect(screen.getByText("draft")).toBeInTheDocument();
  });

  it("navigates back to /gajian from the header back button", () => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("Kembali"));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian" });
  });

  it("shows final badge when status=final", () => {
    useGajianDetail.mockReturnValueOnce({
      gajian: { id: "g1", tanggal_sabtu: "2026-07-04", status: "final" },
      loading: false,
    });
    renderPage();
    expect(screen.getByText("final")).toBeInTheDocument();
  });

  it("renders a persistent TabRingkasan panel alongside the active team tab (default Potong)", () => {
    renderPage();
    expect(screen.getByTestId("TabPotong")).toBeInTheDocument();
    expect(screen.getByTestId("TabRingkasan")).toBeInTheDocument();
  });

  it("keeps the persistent panel visible after switching to another team tab", () => {
    renderPage();
    fireEvent.click(screen.getByText("Jahit"));
    expect(screen.getByTestId("TabJahit")).toBeInTheDocument();
    expect(screen.getByTestId("TabRingkasan")).toBeInTheDocument();
  });

  it("renders only ONE TabRingkasan instance when the Ringkasan tab itself is active (no duplicate side panel)", () => {
    renderPage();
    fireEvent.click(screen.getByText("Ringkasan"));
    expect(screen.getAllByTestId("TabRingkasan")).toHaveLength(1);
  });

  it("tab Tambahan: render form Tambahan dan TIDAK ada panel samping dobel", () => {
    render(<GajianDetailPage />);
    fireEvent.click(screen.getByText("Tambahan"));
    expect(screen.getByTestId("TabTambahan")).toBeInTheDocument();
    expect(screen.queryByTestId("TabRingkasan")).not.toBeInTheDocument();
  });
});
