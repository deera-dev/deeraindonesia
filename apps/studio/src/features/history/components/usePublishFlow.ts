import { toast } from "@deera/shared/features/toast/hooks";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import {
  type GenerationSet,
  publishPlan,
  publishWarnaText,
  useProductColors,
  usePublishSet,
} from "../hooks";

/** Asks first, then puts the set in the catalog. */
export function usePublishFlow(set: GenerationSet) {
  const { publish, publishing } = usePublishSet();
  const colors = useProductColors(set.product_kode);

  async function run() {
    const plan = publishPlan(set);
    if (!plan.ok) {
      toast.error(plan.error);
      return;
    }
    const again = !!set.published_at;
    const ok = await confirmDialog({
      title: again ? "Pasang ulang di katalog Deera?" : "Pasang di katalog Deera?",
      description: `${
        again
          ? `Foto produk "${set.product_kode}" di katalog diganti dengan isi set ini sekarang. Hasil pasang sebelumnya ditimpa, tidak jadi dobel.`
          : `Foto produk "${set.product_kode}" yang tampil di katalog akan diganti dengan hasil set ini. Pastikan hasilnya sudah dicek.`
      } ${publishWarnaText(set, colors)}`.trim(),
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

  return { run, publishing };
}
