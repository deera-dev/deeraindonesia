import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoViewer } from "./PhotoViewer";

const photos = [
  { id: "a", label: "Utama", url: "https://img/a.jpg", source: "https://img/flat.jpg" },
  { id: "b", label: "Belakang", url: "https://img/b.jpg" },
  { id: "c", label: "Seri NAVY", url: null, message: "Gagal. Waktu habis." },
];
const onMove = vi.fn();
const onClose = vi.fn();
const viewer = (id: string | null, children?: React.ReactNode) => (
  <PhotoViewer
    photos={photos}
    id={id}
    onMove={onMove}
    onClose={onClose}
    footer={<button type="button">Unduh</button>}
  >
    {children}
  </PhotoViewer>
);

beforeEach(() => vi.clearAllMocks());

describe("PhotoViewer", () => {
  it("opens the photo inside the app and moves with buttons, keys and swipes", () => {
    render(viewer("b"));
    expect(screen.getByRole("dialog", { name: "Belakang" })).toHaveTextContent("2 dari 3");
    expect(screen.getByAltText("Belakang")).toHaveAttribute("src", "https://img/b.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Foto berikutnya" }));
    expect(onMove).toHaveBeenLastCalledWith("c");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(onMove).toHaveBeenLastCalledWith("a");
    const photo = screen.getByAltText("Belakang");
    fireEvent.touchStart(photo, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(photo, { changedTouches: [{ clientX: 100 }] });
    expect(onMove).toHaveBeenLastCalledWith("c");
    expect(onMove).toHaveBeenCalledTimes(3);
  });

  it("has no previous photo on the first one and stays closed without an id", () => {
    const { rerender } = render(viewer("a"));
    expect(screen.queryByRole("button", { name: "Foto sebelumnya" })).toBeNull();
    rerender(viewer(null));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("compares the result with the uploaded photo and zooms", () => {
    render(viewer("a"));
    fireEvent.click(screen.getByRole("button", { name: "Asli" }));
    expect(screen.getByAltText("Foto asli Utama")).toHaveAttribute("src", "https://img/flat.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Hasil" }));
    fireEvent.click(screen.getByRole("button", { name: "Perbesar foto" }));
    expect(screen.getByRole("button", { name: "Kecilkan foto" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Foto berikutnya" })).toBeNull();
  });

  it("says why a photo failed", () => {
    render(viewer("c"));
    expect(screen.getByText("Gagal. Waktu habis.")).toBeInTheDocument();
  });

  it("keeps the photo in view next to a panel, without the footer or moving on", () => {
    render(viewer("b", <textarea aria-label="Catatan" />));
    expect(screen.getByAltText("Belakang")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Unduh" })).toBeNull();
    fireEvent.keyDown(screen.getByLabelText("Catatan"), { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(onMove).not.toHaveBeenCalled();
  });

  it("closes from the title bar", () => {
    render(viewer("b"));
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
