import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: vi.fn(() => vi.fn()),
  useParams: vi.fn(),
  useSearch: vi.fn(() => ({})),
  useRouter: vi.fn(),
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
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtTanggalPendek: vi.fn((v) => v || ""),
}));
vi.mock("../components/GajianLangkah", () => ({
  default: ({ onOpen, onAdd }) => (
    <div data-testid="GajianLangkah">
      {["Potong", "Jahit", "Cek"].map((k) => (
        <button key={k} type="button" onClick={() => onOpen(k)}>
          buka {k}
        </button>
      ))}
      {onAdd && (
        <>
          {["QC", "Jahit", "CMT"].map((k) => (
            <button key={k} type="button" onClick={() => onAdd(k)}>
              tambah {k}
            </button>
          ))}
        </>
      )}
    </div>
  ),
}));
vi.mock("../components/TimQuickForm", () => ({
  default: ({ tim, onClose }) => (
    <div data-testid="TimQuickForm">
      form {tim}
      <button type="button" onClick={onClose}>
        tutup form
      </button>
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
vi.mock("../components/CekKunci", () => ({
  default: ({ gajianId }) => <div data-testid="CekKunci">CekKunci-{gajianId}</div>,
}));
vi.mock("../components/RingkasanTotals", () => ({
  RingkasanPanel: ({ gajianId }) => <div data-testid="RingkasanPanel">panel-{gajianId}</div>,
}));

vi.mock("../hooks", () => ({
  useGajianDetail: vi.fn(() => ({
    gajian: { id: "g1", tanggal_sabtu: "2026-07-04", status: "draft" },
    loading: false,
  })),
}));

import { useNavigate, useParams, useRouter, useSearch } from "@tanstack/react-router";
import { useGajianDetail } from "../hooks";
import GajianDetailPage from "./GajianDetailPage";

function renderPage(id = "g1", search = {}) {
  const navigate = vi.fn();
  const back = vi.fn();
  vi.mocked(useNavigate).mockReturnValue(navigate);
  vi.mocked(useParams).mockReturnValue({ id });
  vi.mocked(useSearch).mockReturnValue(search);
  vi.mocked(useRouter).mockReturnValue({ history: { back } } as never);
  const view = render(<GajianDetailPage />);
  return { navigate, back, view };
}

beforeEach(() => vi.clearAllMocks());

describe("GajianDetailPage", () => {
  it("shows the tarif error banner slot above the tabs", () => {
    renderPage();
    expect(screen.getByTestId("FinanceConfigError")).toBeInTheDocument();
  });
  it("shows loading when loading=true", () => {
    vi.mocked(useGajianDetail).mockReturnValueOnce({ gajian: null, loading: true });
    renderPage();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows not found when gajian=null and not loading", () => {
    vi.mocked(useGajianDetail).mockReturnValueOnce({ gajian: null, loading: false });
    renderPage();
    expect(screen.getByText("Periode tidak ditemukan.")).toBeInTheDocument();
  });

  it("shows the step list first, titled with the period", () => {
    renderPage();
    expect(screen.getByTestId("GajianLangkah")).toBeInTheDocument();
    expect(screen.getByText("Gajian 2026-07-04")).toBeInTheDocument();
    expect(screen.queryByTestId("TabPotong")).toBeNull();
  });

  it("opening a team puts it in the address so the phone back button returns to the steps", () => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("buka Jahit"));
    expect(navigate).toHaveBeenCalledWith({
      to: "/gajian/$id",
      params: { id: "g1" },
      search: { bagian: "Jahit" },
    });
  });

  it("shows the team from the address, with its title and the period under it", () => {
    renderPage("g1", { bagian: "Jahit" });
    expect(screen.getByTestId("TabJahit")).toBeInTheDocument();
    expect(screen.getByText("Tim Jahit")).toBeInTheDocument();
    expect(screen.getByTestId("RingkasanPanel")).toBeInTheDocument();
  });

  it("ignores an unknown section in the address", () => {
    renderPage("g1", { bagian: "Lain" });
    expect(screen.getByTestId("GajianLangkah")).toBeInTheDocument();
  });

  it("back from a team opened here goes one step back in history", () => {
    const { navigate, back, view } = renderPage();
    fireEvent.click(screen.getByText("buka Potong"));
    vi.mocked(useSearch).mockReturnValue({ bagian: "Potong" });
    view.rerender(<GajianDetailPage />);
    fireEvent.click(screen.getByText("Kembali"));
    expect(back).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("back from a team opened by link replaces the address with the step list", () => {
    const { navigate, back } = renderPage("g1", { bagian: "Potong" });
    fireEvent.click(screen.getByText("Kembali"));
    expect(back).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith({
      to: "/gajian/$id",
      params: { id: "g1" },
      search: {},
      replace: true,
    });
  });

  it("back from the step list leaves to /gajian", () => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("Kembali"));
    expect(navigate).toHaveBeenCalledWith({ to: "/gajian" });
  });

  it("shows Draf for a draft period and Final for a final one", () => {
    renderPage();
    expect(screen.getByText("Draf")).toBeInTheDocument();
  });

  it("shows Final badge when status=final", () => {
    vi.mocked(useGajianDetail).mockReturnValueOnce({
      gajian: { id: "g1", tanggal_sabtu: "2026-07-04", status: "final" },
      loading: false,
    });
    renderPage();
    expect(screen.getByText("Final")).toBeInTheDocument();
  });

  it.each(["Cek", "Tambahan", "Ringkasan"])(
    "address %s opens Cek dan kunci, without the totals a second time beside it",
    (bagian) => {
      renderPage("g1", { bagian });
      expect(screen.getByTestId("CekKunci")).toBeInTheDocument();
      expect(screen.getByText("Cek dan kunci")).toBeInTheDocument();
      expect(screen.queryByTestId("RingkasanPanel")).not.toBeInTheDocument();
    },
  );

  it.each(["Jahit", "CMT"])("+ on %s opens its list, where the deposits are", (tim) => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText(`tambah ${tim}`));
    expect(screen.queryByTestId("TimQuickForm")).toBeNull();
    expect(navigate).toHaveBeenCalledWith({
      to: "/gajian/$id",
      params: { id: "g1" },
      search: { bagian: tim },
    });
  });

  it("opens a team's form over the step list from the + button", () => {
    const { navigate } = renderPage();
    fireEvent.click(screen.getByText("tambah QC"));
    expect(screen.getByText("form QC")).toBeInTheDocument();
    expect(screen.getByTestId("GajianLangkah")).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("tutup form"));
    expect(screen.queryByTestId("TimQuickForm")).toBeNull();
  });

  it("has no + button on a final period", () => {
    vi.mocked(useGajianDetail).mockReturnValueOnce({
      gajian: { id: "g1", tanggal_sabtu: "2026-07-04", status: "final" },
      loading: false,
    });
    renderPage();
    expect(screen.queryByText("tambah QC")).toBeNull();
  });
});
