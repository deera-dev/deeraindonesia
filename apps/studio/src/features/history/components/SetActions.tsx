import { toast } from "@deera/shared/features/toast/hooks";
import { ArrowLeftRight, UploadCloud } from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { type GenerationSet, publishPlan, usePublishSet } from "../hooks";

export function SetActions({
  set,
  onToggleTransfer,
}: {
  set: GenerationSet;
  onToggleTransfer: () => void;
}) {
  const { publish, publishing } = usePublishSet();

  async function handlePublish() {
    const plan = publishPlan(set);
    if (!plan.ok) {
      toast.error(plan.error);
      return;
    }
    const ok = await confirmDialog({
      title: "Publish ke katalog Deera?",
      description: `Foto produk "${set.product_kode}" yang tampil publik di katalog akan diganti dengan hasil set ini. Pastikan hasilnya sudah dicek.`,
      confirmLabel: "Ya, publish",
      danger: true,
    });
    if (!ok) return;
    try {
      await publish({ generationSetId: set.id, imageIds: plan.imageIds });
      toast.success(`"${set.product_kode}" berhasil dipublish ke katalog`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Publish ke katalog gagal");
    }
  }

  if (!set.product_kode) return null;
  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={onToggleTransfer}>
        <ArrowLeftRight className="h-4 w-4" />
        Pindah Produk
      </Button>
      {!set.published_at && (
        <Button type="button" size="sm" loading={publishing} onClick={handlePublish}>
          <UploadCloud className="h-4 w-4" />
          Publish ke Katalog
        </Button>
      )}
    </>
  );
}
