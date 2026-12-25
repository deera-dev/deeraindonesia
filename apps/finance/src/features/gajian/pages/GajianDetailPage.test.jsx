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
vi.mock("../components/GajianLangkah", () => ({
  default: ({ onOpen }) => (
    <div data-testid="GajianLangkah">
      {["Potong", "Jahit", "Tambahan", "Ringkasan"].map((k) => (
        <button key={k} type="button" onClick={() => onOpen(k)}>
          buka {k}
        </button>
      ))}
    </div>
  ),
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

  it("shows the step list first, titled with the period", () => {
    renderPage();
    expect(screen.getByTestId("GajianLangkah")).toBeInTheDocument();
    expect(screen.getByText("Gajian Sabtu 2026-07-04")).toBeInTheDocument();
    expect(screen.queryByTestId("TabPotong")).toBeNull();
  });

  it("opens a team and shows its title, with the period under it", () => {
    renderPage();
    fireEvent.click(screen.getByText("buka Jahit"));
    expect(screen.getByTestId("TabJahit")).toBeInTheDocument();
    expect(screen.getByText("Tim Jahit")).toBeInTheDocument();
    expect(screen.getByTestId("TabRingkasan")).toBeInTheDocument();
  });

  it("back from a team returns to the step list, back again leaves to /gajian", () => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("buka Potong"));
    fireEvent.click(screen.getByText("Kembali"));
    expect(screen.getByTestId("GajianLangkah")).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Kembali"));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian" });
  });

  it("shows Draf for a draft period and Final for a final one", () => {
    renderPage();
    expect(screen.getByText("Draf")).toBeInTheDocument();
  });

  it("shows Final badge when status=final", () => {
    useGajianDetail.mockReturnValueOnce({
      gajian: { id: "g1", tanggal_sabtu: "2026-07-04", status: "final" },
      loading: false,
    });
    renderPage();
    expect(screen.getByText("Final")).toBeInTheDocument();
  });

  it("Ringkasan section shows only one TabRingkasan (no duplicate side panel)", () => {
    renderPage();
    fireEvent.click(screen.getByText("buka Ringkasan"));
    expect(screen.getAllByTestId("TabRingkasan")).toHaveLength(1);
  });

  it("Tambahan section has no side Ringkasan panel", () => {
    renderPage();
    fireEvent.click(screen.getByText("buka Tambahan"));
    expect(screen.getByTestId("TabTambahan")).toBeInTheDocument();
    expect(screen.queryByTestId("TabRingkasan")).not.toBeInTheDocument();
  });
});
