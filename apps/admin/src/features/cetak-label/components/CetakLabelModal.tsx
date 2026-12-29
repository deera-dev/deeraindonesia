import { Button, Modal, NumberStepper } from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import { labelDataUrl, labelText, labelUrl, useLabelPrint } from "../hooks";
import PrinterSettings from "./PrinterSettings";

export interface CetakLabelModalProps {
  kode: string;
  onClose: () => void;
}

export default function CetakLabelModal({ kode, onClose }: CetakLabelModalProps) {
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
    <Modal
      open
      compact
      closeOnBack
      title="Cetak Label QR"
      subtitle={`${kode}, kertas 40×30 mm`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button
            variant="highlight"
            className="flex-1"
            onClick={onPrint}
            disabled={total === 0}
            loading={busy}
          >
            {!busy
              ? `Print ${total} label`
              : progress?.stage === "connect"
                ? "Menyambung ke printer…"
                : progress
                  ? `Mengirim ${progress.pct}%`
                  : "Mencetak…"}
          </Button>
        </>
      }
    >
      {isLoading && (
        <p className="py-6 text-center font-body text-base text-aurum-text-muted">
          Memuat data produksi…
        </p>
      )}
      {!isLoading && rows.length === 0 && (
        <p className="py-6 text-center font-body text-base text-aurum-text-muted">
          Belum ada data produksi untuk produk ini, jadi belum ada ukuran yang bisa dicetak.
        </p>
      )}
      <div className="divide-y divide-aurum-border">
        {rows.map((r) => (
          <div key={r.size} className="flex items-center gap-2 py-2 font-body">
            <div className="flex-1 min-w-0">
              <p className="text-base font-extrabold leading-tight text-aurum-text">
                {labelText(kode, r.size)}
              </p>
              <p className="text-sm font-semibold text-aurum-text-muted">
                Produksi {r.produced} pcs
              </p>
            </div>
            <NumberStepper
              label={`label ${r.size}`}
              value={r.qty}
              onChange={(n) => setQty(r.size, n === null ? "" : String(n))}
            />
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="py-2 font-body text-base text-aurum-danger">
          {error}
        </p>
      )}
      {preview && (
        <div className="flex items-center gap-3 py-3">
          <img src={preview} alt="Pratinjau label" className="w-28 shrink-0 rounded-lg bg-white" />
          <p className="min-w-0 break-all font-body text-sm text-aurum-text-muted">
            {labelUrl(kode)}
          </p>
        </div>
      )}
      <PrinterSettings
        protocol={protocol}
        onProtocol={setProtocol}
        paperWidth={escposPaperWidthMm}
        onPaperWidth={setEscposPaperWidthMm}
      />
    </Modal>
  );
}
