import { describe, expect, it, vi } from "vitest";
import { drawQr } from "./render";

function fakeCanvas() {
  const rects: unknown[] = [];
  let fill = "";
  const ctx = {
    fillRect: (...a: unknown[]) => rects.push({ a, fill }),
    drawImage: vi.fn(),
    set fillStyle(v) {
      fill = v;
    },
    get fillStyle() {
      return fill;
    },
  };
  return {
    canvas: { getContext: () => ctx } as {
      getContext: () => typeof ctx;
      width?: number;
      height?: number;
    },
    rects,
  };
}

describe("drawQr", () => {
  it("mengisi canvas dengan modul QR hitam di atas latar putih", async () => {
    const { canvas, rects } = fakeCanvas();
    await drawQr(canvas as never, "11111111-2222-3333-4444-555555555555", 240);
    expect(canvas.width).toBeGreaterThan(0);
    expect(canvas.height).toBe(canvas.width);
    expect((rects[0] as any).fill).toBe("#fff");
    expect((rects[0] as any).a).toEqual([0, 0, canvas.width, canvas.height]);
    const modules = rects.slice(1);
    expect(modules.length).toBeGreaterThan(10);
    expect(modules.every((r) => (r as any).fill === "#000")).toBe(true);
  });

  it("menghasilkan QR yang berbeda untuk teks (card id) yang berbeda", async () => {
    const a = fakeCanvas();
    await drawQr(a.canvas as never, "aaaaaaaa-0000-0000-0000-000000000000", 240);
    const b = fakeCanvas();
    await drawQr(b.canvas as never, "bbbbbbbb-1111-1111-1111-111111111111", 240);
    expect(a.rects.length).not.toBe(0);
    expect(a.rects).not.toEqual(b.rects);
  });
});
