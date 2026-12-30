import { FilterBar, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useEffect, useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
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
    <Modal
      open
      compact
      closeOnBack
      title="Pindah ke kode lain"
      subtitle={`Sekarang ${set.product_kode}`}
      onClose={onClose}
    >
      <FilterBar
        search={input}
        onSearch={setInput}
        placeholder="Cari kode atau bahan produk tujuan"
        words={targets.map((t) => t.kode)}
      />
      <div className="min-h-40 pt-3">
        {error ? (
          <p className="text-sm text-aurum-danger">Gagal mencari produk. Coba lagi.</p>
        ) : searching && targets.length === 0 ? (
          <p className="text-sm text-aurum-text-muted">Mencari...</p>
        ) : search.trim() && targets.length === 0 ? (
          <p className="text-sm text-aurum-text-muted">Tidak ada produk yang cocok.</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {targets.map((p) => (
              <button
                key={p.kode}
                type="button"
                disabled={transferring}
                onClick={() => handlePick(p)}
                className="flex min-h-11 flex-col justify-center rounded-[var(--radius-sm)] bg-aurum-surface-raised px-4 py-2 text-left text-base hover:bg-aurum-border disabled:opacity-50"
              >
                <span className="font-bold text-aurum-text">{p.kode}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
