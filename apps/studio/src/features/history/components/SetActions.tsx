import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { MoreHorizontal, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { type GenerationSet, publishPlan, usePublishSet } from "../hooks";

function MoreMenu({ onTransfer }: { onTransfer: () => void }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        aria-label="Aksi lain"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute right-0 z-40 mt-2 w-48 rounded-[var(--radius-md)] border border-aurum-border bg-aurum-surface p-1 shadow-[var(--shadow-md)]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onTransfer();
              }}
              className="w-full rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm text-aurum-text hover:bg-aurum-surface-raised"
            >
              Pindah Produk
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function SetActions({ set, onTransfer }: { set: GenerationSet; onTransfer: () => void }) {
  const { publish, publishing } = usePublishSet();

  async function handlePublish() {
    const plan = publishPlan(set);
    if (!plan.ok) {
      toast.error(plan.error);
      return;
    }
    const ok = await confirmDialog({
      title: "Pasang di katalog Deera?",
      description: `Foto produk "${set.product_kode}" yang tampil di katalog akan diganti dengan hasil set ini. Pastikan hasilnya sudah dicek.`,
      confirmLabel: "Ya, pasang",
      danger: true,
    });
    if (!ok) return;
    try {
      await publish({ generationSetId: set.id, imageIds: plan.imageIds });
      toast.success(`"${set.product_kode}" sudah terpasang di katalog`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memasang di katalog");
    }
  }

  if (!set.product_kode) return null;
  return (
    <div className="flex items-center gap-2">
      {!set.published_at && (
        <Button size="sm" loading={publishing} onClick={handlePublish}>
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
          Pasang di Katalog
        </Button>
      )}
      <MoreMenu onTransfer={onTransfer} />
    </div>
  );
}
