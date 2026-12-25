import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const share = vi.fn().mockResolvedValue({ method: "share-file" });
vi.mock("../hooks", () => ({
  useFotoCantik: () => ({
    loading: false,
    photos: [
      { kode: "D-1", nama: "G", blob: null },
      { kode: "D-2", nama: "H", blob: null },
    ],
  }),
  sharePhotos: (...a) => share(...a),
}));

import FotoCantikModal from "./FotoCantikModal";

describe("FotoCantikModal", () => {
  it("opens as a shared window titled Kirim Foto that closes with Batal", () => {
    const onClose = vi.fn();
    render(<FotoCantikModal sale={{ buyer_name: "A" }} onClose={onClose} />);
    expect(screen.getByRole("dialog", { name: "Kirim Foto" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("mengirim hanya produk yang dipilih", async () => {
    const onClose = vi.fn();
    render(<FotoCantikModal sale={{ buyer_name: "A" }} onClose={onClose} />);
    fireEvent.click(screen.getByText("D-2"));
    fireEvent.click(screen.getByText(/Bagikan/));
    await vi.waitFor(() => expect(share).toHaveBeenCalled());
    expect(share.mock.calls[0][1].map((p) => p.kode)).toEqual(["D-1"]);
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});

describe("FotoCantikModal — foto gagal di-blob (CORS) tapi url ada", () => {
  it("tetap menampilkan foto via <img src=url>, bukan 'Tidak ada foto'", async () => {
    vi.resetModules();
    vi.doMock("../hooks", () => ({
      useFotoCantik: () => ({
        loading: false,
        photos: [{ kode: "D-3", nama: "I", url: "https://cdn.deera.id/foto.jpg", blob: null }],
      }),
      sharePhotos: (...a) => share(...a),
    }));
    const { default: Modal } = await import("./FotoCantikModal");
    render(<Modal sale={{ buyer_name: "A" }} onClose={vi.fn()} />);
    expect(screen.queryByText("Tidak ada foto")).not.toBeInTheDocument();
    const img = screen.getByAltText("D-3");
    expect(img).toHaveAttribute("src", "https://cdn.deera.id/foto.jpg");
    expect(screen.getByText(/Pratinjau saja/)).toBeInTheDocument();
  });
});
