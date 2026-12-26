import { describe, expect, it, vi } from "vitest";
import { drawLabel } from "./render";
import { LABEL_H, LABEL_W } from "./utils";

function fakeCanvas() {
  const rects = [];
  const texts = [];
  const fonts = [];
  let fill = "";
  const ctx = {
    fillRect: (...a) => rects.push({ a, fill } as never),
    fillText: (...a) => texts.push({ a, fill } as never),
    measureText: () => ({ width: 100 }),
    drawImage: vi.fn(),
    set fillStyle(v) {
      fill = v;
    },
    get fillStyle() {
      return fill;
    },
    set font(v) {
      fonts.push(v as never);
    },
    set textAlign(_) {},
    set textBaseline(_) {},
  };
  return {
    canvas: { getContext: () => ctx } as {
      getContext: () => typeof ctx;
      width?: number;
      height?: number;
    },
    rects,
    texts,
    fonts,
  };
}

describe("drawLabel", () => {
  it("menggambar QR besar di atas dan teks 'KODE UKURAN' HITAM di bawah", async () => {
    const { canvas, rects, texts } = fakeCanvas();
    await drawLabel(canvas as never, { kode: "D-59-DMD", size: "Midi" });
    expect(canvas.width).toBe(LABEL_W);
    expect(canvas.height).toBe(LABEL_H);
    expect((texts[0] as any).a[0]).toBe("D 59 DMD MIDI");
    expect((texts[0] as any).fill).toBe("#000");
    const modules = rects.slice(1);
    const maxY = Math.max(...modules.map((r) => (r as any).a[1] + (r as any).a[3]));
    const minY = Math.min(...modules.map((r) => (r as any).a[1]));
    expect(minY).toBeGreaterThanOrEqual(4);
    expect(maxY).toBeLessThanOrEqual(LABEL_H - 34);
    expect(maxY - minY).toBeGreaterThan(170);
    expect(new Set(modules.map((r) => (r as any).a[2])).size).toBe(1);
  });

  it("teks kode memakai font sans-serif tebal (bukan font dekoratif) supaya angka jelas", async () => {
    const { canvas, fonts } = fakeCanvas();
    await drawLabel(canvas as never, { kode: "D-065-ZUR", size: "Midi" });
    expect(fonts.at(-1)).toMatch(/^bold 30px .*sans-serif$/);
    expect(fonts.join()).not.toMatch(/Braise|serif,|, serif/);
  });
});
