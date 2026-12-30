import { describe, expect, it } from "vitest";
import { buildProductMedia } from "./media";

const base = { kode: "D-1", image: "main.jpg", seri_warna: null, detail: [], video: null };

describe("buildProductMedia", () => {
  it("lists the main photo, the color series, the details, then the video", () => {
    const result = buildProductMedia(
      { ...base, seri_warna: "seri.jpg", detail: ["d1.jpg"], video: "v.mp4" } as never,
      null,
    );
    expect(result.media.map((m) => m.src)).toEqual(["main.jpg", "seri.jpg", "d1.jpg", "v.mp4"]);
    expect(result.media[3]!.type).toBe("video");
    expect(result.photoCount).toBe(3);
    expect(result.seriWarnaIndex).toBe(1);
    expect(result.swatches).toEqual([]);
  });

  it("switches to the photos of the picked color", () => {
    const product = {
      ...base,
      seri_warna: "seri.jpg",
      warna: ["HITAM", "MERAH", "HIJAU"],
      warna_images: { MERAH: { image: "merah.jpg", detail: ["merah-1.jpg"] } },
    } as never;
    expect(buildProductMedia(product, null).media.map((m) => m.src)).toEqual(["main.jpg"]);
    const merah = buildProductMedia(product, "MERAH");
    expect(merah.media.map((m) => m.src)).toEqual(["merah.jpg", "merah-1.jpg"]);
    expect(merah.seriWarnaIndex).toBe(-1);
    expect(merah.swatches).toEqual([
      { warna: "HITAM", photo: "main.jpg" },
      { warna: "MERAH", photo: "merah.jpg" },
    ]);
  });

  it("names the main photo after the color that Studio saved it under", () => {
    const product = {
      ...base,
      warna: ["HITAM", "BIRU", "HIJAU"],
      warna_images: { BIRU: { image: "main.jpg" }, HIJAU: { image: "hijau.jpg" } },
    };
    const result = buildProductMedia(product as never, null);
    expect(result.activeWarna).toBe("BIRU");
    expect(result.media.map((m) => m.src)).toEqual(["main.jpg"]);
    expect(result.swatches).toEqual([
      { warna: "BIRU", photo: "main.jpg" },
      { warna: "HIJAU", photo: "hijau.jpg" },
    ]);

    const withFirst = {
      ...product,
      warna_images: { ...product.warna_images, HITAM: { image: "hitam.jpg" } },
    };
    expect(buildProductMedia(withFirst as never, "HITAM").media[0]!.src).toBe("hitam.jpg");
  });

  it("stays the same when only the main photo's color is saved", () => {
    const product = { ...base, seri_warna: "seri.jpg", warna: ["HITAM", "BIRU"] };
    const saved = { ...product, warna_images: { BIRU: { image: "main.jpg" } } };
    const { activeWarna: _before, ...before } = buildProductMedia(product as never, null);
    const { activeWarna: _after, ...after } = buildProductMedia(saved as never, null);
    expect(after).toEqual(before);
  });

  it("returns nothing to show for a product without photos", () => {
    const result = buildProductMedia({ kode: "D-1" } as never, null);
    expect(result.media).toEqual([]);
    expect(result.activeWarna).toBeNull();
  });
});
