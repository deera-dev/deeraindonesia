import { toast } from "@deera/shared/features/toast/hooks";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Input } from "../../../shared/components/ui/Field";
import {
  type GenerationSet,
  type TransferTarget,
  transferConfirmText,
  useTransferSet,
  useTransferTargets,
} from "../hooks";

export function TransferPanel({ set, onClose }: { set: GenerationSet; onClose: () => void }) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const { targets, searching, error } = useTransferTargets(search, set.product_kode);
  const { transfer, transferring } = useTransferSet();

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input), 250);
    return () => clearTimeout(timer);
  }, [input]);

  async function handlePick(target: TransferTarget) {
    const ok = await confirmDialog({
      title: "Pindah ke produk lain?",
      description: transferConfirmText(set, target),
      confirmLabel: "Ya, pindahkan",
      danger: true,
    });
    if (!ok) return;
    try {
      const result = await transfer({ generationSetId: set.id, newKode: target.kode });
      if (result.republished) {
        toast.success(`Set dipindah dan dipasang ulang di katalog "${result.newKode}"`);
      } else {
        toast.success(`Set dipindah ke "${result.newKode}"`);
        if (result.republishSkippedReason) toast.error(result.republishSkippedReason);
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memindahkan set");
    }
  }

  return (
    <div className="mb-4 rounded-lg border border-aurum-border bg-aurum-surface-raised p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-aurum-text">Pindah set ini ke kode produk lain</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="flex h-6 w-6 items-center justify-center rounded-md text-aurum-text-muted hover:bg-aurum-surface hover:text-aurum-text"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mb-3 text-xs text-aurum-text-muted">
        Salah masukin kode saat generate? Pindahkan set ini (sekarang di "{set.product_kode}") ke
        kode yang benar. Foto tidak digenerate ulang.
      </p>
      <div className="relative mb-2 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aurum-text-muted" />
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Cari kode atau nama produk tujuan..."
          aria-label="Cari produk tujuan"
          className="pl-9"
        />
      </div>
      {error ? (
        <p className="text-xs text-aurum-danger">Gagal mencari produk. Coba lagi.</p>
      ) : searching && targets.length === 0 ? (
        <p className="text-xs text-aurum-text-muted">Mencari...</p>
      ) : search.trim() && targets.length === 0 ? (
        <p className="text-xs text-aurum-text-muted">Tidak ada produk yang cocok.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {targets.map((p) => (
            <button
              key={p.kode}
              type="button"
              disabled={transferring}
              onClick={() => handlePick(p)}
              className="flex items-center justify-between gap-2 rounded-md border border-aurum-border-strong bg-aurum-surface px-3 py-2 text-left text-xs hover:border-aurum-accent/60 hover:bg-aurum-accent/5 disabled:opacity-50"
            >
              <span className="font-medium text-aurum-text">{p.kode}</span>
              <span className="truncate text-aurum-text-muted">{p.nama}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
