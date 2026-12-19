import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockPoster = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual("../utils");
  return { ...utils, useCreatePoster: () => ({ createPoster: mockPoster, creating: false }) };
});

import { PosterPanel } from "./PosterPanel";

function renderPanel(props = {}) {
  const onUse = vi.fn();
  render(
    <PosterPanel
      photoUrl="https://img/a.jpg"
      productKode="D-01-OSK"
      colors={["HITAM", "NAVY"]}
      onUse={onUse}
      onClose={vi.fn()}
      {...props}
    />,
  );
  return { onUse };
}

beforeEach(() => vi.clearAllMocks());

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
    await waitFor(() => expect(screen.getByAltText("Pratinjau poster")).toBeInTheDocument());
    expect(mockPoster).toHaveBeenCalledWith({
      photoUrl: "https://img/a.jpg",
      headline: [{ text: "Langkah", script: true }],
      subtitle: undefined,
      productCode: undefined,
      colors: ["HITAM", "NAVY"],
      bottomCaption: undefined,
    });
    expect(screen.getByRole("button", { name: "Buat Ulang Poster" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pakai sebagai Foto" }));
    expect(onUse).toHaveBeenCalledWith("https://img/poster.png");
  });

  it("hides the colour option when the product has none", () => {
    renderPanel({ colors: [] });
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
