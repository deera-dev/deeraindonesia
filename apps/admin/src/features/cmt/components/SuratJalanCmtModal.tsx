import SuratJalanPreview from "@deera/shared/components/SuratJalanPreview";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { downloadSuratJalanPdf, shareSuratJalanPdf } from "@deera/shared/lib/suratJalanPdf";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { KirimGroup } from "../schema";
import { buildSuratJalanCmtName, buildSuratJalanCmtSpec, groupRowsByKode } from "../utils";

function toFileName(name: string | null | undefined): string {
  const safe = (name ?? "").replace(/[^A-Za-z0-9 ._-]+/g, "").trim();
  return safe || "surat-jalan-cmt";
}

export default function SuratJalanCmtModal({
  group,
  onClose,
}: {
  group: KirimGroup | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const spec = useMemo(() => (group ? buildSuratJalanCmtSpec(group) : null), [group]);
  const docName = group
    ? buildSuratJalanCmtName(group.namaVendor, groupRowsByKode(group.rows))
    : "";

  useBackButtonClose(!!group, onClose);

  useEffect(() => {
    if (!group) return;
    const prevTitle = document.title;
    document.title = docName;
    return () => {
      document.title = prevTitle;
    };
  }, [group, docName]);

  if (!group || !spec) return null;

  const fname = `${toFileName(docName)}.pdf`;
  const shareText = `Surat Jalan CMT\n${group.kirimNo}\nVendor: ${group.namaVendor}\nTotal: ${spec.totalQty} pcs`;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error("PDF surat jalan tidak bisa dibuat. Coba lagi.");
      console.error("Surat jalan CMT gagal:", err);
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-white w-full max-w-2xl mx-auto shadow-2xl overflow-hidden max-h-[95dvh] flex flex-col">
        <div className="flex-shrink-0 bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <div>
            <span className="text-sm tracking-[0.15em] uppercase text-white font-medium">
              Surat Jalan CMT
            </span>
            <span className="ml-2 text-xs text-aurum-accent font-mono">{group.kirimNo}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup surat jalan"
            className="text-white/60 hover:text-white transition text-xl leading-none"
          >
            ✕
          </button>
        </div>

        <div data-testid="sj-cmt-body" className="overflow-y-auto flex-1 bg-white">
          <SuratJalanPreview spec={spec} />
        </div>

        <div className="flex-shrink-0 border-t-2 border-aurum-border flex">
          <button
            onClick={onClose}
            className="py-4 px-5 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-text-muted hover:text-aurum-text transition border-r border-aurum-border"
          >
            Tutup
          </button>
          <button
            onClick={() => run(() => downloadSuratJalanPdf(spec, fname))}
            disabled={busy}
            className="flex-1 py-4 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-accent border-r border-aurum-border hover:bg-aurum-accent/10 transition disabled:opacity-40"
          >
            {busy ? "Memproses..." : "Unduh PDF"}
          </button>
          <button
            onClick={() => run(() => shareSuratJalanPdf(spec, fname, shareText))}
            disabled={busy}
            className="flex-1 py-4 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-accent hover:bg-aurum-accent/10 transition disabled:opacity-40"
          >
            {busy ? "Memproses..." : "Bagikan PDF"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
