import { NumberField } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useEffect, useState } from "react";
import {
  ESCPOS_PAPER_WIDTHS,
  labelDataUrl,
  labelText,
  labelUrl,
  PRINTER_PROTOCOLS,
  useLabelPrint,
} from "../hooks";

export interface CetakLabelModalProps {
  kode: string;
  onClose: () => void;
}

export default function CetakLabelModal({ kode, onClose }: CetakLabelModalProps) {
  useBackButtonClose(true, onClose);
  const {
    rows,
    isLoading,
    setQty,
    total,
    print,
    busy,
    progress,
    error,
    protocol,
    setProtocol,
    escposPaperWidthMm,
    setEscposPaperWidthMm,
  } = useLabelPrint(kode);
  const [preview, setPreview] = useState<string | null>(null);
  const firstSize = rows[0]?.size;
  useEffect(() => {
    let cancelled = false;
    if (!firstSize) return undefined;
    labelDataUrl({ kode, size: firstSize })
      .then((u) => !cancelled && setPreview(u))
      .catch(() => !cancelled && setPreview(null));
    return () => {
      cancelled = true;
    };
  }, [kode, firstSize]);

  async function onPrint() {
    if (await print()) onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-aurum-text">Cetak Label QR</h2>
            <p className="text-xs text-aurum-text-muted truncate">{kode} · kertas 40×30 mm</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="text-2xl px-2 text-aurum-text-muted"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {preview && (
            <div className="flex flex-col items-center gap-1">
              <img
                src={preview}
                alt="Pratinjau label"
                className="border border-aurum-border bg-white"
                style={{ width: 240 }}
              />
              <p className="text-[11px] text-aurum-text-muted/70 break-all text-center">
                {labelUrl(kode)}
              </p>
            </div>
          )}
          <div
            className="flex gap-1 bg-aurum-bg p-1 rounded-full"
            role="group"
            aria-label="Protokol printer"
          >
            {Object.entries(PRINTER_PROTOCOLS).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => setProtocol(key)}
                className={`flex-1 py-2 text-[11px] font-semibold rounded-full transition ${
                  protocol === key
                    ? "bg-aurum-accent text-aurum-on-accent shadow-sm"
                    : "text-aurum-text hover:text-aurum-text"
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>
          {protocol === "escpos" && (
            <div>
              <div
                className="flex gap-1 bg-aurum-bg p-1 rounded-full"
                role="group"
                aria-label="Lebar kertas ESC/POS"
              >
                {Object.entries(ESCPOS_PAPER_WIDTHS).map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setEscposPaperWidthMm(key)}
                    className={`flex-1 py-2 text-[11px] font-semibold rounded-full transition ${
                      escposPaperWidthMm === key
                        ? "bg-aurum-accent text-aurum-on-accent shadow-sm"
                        : "text-aurum-text hover:text-aurum-text"
                    }`}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-aurum-text-muted/70 mt-1 px-1">
                Pilih lebar kertas fisik yang terpasang supaya label tercetak di tengah, bukan
                nempel ke kiri.
              </p>
            </div>
          )}
          {isLoading && (
            <p className="text-sm text-aurum-text-muted text-center">Memuat data produksi…</p>
          )}
          {!isLoading && rows.length === 0 && (
            <p className="text-sm text-aurum-text-muted text-center">
              Belum ada data produksi untuk produk ini, jadi belum ada ukuran yang bisa dicetak.
            </p>
          )}
          <div className="divide-y divide-aurum-border">
            {rows.map((r) => (
              <div key={r.size} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-aurum-text">{labelText(kode, r.size)}</p>
                  <p className="text-[11px] text-aurum-text-muted/70">Produksi {r.produced} pcs</p>
                </div>
                <NumberField
                  kind="integer"
                  min={0}
                  aria-label={`Jumlah label ${r.size}`}
                  value={r.qty}
                  onChange={(v) => setQty(r.size, v)}
                  className="w-20 text-center bg-aurum-bg border border-aurum-border py-2 text-base text-aurum-text focus:outline-none focus:border-aurum-accent"
                />
              </div>
            ))}
          </div>
          {error && (
            <p role="alert" className="text-sm text-aurum-danger">
              {error}
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 space-y-2">
          {progress && (
            <p className="text-xs text-aurum-text-muted text-center">
              {progress.stage === "connect"
                ? "Menyambung ke printer…"
                : `Mengirim ${progress.pct}%`}
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              disabled={busy}
              className="px-4 py-3 border-2 border-aurum-border text-sm text-aurum-text"
            >
              Batal
            </button>
            <button
              onClick={onPrint}
              disabled={busy || total === 0}
              className="flex-1 py-3 bg-aurum-accent text-aurum-on-accent text-sm font-semibold hover:bg-aurum-accent-hover disabled:opacity-40"
            >
              {busy ? "Mencetak…" : `Print ${total} label`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
