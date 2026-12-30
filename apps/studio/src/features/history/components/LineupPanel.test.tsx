import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
const mockConfirm = vi.hoisted(() => vi.fn());
const mockStart = vi.hoisted(() => vi.fn());
const saved = vi.hoisted(() => ({
  colors: [] as string[],
  photos: {} as Record<string, string>,
  loading: false,
}));
const lineup = vi.hoisted(() => ({ state: { status: "idle" } }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../../../shared/components/ui/ImageUploadField", () => ({
  ImageUploadField: ({ label, value, onChange }) => (
    <button type="button" onClick={() => onChange(`https://img/${label}.jpg`)}>
      {value ? `Ganti ${label}` : `Upload ${label}`}
    </button>
  ),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<typeof import("../utils")>("../utils");
  return {
    ...utils,
    useLineupColors: (set) => ({
      saved: utils.lineupDraft(set, saved.colors, new Map(Object.entries(saved.photos))),
      productColors: saved.colors,
      photoOf: (warna) => saved.photos[warna] ?? null,
      loading: saved.loading,
    }),
    useLineupGeneration: () => ({ state: lineup.state, start: mockStart, starting: false }),
  };
});

import { LineupPanel } from "./LineupPanel";

const set = {
  id: "s1",
  lineup_color_refs: [
    { warna: "HITAM", image: "https://img/h.jpg" },
    { warna: "NAVY", image: "https://img/n.jpg" },
  ],
  lineup_color_order: ["NAVY", "HITAM"],
};

function renderPanel(props = {}) {
  const onClose = vi.fn();
  render(<LineupPanel set={set as never} onClose={onClose} {...props} />);
  return { onClose };
}

beforeEach(() => {
  vi.clearAllMocks();
  lineup.state = { status: "idle" };
  Object.assign(saved, { colors: [], photos: {}, loading: false });
});

describe("LineupPanel", () => {
  it("starts from the saved colours in their saved order", () => {
    renderPanel();
    const labels = screen.getAllByRole("button", { name: /^Ganti/ }).map((b) => b.textContent);
    expect(labels).toEqual(["Ganti NAVY", "Ganti HITAM"]);
    expect(screen.getByRole("button", { name: "Buat Seri Warna" })).toBeEnabled();
  });

  it("adds product colours that already have a photo, also when they load later", () => {
    saved.loading = true;
    const panel = () => <LineupPanel set={set as never} onClose={vi.fn()} />;
    const { rerender } = render(panel());
    expect(screen.getByText("Lagi nyari foto warna yang udah ada.")).toBeInTheDocument();
    Object.assign(saved, {
      loading: false,
      colors: ["NAVY", "MAROON", "SAGE"],
      photos: { NAVY: "https://img/other.jpg", MAROON: "https://img/m.jpg" },
    });
    rerender(panel());
    const labels = screen.getAllByRole("button", { name: /^Ganti/ }).map((b) => b.textContent);
    expect(labels).toEqual(["Ganti NAVY", "Ganti HITAM", "Ganti MAROON"]);
    fireEvent.click(screen.getByRole("button", { name: "Tambah SAGE" }));
    expect(screen.getByRole("button", { name: "Upload SAGE" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus MAROON" }));
    rerender(panel());
    expect(screen.queryByRole("button", { name: "Ganti MAROON" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tambah MAROON" }));
    expect(screen.getByRole("button", { name: "Ganti MAROON" })).toBeInTheDocument();
  });

  it("adds a colour that needs a photo first, and blocks duplicates", () => {
    renderPanel();
    fireEvent.change(screen.getByLabelText("Tambah warna"), { target: { value: "maroon" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(screen.getByRole("button", { name: "Upload MAROON" })).toBeInTheDocument();
    expect(screen.getByText("Upload foto untuk setiap warna.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Seri Warna" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Upload MAROON" }));
    expect(screen.getByRole("button", { name: "Buat Seri Warna" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Tambah warna"), { target: { value: "Navy" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(mockToast.error).toHaveBeenCalledWith("Warna NAVY sudah ada.");
  });

  it("reorders and removes colours", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Geser HITAM ke kiri" }));
    const labels = screen.getAllByRole("button", { name: /^Ganti/ }).map((b) => b.textContent);
    expect(labels).toEqual(["Ganti HITAM", "Ganti NAVY"]);
    fireEvent.click(screen.getByRole("button", { name: "Hapus NAVY" }));
    expect(screen.getByText("Tambahkan minimal 2 warna.")).toBeInTheDocument();
  });

  it("offers three styles and starts with Potret", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    renderPanel();
    const styles = within(screen.getByLabelText("Gaya")).getAllByRole("option");
    expect(styles.map((o) => o.textContent)).toEqual(["Potret", "Berjejer", "Digantung"]);
    expect(screen.getByText("Urutan di foto: atas ke bawah.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Buat Seri Warna" }));
    await waitFor(() =>
      expect(mockStart).toHaveBeenCalledWith(expect.objectContaining({ style: "vertical" })),
    );
    fireEvent.change(screen.getByLabelText("Gaya"), { target: { value: "hanger" } });
    expect(screen.getByText("Urutan di foto: kiri ke kanan.")).toBeInTheDocument();
  });

  it("asks about the cost, then starts with the chosen style", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    renderPanel();
    fireEvent.change(screen.getByLabelText("Gaya"), { target: { value: "fanned" } });
    fireEvent.change(screen.getByLabelText("Catatan gaya (opsional, bahasa Inggris)"), {
      target: { value: "soft light" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buat Seri Warna" }));
    await waitFor(() =>
      expect(mockStart).toHaveBeenCalledWith({
        colors: [
          { warna: "NAVY", image: "https://img/n.jpg" },
          { warna: "HITAM", image: "https://img/h.jpg" },
        ],
        style: "fanned",
        styleNote: "soft light",
      }),
    );
    expect(mockConfirm.mock.calls[0][0].title).toBe("Buat Seri Warna dari 2 warna?");
  });

  it("does nothing when the cost question is cancelled", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Buat Seri Warna" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockStart).not.toHaveBeenCalled();
  });

  it("shows the start error", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockStart.mockRejectedValueOnce(new Error("Seri Warna gagal dimulai. Coba lagi."));
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Buat Seri Warna" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Seri Warna gagal dimulai. Coba lagi."),
    );
  });

  it("shows progress, failure and the finished lineup", () => {
    lineup.state = { status: "processing", requestId: "r1", style: "hanger" } as never;
    const { unmount } = render(<LineupPanel set={set as never} onClose={vi.fn()} />);
    expect(screen.getByText(/Membuat Seri Warna/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Seri Warna" })).toBeDisabled();
    unmount();
    lineup.state = { status: "failed", error: "Saldo habis." } as never;
    const second = render(<LineupPanel set={set as never} onClose={vi.fn()} />);
    expect(screen.getByText("Seri Warna gagal dibuat. Saldo habis.")).toBeInTheDocument();
    second.unmount();
    lineup.state = { status: "completed", imageUrl: "https://img/l.png" } as never;
    renderPanel();
    expect(screen.getByAltText("Hasil Seri Warna")).toHaveAttribute("src", "https://img/l.png");
    expect(screen.getByRole("button", { name: "Buat Ulang Seri Warna" })).toBeEnabled();
  });

  it("closes", () => {
    const { onClose } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Tutup Seri Warna" }));
    expect(onClose).toHaveBeenCalled();
  });
});
