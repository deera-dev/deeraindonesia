import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PhotoLightbox from "./PhotoLightbox";

const media = [
  { type: "image", src: "a.jpg" },
  { type: "image", src: "b.jpg" },
  { type: "image", src: "c.jpg" },
];

describe("PhotoLightbox", () => {
  it("tidak render apa pun saat index null", () => {
    const { container } = render(
      <PhotoLightbox media={media as never} index={null} onClose={vi.fn()} onNavigate={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("render foto sesuai index", () => {
    const { container } = render(
      <PhotoLightbox media={media as never} index={1} onClose={vi.fn()} onNavigate={vi.fn()} />,
    );
    expect(container.querySelector("img")).toHaveAttribute("src", "b.jpg");
  });

  it("tap foto men-toggle zoom (scale 1 -> 2.2 -> 1)", () => {
    const { container } = render(
      <PhotoLightbox media={media as never} index={0} onClose={vi.fn()} onNavigate={vi.fn()} />,
    );
    const img = container.querySelector("img")!;
    expect(img.style.transform).toBe("scale(1)");

    fireEvent.click(img as never);
    expect(img.style.transform).toBe("scale(2.2)");

    fireEvent.click(img as never);
    expect(img.style.transform).toBe("scale(1)");
  });

  it("tombol tutup memanggil onClose", () => {
    const onClose = vi.fn();
    render(
      <PhotoLightbox media={media as never} index={0} onClose={onClose} onNavigate={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Tutup galeri" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("klik area backdrop (bukan foto) juga memanggil onClose", () => {
    const onClose = vi.fn();
    const { container } = render(
      <PhotoLightbox media={media as never} index={0} onClose={onClose} onNavigate={vi.fn()} />,
    );
    fireEvent.click(container.firstChild as never);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("tombol sebelumnya/berikutnya muncul di tengah, hilang di ujung, & memanggil onNavigate", () => {
    const onNavigate = vi.fn();
    const { rerender } = render(
      <PhotoLightbox media={media as never} index={1} onClose={vi.fn()} onNavigate={onNavigate} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sebelumnya" }));
    expect(onNavigate).toHaveBeenCalledWith(-1);
    fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
    expect(onNavigate).toHaveBeenCalledWith(1);

    rerender(
      <PhotoLightbox media={media as never} index={0} onClose={vi.fn()} onNavigate={onNavigate} />,
    );
    expect(screen.queryByRole("button", { name: "Sebelumnya" })).toBeNull();

    rerender(
      <PhotoLightbox media={media as never} index={2} onClose={vi.fn()} onNavigate={onNavigate} />,
    );
    expect(screen.queryByRole("button", { name: "Berikutnya" })).toBeNull();
  });

  it("menampilkan indikator posisi X / Y hanya saat item lebih dari satu", () => {
    const { rerender } = render(
      <PhotoLightbox media={media as never} index={0} onClose={vi.fn()} onNavigate={vi.fn()} />,
    );
    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    rerender(
      <PhotoLightbox
        media={[{ type: "image", src: "a.jpg" } as never]}
        index={0}
        onClose={vi.fn()}
        onNavigate={vi.fn()}
      />,
    );
    expect(screen.queryByText("1 / 1")).toBeNull();
  });

  it("reset zoom saat index berubah", () => {
    const { container, rerender } = render(
      <PhotoLightbox media={media as never} index={0} onClose={vi.fn()} onNavigate={vi.fn()} />,
    );
    const img0 = container.querySelector("img")!;
    fireEvent.click(img0 as never);
    expect(img0.style.transform).toBe("scale(2.2)");

    rerender(
      <PhotoLightbox media={media as never} index={1} onClose={vi.fn()} onNavigate={vi.fn()} />,
    );
    const img1 = container.querySelector("img")!;
    expect(img1.style.transform).toBe("scale(1)");
  });
});

describe("PhotoLightbox — slide video", () => {
  const mixedMedia = [
    { type: "image", src: "a.jpg" },
    { type: "video", src: "produk.mp4", poster: "produk-poster.jpg" },
  ];

  it("render <video> dengan poster & controls saat item type video, bukan <img>", () => {
    const { container } = render(
      <PhotoLightbox
        media={mixedMedia as never}
        index={1}
        onClose={vi.fn()}
        onNavigate={vi.fn()}
      />,
    );
    const video = container.querySelector("video")!;
    expect(video).toHaveAttribute("src", "produk.mp4");
    expect(video).toHaveAttribute("poster", "produk-poster.jpg");
    expect(video).toHaveAttribute("controls");
    expect(container.querySelector("img")).toBeNull();
  });

  it("klik video tidak memicu onClose (stopPropagation)", () => {
    const onClose = vi.fn();
    const { container } = render(
      <PhotoLightbox
        media={mixedMedia as never}
        index={1}
        onClose={onClose}
        onNavigate={vi.fn()}
      />,
    );
    fireEvent.click(container.querySelector("video")!);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("navigasi Sebelumnya dari slide video ke slide foto tetap berfungsi", () => {
    const onNavigate = vi.fn();
    render(
      <PhotoLightbox
        media={mixedMedia as never}
        index={1}
        onClose={vi.fn()}
        onNavigate={onNavigate}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sebelumnya" }));
    expect(onNavigate).toHaveBeenCalledWith(-1);
  });

  it("geser di atas video (mis. menarik garis waktunya) tidak pindah ke foto lain", () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <PhotoLightbox
        media={mixedMedia as never}
        index={1}
        onClose={vi.fn()}
        onNavigate={onNavigate}
      />,
    );
    const video = container.querySelector("video")!;
    fireEvent.touchStart(video, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchEnd(video, { changedTouches: [{ clientX: 300, clientY: 200 }] });
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("bisa dipakai dengan keyboard: Escape menutup, panah pindah foto", () => {
    const onClose = vi.fn();
    const onNavigate = vi.fn();
    render(
      <PhotoLightbox media={media as never} index={1} onClose={onClose} onNavigate={onNavigate} />,
    );
    expect(screen.getByRole("dialog", { name: "Galeri foto" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tutup galeri" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(onNavigate).toHaveBeenCalledWith(1);
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(onNavigate).toHaveBeenCalledWith(-1);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("panah tidak pindah melewati foto pertama atau terakhir", () => {
    const onNavigate = vi.fn();
    const { rerender } = render(
      <PhotoLightbox media={media as never} index={0} onClose={vi.fn()} onNavigate={onNavigate} />,
    );
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    rerender(
      <PhotoLightbox media={media as never} index={2} onClose={vi.fn()} onNavigate={onNavigate} />,
    );
    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("geser pindah foto, kecuali saat foto sedang diperbesar", () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <PhotoLightbox media={media as never} index={1} onClose={vi.fn()} onNavigate={onNavigate} />,
    );
    const img = container.querySelector("img")!;
    const swipeLeft = () => {
      fireEvent.touchStart(img, { touches: [{ clientX: 300, clientY: 200 }] });
      fireEvent.touchEnd(img, { changedTouches: [{ clientX: 100, clientY: 200 }] });
    };
    swipeLeft();
    expect(onNavigate).toHaveBeenCalledWith(1);
    fireEvent.click(img);
    swipeLeft();
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });
});
