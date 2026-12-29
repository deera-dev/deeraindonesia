export const DOTS_PER_MM = 8;

export interface Bitmap {
  widthBytes: number;
  height: number;
  bytes: Uint8Array;
  whiteByte?: number;
}

export interface Band {
  y0: number;
  y1: number;
  bx0: number;
  bx1: number;
}

type Bytes = ArrayLike<number>;

export function rgbaToGray(rgba: Bytes, w: number, h: number): Uint8Array {
  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < w * h; i++, p += 4) {
    const a = (rgba[p + 3] as number) / 255;
    const r = (rgba[p] as number) * a + 255 * (1 - a);
    const g = (rgba[p + 1] as number) * a + 255 * (1 - a);
    const b = (rgba[p + 2] as number) * a + 255 * (1 - a);
    gray[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }
  return gray;
}

export function binarize(gray: Bytes, threshold = 150): Uint8Array {
  const out = new Uint8Array(gray.length);
  for (let i = 0; i < gray.length; i++) out[i] = (gray[i] as number) < threshold ? 1 : 0;
  return out;
}

export function ditherFloydSteinberg(gray: Bytes, w: number, h: number): Uint8Array {
  const buf = Float32Array.from(gray);
  const add = (idx: number, v: number) => {
    buf[idx] = (buf[idx] as number) + v;
  };
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const old = buf[i] as number;
      const val = old < 128 ? 0 : 255;
      out[i] = val === 0 ? 1 : 0;
      const err = old - val;
      if (x + 1 < w) add(i + 1, (err * 7) / 16);
      if (y + 1 < h) {
        if (x > 0) add(i + w - 1, (err * 3) / 16);
        add(i + w, (err * 5) / 16);
        if (x + 1 < w) add(i + w + 1, err / 16);
      }
    }
  }
  return out;
}

export function packBitmap(
  black: Bytes,
  w: number,
  h: number,
  { invert = false }: { invert?: boolean } = {},
): Required<Bitmap> {
  const widthBytes = Math.ceil(w / 8);
  const bytes = new Uint8Array(widthBytes * h);
  const whiteBit = invert ? 0 : 1;
  for (let y = 0; y < h; y++) {
    for (let bx = 0; bx < widthBytes; bx++) {
      let byte = 0;
      for (let k = 0; k < 8; k++) {
        const x = bx * 8 + k;
        const isBlack = x < w ? black[y * w + x] === 1 : false;
        const bit = isBlack ? 1 - whiteBit : whiteBit;
        byte |= bit << (7 - k);
      }
      bytes[y * widthBytes + bx] = byte;
    }
  }
  return { widthBytes, height: h, bytes, whiteByte: invert ? 0x00 : 0xff };
}

export function grayToBitmap(
  gray: Bytes,
  w: number,
  h: number,
  {
    algorithm = "dither",
    invert = false,
  }: { algorithm?: "dither" | "binary"; invert?: boolean } = {},
): Required<Bitmap> {
  const black = algorithm === "binary" ? binarize(gray) : ditherFloydSteinberg(gray, w, h);
  return packBitmap(black, w, h, { invert });
}

const ascii = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);

export function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

export function findBands(
  bytes: Bytes,
  widthBytes: number,
  rowStart: number,
  rows: number,
  whiteByte = 0xff,
  minGapRows = 8,
): Band[] {
  const bands: Band[] = [];
  let cur: Band | null = null;
  let blank = 0;
  for (let r = 0; r < rows; r++) {
    const off = (rowStart + r) * widthBytes;
    let first = -1;
    let last = -1;
    for (let b = 0; b < widthBytes; b++) {
      if (bytes[off + b] !== whiteByte) {
        if (first < 0) first = b;
        last = b;
      }
    }
    if (first < 0) {
      if (cur && ++blank >= minGapRows) {
        bands.push(cur);
        cur = null;
      }
      continue;
    }
    if (!cur) cur = { y0: r, y1: r + 1, bx0: first, bx1: last + 1 };
    else {
      cur.y1 = r + 1;
      cur.bx0 = Math.min(cur.bx0, first);
      cur.bx1 = Math.max(cur.bx1, last + 1);
    }
    blank = 0;
  }
  if (cur) bands.push(cur);
  return bands;
}

