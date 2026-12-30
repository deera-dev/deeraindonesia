import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockUpload = vi.hoisted(() => vi.fn());
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: mockUpload,
  friendlyMediaErrorMessage: () => "Upload gagal.",
}));
vi.mock("../hooks", async () => vi.importActual<Record<string, unknown>>("../utils"));

import { PhotoBoard } from "./PhotoBoard";
import { fakeApi } from "./testApi";

const product = { kode: "D-118", warna: ["HITAM", "MAROON", "NAVY"], image: "a.jpg" };
const image = (name: string) => new File(["x"], name, { type: "image/jpeg" });
const main = { productKode: "D-118", productWarna: "HITAM" };

beforeEach(() => {
  vi.clearAllMocks();
  mockUpload.mockImplementation(async (file: File) => ({ url: `https://img/${file.name}` }));
});

describe("PhotoBoard", () => {
  it("starts with the main colour only and adds another one when it is picked", async () => {
    const api = fakeApi(main, product as never);
    const { rerender } = render(<PhotoBoard api={api as never} />);
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.queryByText("NAVY")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tambah warna" }));
    fireEvent.click(screen.getByRole("button", { name: "NAVY" }));
    expect(api.addSeri).toHaveBeenCalledWith("NAVY");

    const chosen = fakeApi(
      { ...main, seriEntries: [{ warna: "NAVY", image: null }] },
      product as never,
    );
    rerender(<PhotoBoard api={chosen as never} />);
    expect(screen.queryByRole("button", { name: "NAVY" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "MAROON" })).toBeInTheDocument();
    expect(screen.getByText("Belum ada foto, dilewatin.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Foto Depan NAVY"), {
      target: { files: [image("navy.jpg")] },
    });
    await waitFor(() =>
      expect(chosen.setSeriImage).toHaveBeenCalledWith("NAVY", "https://img/navy.jpg"),
    );
    expect(screen.queryByLabelText("Foto Belakang NAVY")).not.toBeInTheDocument();
  });

  it("puts two files dropped on the main row in front and back", async () => {
    const api = fakeApi(main, product as never);
    render(<PhotoBoard api={api as never} />);
    fireEvent.drop(screen.getByText("HITAM"), {
      dataTransfer: { files: [image("f.jpg"), image("b.jpg")] },
    });
    await waitFor(() => expect(api.setImage).toHaveBeenCalledWith("front", "https://img/f.jpg"));
    expect(api.setImage).toHaveBeenCalledWith("back", "https://img/b.jpg");
  });

  it("clears a colour's photo or takes the colour out", () => {
    const api = fakeApi(
      { ...main, seriEntries: [{ warna: "NAVY", image: "n" }] },
      product as never,
    );
    render(<PhotoBoard api={api as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus foto Depan NAVY" }));
    expect(api.setSeriImage).toHaveBeenCalledWith("NAVY", null);
    fireEvent.click(screen.getByRole("button", { name: "Hapus warna NAVY" }));
    expect(api.removeSeri).toHaveBeenCalledWith("NAVY");
  });

  it("changes the main colour from chips", () => {
    const api = fakeApi(main, product as never);
    render(<PhotoBoard api={api as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Ganti warna utama" }));
    fireEvent.click(screen.getByRole("button", { name: "MAROON" }));
    expect(api.pickMainWarna).toHaveBeenCalledWith("MAROON");
  });

  it("takes a typed colour name when the product has no colour list", () => {
    const api = fakeApi({}, null);
    render(<PhotoBoard api={api as never} />);
    fireEvent.change(screen.getByLabelText("Warna foto utama"), { target: { value: "MERAH" } });
    expect(api.setProductWarna).toHaveBeenCalledWith("MERAH");
  });

  it("adds, uploads and removes a typed colour, and blocks duplicates", async () => {
    const api = fakeApi(
      { ...main, seriEntries: [{ warna: "KHAKI", image: null }] },
      product as never,
    );
    render(<PhotoBoard api={api as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah warna" }));
    fireEvent.click(screen.getByRole("button", { name: "Warna lain" }));
    const input = screen.getByLabelText("Nama warna seri");
    for (const taken of ["khaki", "maroon", "Hitam"]) {
      fireEvent.change(input, { target: { value: taken } });
      expect(screen.getByRole("button", { name: "Tambah" })).toBeDisabled();
    }
    fireEvent.change(input, { target: { value: "Olive" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(api.addSeri).toHaveBeenCalledWith("Olive");
    fireEvent.change(screen.getByLabelText("Foto Depan KHAKI"), {
      target: { files: [image("k.jpg")] },
    });
    await waitFor(() =>
      expect(api.setSeriImage).toHaveBeenCalledWith("KHAKI", "https://img/k.jpg"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Hapus warna KHAKI" }));
    expect(api.removeSeri).toHaveBeenCalledWith("KHAKI");
  });

  it("adds no more colours once six are chosen", () => {
    const warna = ["HITAM", ...Array.from({ length: 7 }, (_, i) => `W${i}`)];
    const seriEntries = Array.from({ length: 6 }, (_, i) => ({ warna: `W${i}`, image: "x" }));
    render(
      <PhotoBoard
        api={fakeApi({ ...main, seriEntries }, { ...product, warna } as never) as never}
      />,
    );
    expect(screen.getByRole("button", { name: "Tambah warna" })).toBeDisabled();
    expect(screen.getByText(/Udah penuh, maksimal 6/)).toBeInTheDocument();
  });

  it("lets a sample without a colour list type its other colours", () => {
    const api = fakeApi({}, null);
    render(<PhotoBoard api={api as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Warna lain" }));
    fireEvent.change(screen.getByLabelText("Nama warna seri"), { target: { value: "Olive" } });
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(api.addSeri).toHaveBeenCalledWith("Olive");
  });

  it("says which name the catalog gives the main photo, before and after choosing", () => {
    const { rerender } = render(<PhotoBoard api={fakeApi(main, product as never) as never} />);
    expect(screen.queryByText(/Awas salah warna/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ganti warna utama" }));
    expect(screen.getByText(/selalu dikasih nama HITAM/)).toBeInTheDocument();
    const navy = fakeApi({ ...main, productWarna: "NAVY" }, product as never);
    rerender(<PhotoBoard api={navy as never} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "pembeli lihat foto NAVY dengan nama HITAM",
    );
  });

  it("locks changing and removing colours while a photo uploads, and tells the page", async () => {
    let finish: (v: { url: string }) => void = () => {};
    mockUpload.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const onUploading = vi.fn();
    const api = fakeApi(
      { ...main, seriEntries: [{ warna: "KHAKI", image: null }] },
      product as never,
    );
    render(<PhotoBoard api={api as never} onUploading={onUploading} />);
    fireEvent.change(screen.getByLabelText("Foto Depan KHAKI"), {
      target: { files: [image("k.jpg")] },
    });
    expect(onUploading).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("button", { name: "Hapus warna KHAKI" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Ganti warna utama" })).toBeDisabled();
    finish({ url: "k" });
    await waitFor(() => expect(onUploading).toHaveBeenLastCalledWith(false));
    expect(screen.getByRole("button", { name: "Hapus warna KHAKI" })).toBeEnabled();
  });

  it("says that a colour still has its back photo", () => {
    const seriEntries = [{ warna: "NAVY", image: "n", back: "nb" }];
    render(<PhotoBoard api={fakeApi({ ...main, seriEntries }, product as never) as never} />);
    expect(screen.getByText(/Foto belakangnya disimpan/)).toBeInTheDocument();
  });

  it("shows the detail boxes right away, above the other colours and without the neck", async () => {
    const api = fakeApi({ ...main, productImages: { detailHem: "h" } }, product as never);
    render(<PhotoBoard api={api as never} />);
    const detail = screen.getByRole("region", { name: "Foto detail" });
    const others = screen.getByRole("region", { name: "Warna lain" });
    expect(detail.compareDocumentPosition(others)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(detail).toHaveTextContent("1 dari 5 terisi");
    expect(screen.getByText("Bawah")).toBeInTheDocument();
    expect(screen.queryByLabelText("Foto Detail Leher")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Foto Detail Lengan"), {
      target: { files: [image("sleeve.jpg")] },
    });
    await waitFor(() =>
      expect(api.setImage).toHaveBeenCalledWith("detailSleeve", "https://img/sleeve.jpg"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Hapus foto Detail Bawah" }));
    expect(api.setImage).toHaveBeenCalledWith("detailHem", null);
  });

  it("shows the upload error and keeps the box empty", async () => {
    mockUpload.mockRejectedValueOnce(new Error("x"));
    const api = fakeApi(main, product as never);
    render(<PhotoBoard api={api as never} />);
    fireEvent.change(screen.getByLabelText("Foto Depan"), { target: { files: [image("f.jpg")] } });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Upload gagal."));
    expect(api.setImage).not.toHaveBeenCalled();
  });
});
