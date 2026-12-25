import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { UploadCloud } from "lucide-react";
import { MoreMenu } from "../../../shared/components/MoreMenu";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { type GenerationSet, publishPlan, usePublishSet } from "../hooks";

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
      <MoreMenu items={[{ label: "Pindah Produk", onSelect: onTransfer }]} />
    </div>
  );
}
