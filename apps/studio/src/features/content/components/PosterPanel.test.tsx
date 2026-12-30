import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPoster = vi.fn();
const mockSuggest = vi.fn();
const mockSuggestBottom = vi.fn();
let colors = ["HITAM", "NAVY"];
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    usePosterColors: () => colors,
    useCreatePoster: () => ({ createPoster: mockPoster, creating: false }),
    useSuggestHeadline: () => ({ suggest: mockSuggest, suggesting: false }),
    useSuggestBottomCaption: () => ({ suggestBottom: mockSuggestBottom, suggestingBottom: false }),
  };
});

import { PosterPanel } from "./PosterPanel";

function renderPanel(props = {}) {
  const onUse = vi.fn();
  render(
    <PosterPanel
      photoUrl="https://img/a.jpg"
      product={{ kode: "D-01-OSK", image: null, detail: [], warna_images: null }}
      theme="promo"
      notes="Lebaran"
      onUse={onUse}
      onClose={vi.fn()}
      {...props}
    />,
  );
  return { onUse };
}

beforeEach(() => {
  vi.clearAllMocks();
  colors = ["HITAM", "NAVY"];
});

describe("PosterPanel", () => {
  it("needs a headline before rendering", () => {
    renderPanel();
    expect(screen.getByRole("button", { name: "Buat Poster" })).toBeDisabled();
    expect(screen.getByText("Tulis minimal 1 baris judul dulu.")).toBeInTheDocument();
  });

  it("sends the poster and lets the user use it", async () => {
    mockPoster.mockResolvedValueOnce({ url: "https://img/poster.png" });
    const { onUse } = renderPanel();
    fireEvent.change(screen.getByLabelText("Judul baris 2"), { target: { value: "Langkah" } });
    fireEvent.click(screen.getByLabelText("Tampilkan kode produk"));
    fireEvent.click(screen.getByRole("button", { name: "Buat Poster" }));
    expect(screen.getByAltText("Foto yang dipakai")).toHaveAttribute("src", "https://img/a.jpg");
    await waitFor(() => expect(screen.getByAltText("Pratinjau poster")).toBeInTheDocument());
    expect(screen.getByText(/Belum kepakai sampai kamu tap Pakai Foto/)).toBeInTheDocument();
    expect(onUse).not.toHaveBeenCalled();
    expect(mockPoster).toHaveBeenCalledWith({
      photoUrl: "https://img/a.jpg",
      headline: [{ text: "Langkah", script: true }],
      subtitle: undefined,
      productCode: undefined,
      colors: ["HITAM", "NAVY"],
      bottomCaption: undefined,
    });
    expect(screen.getByRole("button", { name: "Buat Ulang" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pakai Foto" }));
    expect(onUse).toHaveBeenCalledWith("https://img/poster.png");
  });

  it("hides the colour option when the product has none", () => {
    colors = [];
    renderPanel();
    expect(screen.queryByText(/Tampilkan pilihan warna/)).not.toBeInTheDocument();
  });

  it("shows the server error", async () => {
    mockPoster.mockRejectedValueOnce(new Error("Poster gagal disimpan. Coba lagi."));
    renderPanel();
    fireEvent.change(screen.getByLabelText("Judul baris 1"), { target: { value: "Anggun" } });
    fireEvent.click(screen.getByRole("button", { name: "Buat Poster" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Poster gagal disimpan. Coba lagi."),
    );
  });
});

describe("PosterPanel AI suggestion", () => {
  it("fills the fields from the AI suggestion", async () => {
    mockSuggest.mockResolvedValueOnce({
      headline: [{ text: "Anggun di", script: false }],
      subtitle: "Koleksi Lebaran",
      bottomCaption: "Untuk hari yang tenang.",
    });
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Saran Judul dari AI" }));
    await waitFor(() => expect(screen.getByLabelText("Judul baris 1")).toHaveValue("Anggun di"));
    expect(mockSuggest).toHaveBeenCalledWith({
      productKode: "D-01-OSK",
      theme: "promo",
      extraNotes: "Lebaran",
    });
    expect(screen.getByLabelText("Judul baris 2")).toHaveValue("");
    expect(screen.getByLabelText("Subjudul (opsional)")).toHaveValue("Koleksi Lebaran");
    expect(screen.getByLabelText("Teks bawah (opsional)")).toHaveValue("Untuk hari yang tenang.");
  });

  it("shows the AI error", async () => {
    mockSuggest.mockRejectedValueOnce(new Error("Saran judul gagal dibuat. Coba lagi."));
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Saran Judul dari AI" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Saran judul gagal dibuat. Coba lagi."),
    );
  });
});

describe("PosterPanel bottom caption from AI", () => {
  it("replaces only the bottom text, using the current headline", async () => {
    mockSuggestBottom.mockResolvedValueOnce({ bottomCaption: "Pelan, dan penuh makna." });
    renderPanel();
    fireEvent.change(screen.getByLabelText("Judul baris 1"), { target: { value: "Anggun" } });
    fireEvent.change(screen.getByLabelText("Judul baris 3"), { target: { value: "di Langkah" } });
    fireEvent.click(screen.getByRole("button", { name: "Ganti dari AI" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Teks bawah (opsional)")).toHaveValue("Pelan, dan penuh makna."),
    );
    expect(mockSuggestBottom).toHaveBeenCalledWith({
      productKode: "D-01-OSK",
      theme: "promo",
      extraNotes: "Lebaran",
      headlineText: "Anggun di Langkah",
    });
    expect(screen.getByLabelText("Judul baris 1")).toHaveValue("Anggun");
  });

  it("shows the AI error", async () => {
    mockSuggestBottom.mockRejectedValueOnce(new Error("Teks bawah gagal dibuat. Coba lagi."));
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Ganti dari AI" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Teks bawah gagal dibuat. Coba lagi."),
    );
  });
});
