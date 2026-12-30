import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { navy, source, target } from "../testData";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
const mockReuse = vi.fn();
const mockSources = vi.fn();
const mockTargets = vi.fn();
vi.mock("../hooks", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useReuseSources: (...args: unknown[]) => mockSources(...args),
  useReuseTargets: (...args: unknown[]) => mockTargets(...args),
  useReusePhotos: () => ({ reuse: mockReuse, reusing: false, printing: null }),
}));

import { ReuseCard } from "./ReuseCard";
import { ReuseForOtherCode } from "./ReuseForOtherCode";

const other = { ...source, id: "s2", kode: "D-90-JTB", twin: false };
const sources = (list: unknown[]) =>
  mockSources.mockReturnValue({
    target,
    sources: list,
    ready: true,
    searching: false,
    error: null,
  });
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  mockReuse.mockResolvedValue({ setId: "new", failedPrints: 0 });
});

describe("ReuseCard", () => {
  it("shows nothing when the server can't answer or has no photos", () => {
    mockSources.mockReturnValue({ target: null, sources: [], ready: false, error: new Error("x") });
    const { container, rerender } = render(<ReuseCard kode="D-133-JTB" />);
    expect(container).toBeEmptyDOMElement();
    sources([]);
    rerender(<ReuseCard kode="D-133-JTB" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("goes from the one likely twin straight to the colours and uses its photos", async () => {
    sources([source, other]);
    render(<ReuseCard kode="D-133-JTB" />);
    expect(screen.getByText("D-132-JTB?")).toBeInTheDocument();
    tap("Pakai");
    expect(screen.getByText("Buat D-133-JTB, Midi Jumbo jadi Gamis")).toBeInTheDocument();
    expect(screen.getByLabelText("Ukuran di kolase")).toHaveValue("Gamis");
    await act(async () => tap("Pakai 4 foto, gratis"));
    expect(mockReuse).toHaveBeenCalledWith({
      sourceId: "s1",
      kode: "D-133-JTB",
      picks: [
        { key: "main", warna: "HITAM" },
        { key: "seri:MARUN", warna: "MARUN" },
      ],
      prints: ["c1"],
      size: "Gamis",
    });
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/hasil-foto/$setId",
      params: { setId: "new" },
    });
  });

  it("lets the person choose by photo when no code looks like the twin", () => {
    sources([other]);
    render(<ReuseCard kode="D-133-JTB" />);
    tap("Pakai foto dari kode lain");
    tap(/D-90-JTB/);
    expect(screen.getByRole("dialog", { name: "Foto D-90-JTB" })).toBeInTheDocument();
    tap("Ganti kode");
    expect(screen.getByText("Yang terakhir dibikin")).toBeInTheDocument();
  });

  it("leaves out a colour the code doesn't have until the person names it", async () => {
    sources([{ ...source, colors: [...source.colors.slice(0, 1), navy] }]);
    render(<ReuseCard kode="D-133-JTB" />);
    tap("Pakai");
    expect(screen.getByText(/NAVY nggak ada di D-133-JTB/)).toBeInTheDocument();
    expect(screen.getByText(/Belum ada fotonya: MARUN/)).toBeInTheDocument();
    expect(screen.getByText("Cek dulu warnanya ada di kode ini")).toBeInTheDocument();
    expect(screen.queryByLabelText("Ukuran di kolase")).not.toBeInTheDocument();
    tap("Pilih warna foto NAVY");
    tap("MARUN");
    expect(screen.getByText("NAVY di D-132-JTB")).toBeInTheDocument();
    await act(async () => tap("Pakai 3 foto, gratis"));
    expect(mockReuse.mock.calls[0]?.[0]).toMatchObject({
      picks: [
        { key: "main", warna: "HITAM" },
        { key: "seri:NAVY", warna: "MARUN" },
      ],
      prints: ["c1"],
    });
  });

  it("can't start without a colour and can leave the collage out", async () => {
    sources([source]);
    render(<ReuseCard kode="D-133-JTB" />);
    tap("Pakai");
    tap("Jangan pakai");
    tap("Ganti warna foto MARUN");
    tap("Nggak dipakai");
    await act(async () => tap("Pakai 2 foto, gratis"));
    expect(mockReuse.mock.calls[0]?.[0]).toMatchObject({ prints: [] });
    tap("Pakai");
    tap("Ganti warna foto MARUN");
    tap("Nggak dipakai");
    tap("Ganti warna foto Hitam");
    tap("Nggak dipakai");
    expect(screen.getByRole("button", { name: "Pakai 0 foto, gratis" })).toBeDisabled();
  });

  it("says when a collage failed and stays open when the copy failed", async () => {
    sources([source]);
    render(<ReuseCard kode="D-133-JTB" />);
    tap("Pakai");
    mockReuse.mockRejectedValueOnce(new Error("Fotonya gagal disalin. Coba lagi."));
    await act(async () => tap("Pakai 4 foto, gratis"));
    expect(mockToast.error).toHaveBeenCalledWith("Fotonya gagal disalin. Coba lagi.");
    expect(mockNavigate).not.toHaveBeenCalled();
    mockReuse.mockResolvedValueOnce({ setId: "new", failedPrints: 1 });
    await act(async () => tap("Pakai 4 foto, gratis"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenLastCalledWith(
        "1 kolase gagal dibikin. Bikin lagi dari tab Kolase.",
      ),
    );
  });
});

describe("ReuseForOtherCode", () => {
  it("shows nothing for a set that can't be shared", () => {
    mockTargets.mockReturnValue({ source: null, products: [], searching: false, error: null });
    const { container } = render(<ReuseForOtherCode setId="s1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("gives the photos to a chosen code and says when it already has some", () => {
    mockTargets.mockReturnValue({
      source,
      products: [{ ...target, twin: true, hasPhotos: true }],
      searching: false,
      error: null,
    });
    render(<ReuseForOtherCode setId="s1" />);
    tap("Pakai foto ini buat kode lain");
    tap(/D-133-JTB/);
    expect(screen.getByText(/D-133-JTB udah punya hasil foto/)).toBeInTheDocument();
  });
});
