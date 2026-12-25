import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useState } from "react";
import {
  downloadTransferSuratJalan,
  shareTransferSuratJalan,
  type TransferSuratJalanView,
  useTransferSuratJalan,
} from "../hooks";
import SuratJalanPreview from "./SuratJalanPreview";

export default function SuratJalan({
  transfer,
  onClose,
}: {
  transfer: Transfer | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const { products } = useProducts();
  const view = useTransferSuratJalan(transfer, products);

  useBackButtonClose(!!transfer, onClose);

  if (!transfer || !view) return null;

  async function run(action: (v: TransferSuratJalanView) => Promise<unknown>) {
    if (!view) return;
    setBusy(true);
    try {
      await action(view);
    } catch (err) {
      toast.error("PDF surat jalan tidak bisa dibuat. Coba lagi.");
      console.error("Surat jalan gagal:", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-white w-full max-w-lg mx-auto shadow-2xl overflow-hidden max-h-[95dvh] flex flex-col">
        <div className="flex-shrink-0 bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <div>
            <span className="text-sm tracking-[0.15em] uppercase text-white font-medium">
              Surat Jalan
            </span>
            <span className="ml-2 text-xs text-aurum-accent font-mono">{transfer.transfer_no}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup surat jalan"
            className="text-white/60 hover:text-white transition text-xl leading-none"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto flex-1 bg-white">
          <SuratJalanPreview view={view} />
        </div>

        <div className="flex-shrink-0 border-t-2 border-aurum-border flex">
          <button
            onClick={onClose}
            className="py-4 px-5 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-text-muted hover:text-aurum-text transition border-r border-aurum-border"
          >
            Tutup
          </button>
          <button
            onClick={() => run(downloadTransferSuratJalan)}
            disabled={busy}
            className="flex-1 py-4 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-accent border-r border-aurum-border hover:bg-aurum-accent/10 transition disabled:opacity-40"
          >
            {busy ? "Memproses..." : "Unduh PDF"}
          </button>
          <button
            onClick={() => run(shareTransferSuratJalan)}
            disabled={busy}
            className="flex-1 py-4 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-accent hover:bg-aurum-accent/10 transition disabled:opacity-40"
          >
            {busy ? "Memproses..." : "Bagikan PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
