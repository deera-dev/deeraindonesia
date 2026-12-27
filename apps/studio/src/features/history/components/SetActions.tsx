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
    const again = !!set.published_at;
    const ok = await confirmDialog({
      title: again ? "Pasang ulang di katalog Deera?" : "Pasang di katalog Deera?",
      description: again
        ? `Foto produk "${set.product_kode}" di katalog diganti dengan isi set ini sekarang. Hasil pasang sebelumnya ditimpa, tidak jadi dobel.`
        : `Foto produk "${set.product_kode}" yang tampil di katalog akan diganti dengan hasil set ini. Pastikan hasilnya sudah dicek.`,
      confirmLabel: again ? "Ya, pasang ulang" : "Ya, pasang",
      danger: true,
    });
    if (!ok) return;
    try {
      await publish({ generationSetId: set.id, imageIds: plan.imageIds });
      toast.success(
        again
          ? `"${set.product_kode}" sudah dipasang ulang di katalog`
          : `"${set.product_kode}" sudah terpasang di katalog`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memasang di katalog");
    }
  }

  if (!set.product_kode) return null;
  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant={set.published_at ? "outline" : "primary"}
        loading={publishing}
        onClick={handlePublish}
      >
        <UploadCloud className="h-4 w-4" aria-hidden="true" />
        {set.published_at ? "Pasang Ulang" : "Pasang di Katalog"}
      </Button>
      <MoreMenu items={[{ label: "Pindah Produk", onSelect: onTransfer }]} />
    </div>
  );
}
