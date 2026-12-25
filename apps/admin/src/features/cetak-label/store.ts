import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_ESCPOS_PAPER_WIDTH,
  DEFAULT_PROTOCOL,
  ESCPOS_PAPER_WIDTHS,
  type EscposPaperWidth,
  PRINTER_PROTOCOLS,
  type PrinterProtocol,
} from "./utils";

interface PrinterProtocolState {
  protocol: PrinterProtocol;
  setProtocol: (p: string) => void;
  escposPaperWidthMm: EscposPaperWidth;
  setEscposPaperWidthMm: (w: string) => void;
}

export const usePrinterProtocolStore = create<PrinterProtocolState>()(
  persist(
    (set) => ({
      protocol: DEFAULT_PROTOCOL,
      setProtocol: (p) =>
        set({ protocol: p in PRINTER_PROTOCOLS ? (p as PrinterProtocol) : DEFAULT_PROTOCOL }),
      escposPaperWidthMm: DEFAULT_ESCPOS_PAPER_WIDTH,
      setEscposPaperWidthMm: (w) =>
        set({
          escposPaperWidthMm:
            w in ESCPOS_PAPER_WIDTHS ? (w as EscposPaperWidth) : DEFAULT_ESCPOS_PAPER_WIDTH,
        }),
    }),
    { name: "cetak_label_protocol_v1" },
  ),
);
