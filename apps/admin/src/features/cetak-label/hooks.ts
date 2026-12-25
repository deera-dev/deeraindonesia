import { useMemo, useState } from "react";
import { useProducedByKode } from "../produk/hooks";
import { printLabels } from "./print";
import { labelDataUrl } from "./render";
import type { PrintProgress } from "./schema";
import { usePrinterProtocolStore } from "./store";
import { buildLabelRows, clampCopies, totalCopies } from "./utils";

export function useLabelPrint(kode: string) {
  const { producedBySize, isLoading } = useProducedByKode(kode);
  const base = useMemo(() => buildLabelRows(producedBySize), [producedBySize]);
  const [edited, setEdited] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PrintProgress | null>(null);
  const [error, setError] = useState("");
  const protocol = usePrinterProtocolStore((s) => s.protocol);
  const setProtocol = usePrinterProtocolStore((s) => s.setProtocol);
  const escposPaperWidthMm = usePrinterProtocolStore((s) => s.escposPaperWidthMm);
  const setEscposPaperWidthMm = usePrinterProtocolStore((s) => s.setEscposPaperWidthMm);

  const rows = base.map((r) => ({ ...r, qty: edited[r.size] ?? r.qty }));

  function setQty(size: string, raw: string | number) {
    setEdited((e) => ({ ...e, [size]: clampCopies(raw) }));
  }

  async function print() {
    setBusy(true);
    setError("");
    try {
      await printLabels(
        rows.map((r) => ({ kode, size: r.size, qty: r.qty })),
        { onProgress: setProgress, protocol, escposPaperWidthMm },
      );
      return true;
    } catch (err) {
      const e = err as { name?: string; message?: string };
      if (e?.name === "NotFoundError") return false;
      setError(e?.message || String(err));
      return false;
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return {
    rows,
    isLoading,
    setQty,
    total: totalCopies(rows),
    print,
    busy,
    progress,
    error,
    protocol,
    setProtocol,
    escposPaperWidthMm,
    setEscposPaperWidthMm,
  };
}

export { ESCPOS_PAPER_WIDTHS, labelText, labelUrl, PRINTER_PROTOCOLS } from "./utils";
export { labelDataUrl };
