import SuratJalanPreview from "@deera/shared/components/SuratJalanPreview";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { downloadSuratJalanPdf, shareSuratJalanPdf } from "@deera/shared/lib/suratJalanPdf";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { CmtKasbonRow, KirimGroup } from "../schema";
import {
  buildInvoiceCmt,
  buildInvoiceCmtName,
  buildInvoiceCmtSpec,
  groupRowsByKode,
} from "../utils";

function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${(Number(n) || 0).toLocaleString("id-ID")}`;
}

function toFileName(name: string | null | undefined): string {
  const safe = (name ?? "").replace(/[^A-Za-z0-9 ._-]+/g, "").trim();
  return safe || "invoice-cmt";
}

export default function InvoiceCmtModal({
  group,
  kasbonRows = [],
  dibayar = false,
  onClose,
}: {
  group: KirimGroup | null;
  kasbonRows?: CmtKasbonRow[];
  dibayar?: boolean;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const inv = useMemo(
    () => (group ? buildInvoiceCmt(group, kasbonRows, { dibayar }) : null),
    [group, kasbonRows, dibayar],
  );
  const spec = useMemo(() => (group && inv ? buildInvoiceCmtSpec(group, inv) : null), [group, inv]);
  const docName =
    group && inv ? buildInvoiceCmtName(group.namaVendor, groupRowsByKode(inv.lines)) : "";

  useBackButtonClose(!!group, onClose);

  useEffect(() => {
    if (!group) return;
    const prevTitle = document.title;
    document.title = docName;
    return () => {
      document.title = prevTitle;
    };
  }, [group, docName]);

  if (!group || !inv || !spec) return null;

  const fname = `${toFileName(docName)}.pdf`;
  const shareText = `Invoice CMT\n${spec.no}\nVendor: ${group.namaVendor}\nTotal ditransfer: ${fmtRp(inv.totalTransfer)}`;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error("PDF invoice tidak bisa dibuat. Coba lagi.");
      console.error("Invoice CMT gagal:", err);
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
            <span className="text-sm text-aurum-text font-semibold">Invoice CMT</span>
            <span className="ml-2 text-xs text-aurum-accent font-mono">{group.kirimNo}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup invoice"
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl leading-none"
          >
            ✕
          </button>
        </div>

        <div
          data-testid="invoice-cmt-body"
          className="overflow-y-auto [scrollbar-gutter:stable] flex-1 bg-white"
        >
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
            onClick={() => run(() => shareSuratJalanPdf(spec, fname, shareText, docName))}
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
