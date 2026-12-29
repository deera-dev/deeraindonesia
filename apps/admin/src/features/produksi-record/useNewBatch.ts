import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { warnBatchResult } from "./batchToasts";
import { useCreateBatchesMutation } from "./queries";
import type { BatchEntryInput } from "./schema";
import { type BatchPrefill, type ProductKode, useBatchEntries } from "./useBatchEntries";
import { useBatchInfo } from "./useBatchInfo";
import { batchErrorText, PartialBatchError } from "./utils";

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
    const keys = draft.entries.map((e) => e._key);
    setSaving(true);
    try {
      const result = await createBatches({
        entries,
        shared: {
          sampelId: prefill?.sampelId ?? null,
          ...info.fields,
          bahanList: draft.bahanList,
        },
      });
      invalidateProducts();
      warnBatchResult(info.batchNo, result);
      toast.success(
        entries.length > 1
          ? `${entries.length} kode kesimpan di batch ${info.batchNo}.`
          : `Batch ${info.batchNo} kesimpan.`,
      );
      await onSaved();
    } catch (e) {
      let message = batchErrorText("menyimpan batch", e);
      if (e instanceof PartialBatchError) {
        const saved = entries.slice(0, e.saved).map((x) => x.kode);
        message = `${saved.join(", ")} udah kesimpan, yang masih di sini belum. ${message}`;
        draft.dropSaved(keys.slice(0, e.saved));
        invalidateProducts();
        warnBatchResult(info.batchNo, e.result);
      }
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return { draft, info, saving, error, save };
}
