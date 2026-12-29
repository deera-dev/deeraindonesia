import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCreateBatchesMutation } from "./queries";
import type { BatchEntryInput } from "./schema";
import { type BatchPrefill, type ProductKode, useBatchEntries } from "./useBatchEntries";
import { useBatchInfo } from "./useBatchInfo";

export function useNewBatch({
  prefill,
  products,
  onSaved,
}: {
  prefill?: BatchPrefill | null;
  products: ProductKode[];
  onSaved: () => unknown;
}) {
  const invalidateProducts = useInvalidateProducts();
  const { mutateAsync: createBatches } = useCreateBatchesMutation();
  const draft = useBatchEntries({ prefill, products });
  const info = useBatchInfo();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setError("");
    let entries: BatchEntryInput[];
    try {
      entries = draft.toInputs("Produk");
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setSaving(true);
    try {
      const { failures } = await createBatches({
        entries,
        shared: {
          sampelId: prefill?.sampelId ?? null,
          ...info.fields,
          bahanList: draft.bahanList,
        },
      });
      invalidateProducts();
      if (failures.length > 0) {
        toast.warn(
          `Batch ${info.batchNo} kesimpan, tapi kartu jahit ${failures.join(", ")} gagal dibuat. Buka lagi batchnya lalu Simpan buat coba ulang.`,
        );
      }
      toast.success(
        entries.length > 1
          ? `${entries.length} kode kesimpan di batch ${info.batchNo}.`
          : `Batch ${info.batchNo} kesimpan.`,
      );
      await onSaved();
    } catch (e) {
      const message = friendlyError("menyimpan batch", e);
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return { draft, info, saving, error, save };
}
