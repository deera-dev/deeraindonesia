import SuratJalanPreview from "@deera/shared/components/SuratJalanPreview";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { downloadSuratJalanPdf, shareSuratJalanPdf } from "@deera/shared/lib/suratJalanPdf";
import { useMemo, useState } from "react";
import type { BahanItemRow } from "../schema";
import { buildSuratJalanPinjamSpec } from "../utils";

export default function SuratJalanPinjamModal({
  items,
  onClose,
}: {
  items: BahanItemRow[];
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const [busy, setBusy] = useState(false);
  const spec = useMemo(() => buildSuratJalanPinjamSpec(items), [items]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error("PDF surat jalan tidak bisa dibuat. Coba lagi.");
      console.error("Surat jalan pinjam gagal:", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-xl h-[100dvh] md:h-auto md:max-h-[92dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            Surat Jalan Pinjam Bahan
          </h2>
          <button
            onClick={onClose}
            aria-label="Tutup surat jalan"
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-white">
          <SuratJalanPreview spec={spec} />
        </div>

        <div className="flex-shrink-0 p-4 border-t border-aurum-border flex gap-2">
          <button
            onClick={onClose}
            className="py-2.5 px-4 font-body text-xs tracking-[0.2em] uppercase border border-aurum-border text-aurum-text-muted hover:text-aurum-text transition"
          >
            Tutup
          </button>
          <button
            onClick={() =>
              run(() =>
                shareSuratJalanPdf(spec, spec.fileName, `Surat Jalan Pinjam Bahan\n${spec.no}`),
              )
            }
            disabled={busy}
            className="flex-1 py-2.5 font-body text-xs tracking-[0.2em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
          >
            {busy ? "Memproses..." : "Bagikan PDF"}
          </button>
          <button
            onClick={() => run(() => downloadSuratJalanPdf(spec, spec.fileName))}
            disabled={busy}
            className="flex-1 py-2.5 font-body text-xs tracking-[0.2em] uppercase border-2 border-aurum-accent text-aurum-accent hover:bg-aurum-accent hover:text-white transition disabled:opacity-50"
          >
            {busy ? "Memproses..." : "Unduh PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
