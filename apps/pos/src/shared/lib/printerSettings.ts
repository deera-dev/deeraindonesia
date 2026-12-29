import {
  CROP_COLUMNS_DEFAULT,
  defaultPaperWidthFor,
  PRINTER_PROTOCOLS,
  type PrintAlgorithm,
  paperWidthsFor,
} from "../hooks/useTsplPrinter";

const KEYS = {
  labelType: "deera-label-type",
  paperWidth: "deera-paper-width",
  imgAlgo: "deera-img-algo",
  protocol: "deera-printer-protocol",
  cropColumns: "deera-printer-crop-columns",
};

export const IMG_ALGOS: Record<string, string> = { dither: "Halus", binary: "Tajam" };

export const PROTOCOL_LABELS: Record<string, string> = {
  tspl: "Printer label",
  escpos: "Printer struk",
};

export interface PrinterSettings {
  protocol: string;
  labelType: string;
  paperWidth: string;
  imgAlgo: PrintAlgorithm;
  cropColumns: boolean;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function readPrinterSettings(): PrinterSettings {
  const p = read(KEYS.protocol);
  const protocol = p && PRINTER_PROTOCOLS[p] ? p : "tspl";
  const w = read(KEYS.paperWidth);
  const paperWidth = w && paperWidthsFor(protocol)[w] ? w : defaultPaperWidthFor(protocol);
  const a = read(KEYS.imgAlgo);
  const crop = read(KEYS.cropColumns);
  return {
    protocol,
    labelType: read(KEYS.labelType) || "continuous",
    paperWidth,
    imgAlgo: (a && IMG_ALGOS[a] ? a : "dither") as PrintAlgorithm,
    cropColumns: crop === null ? CROP_COLUMNS_DEFAULT : crop === "1",
  };
}

export function savePrinterSettings(next: PrinterSettings) {
  write(KEYS.protocol, next.protocol);
  write(KEYS.labelType, next.labelType);
  write(KEYS.paperWidth, next.paperWidth);
  write(KEYS.imgAlgo, next.imgAlgo);
  write(KEYS.cropColumns, next.cropColumns ? "1" : "0");
}

export function withProtocol(current: PrinterSettings, protocol: string): PrinterSettings {
  const widths = paperWidthsFor(protocol);
  return {
    ...current,
    protocol,
    paperWidth: widths[current.paperWidth] ? current.paperWidth : defaultPaperWidthFor(protocol),
  };
}

export function hasSavedPrinter(): boolean {
  const bt = (navigator as Navigator & { bluetooth?: { getDevices?: unknown } }).bluetooth;
  return typeof bt?.getDevices === "function" && !!read("deera-bt-printer-id");
}