export const MAX_PAGE_BYTES = 200000;

export function splitRows(
  bytes: Bytes,
  widthBytes: number,
  height: number,
  maxRows: number,
  whiteByte = 0xff,
): [number, number][] {
  const isWhite = (r: number) => {
    for (let b = 0; b < widthBytes; b++) if (bytes[r * widthBytes + b] !== whiteByte) return false;
    return true;
  };
  const maxAligned = Math.max(8, Math.floor(maxRows / 8) * 8);
  const segs: [number, number][] = [];
  let start = 0;
  while (height - start > maxAligned) {
    const lim = start + maxAligned;
    const floor = start + Math.floor(maxAligned * 0.6);
    let cut = lim;
    for (let r = lim; r >= floor; r -= 8) {
      if (r + 1 < height && isWhite(r) && isWhite(r + 1)) {
        cut = r;
        break;
      }
    }
    segs.push([start, cut]);
    start = cut;
  }
  segs.push([start, height]);
  return segs;
}

export function buildImageTspl(
  bitmap: Bitmap,
  {
    paperWidthMm,
    gapMm = 0,
    labelHeightMm = null,
    trim = false,
  }: { paperWidthMm: number; gapMm?: number; labelHeightMm?: number | null; trim?: boolean },
): Uint8Array {
  const { widthBytes, height, bytes, whiteByte = 0xff } = bitmap;
  let segments: [number, number][];
  if (labelHeightMm) {
    const pageRows = Math.round(labelHeightMm * DOTS_PER_MM);
    segments = [];
    for (let y = 0; y < height; y += pageRows) segments.push([y, Math.min(height, y + pageRows)]);
  } else {
    segments = splitRows(
      bytes,
      widthBytes,
      height,
      Math.floor(MAX_PAGE_BYTES / widthBytes),
      whiteByte,
    );
  }
  const parts: Uint8Array[] = [];
  for (let i = 0; i < segments.length; i++) {
    const [y0, y1] = segments[i] as [number, number];
    const rows = y1 - y0;
    const isLast = i === segments.length - 1;
    const slice = bytes.subarray(y0 * widthBytes, (y0 + rows) * widthBytes);
    const heightMm =
      labelHeightMm ?? (isLast ? Math.ceil((rows + 8) / DOTS_PER_MM) : rows / DOTS_PER_MM);
    const tear = segments.length > 1 ? (isLast ? "SET TEAR ON\r\n" : "SET TEAR OFF\r\n") : "";
    parts.push(
      ascii(
        `${tear}SIZE ${paperWidthMm} mm,${heightMm} mm\r\nGAP ${gapMm} mm,0 mm\r\nDIRECTION 0\r\nCLS\r\n`,
      ),
    );
    if (trim) {
      for (const band of findBands(bytes, widthBytes, y0, rows, whiteByte)) {
        const bw = band.bx1 - band.bx0;
        const bh = band.y1 - band.y0;
        const chunk = new Uint8Array(bw * bh);
        for (let r = 0; r < bh; r++) {
          const src = (y0 + band.y0 + r) * widthBytes + band.bx0;
          chunk.set(bytes.subarray(src, src + bw), r * bw);
        }
        parts.push(ascii(`BITMAP ${band.bx0 * 8},${band.y0},${bw},${bh},0,`), chunk, ascii("\r\n"));
      }
      parts.push(ascii("PRINT 1,1\r\n"));
    } else {
      parts.push(ascii(`BITMAP 0,0,${widthBytes},${rows},0,`), slice, ascii("\r\nPRINT 1,1\r\n"));
    }
  }
  return concat(parts);
}

export async function dataUrlToGray(
  dataUrl: string,
  widthDots: number,
): Promise<{ gray: Uint8Array; w: number; h: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Gagal memuat gambar struk"));
    el.src = dataUrl;
  });
  const w = widthDots;
  const h = Math.max(1, Math.round((img.naturalHeight * w) / img.naturalWidth));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  return { gray: rgbaToGray(data, w, h), w, h };
}
