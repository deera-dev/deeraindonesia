import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useState } from "react";
import { fetchHppTemplate } from "./api";
import { useUpdateBatchMutation } from "./queries";
import type { BatchEntryInput, HppTemplate, ProduksiBatch } from "./schema";
import { type ProductKode, useBatchEntries, useWarna } from "./useBatchEntries";
import { useBatchInfo } from "./useBatchInfo";
import {
  buildKode,
  initQtyMap,
  initVariants,
  initWarnaList,
  parseKode,
  type QtyMap,
  sizesTotal,
  toBatchSizes,
} from "./utils";

const isKode = (kode: string) => /^D-\w+-[A-Z]+$/i.test(kode);

export function useBatchEdit({
  initial,
  products,
  onSaved,
}: {
  initial: ProduksiBatch;
  products: ProductKode[];
  onSaved: () => unknown;
}) {
  const invalidateProducts = useInvalidateProducts();
  const { mutateAsync: updateBatch } = useUpdateBatchMutation();
  const info = useBatchInfo(initial);
  const extra = useBatchEntries({ products, startEmpty: true });

  const [kodeParts, setKodeParts] = useState(() => parseKode(initial.kode_produk));
  const [variants, setVariants] = useState(() => initVariants(initial.sizes));
  const warna = useWarna(initWarnaList(initial.sizes));
  const [qtyMap, setQtyMap] = useState<QtyMap>(() => initQtyMap(initial.sizes));
  const [upah, setUpah] = useState((initial.upah_jahit ?? 0) > 0 ? String(initial.upah_jahit) : "");
  const [template, setTemplate] = useState<HppTemplate | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const kode = buildKode(kodeParts.angka, kodeParts.bahan);
  const activeSizes = variants.filter((v) => v.aktif).map((v) => v.size);
  const sizes = toBatchSizes(qtyMap, activeSizes, warna.columns);
  const total = sizesTotal(sizes);

  useEffect(() => {
    if (!isKode(kode)) {
      setTemplate(null);
      return;
    }
    let current = true;
    setLoadingTemplate(true);
    fetchHppTemplate(kode).then((t) => {
      if (!current) return;
      setTemplate(t);
      setLoadingTemplate(false);
    });
    return () => {
      current = false;
    };
  }, [kode]);

  function usedFabric() {
    const source = (initial.hpp_snapshot as Pick<HppTemplate, "bahan_items"> | null) ?? template;
    return (
      source?.bahan_items?.map((b) => ({
        nama_bahan: b.nama_bahan,
        kode_bahan: b.kode_bahan ?? "",
        satuan: b.satuan,
        jumlah: Math.round((Number(b.qty_per_baju) || 0) * total * 100) / 100,
      })) ??
      initial.bahan_dipakai ??
      []
    );
  }

  async function save() {
    setError("");
    let extraEntries: BatchEntryInput[];
    try {
      if (!kodeParts.angka.trim() || !kodeParts.bahan.trim())
        throw new Error("Lengkapi kodenya dulu, misalnya D-118-RTW.");
      if (activeSizes.length === 0) throw new Error("Pilih ukurannya dulu.");
      if (total === 0) throw new Error("Isi jumlahnya dulu, minimal 1.");
      extraEntries = extra.toInputs("Produk tambahan");
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setSaving(true);
    try {
      const { jahitCardsError, extraFailures } = await updateBatch({
        payload: {
          initial,
          kode,
          totalKain: total,
          sizes,
          bahanDipakai: usedFabric(),
          upahJahit: Number(upah) || 0,
          ...info.fields,
        },
        extraEntries,
        shared: { ...info.fields, bahanList: extra.bahanList },
      });
      invalidateProducts();
      const failed = [...(jahitCardsError ? [kode] : []), ...(extraFailures ?? [])];
      if (failed.length > 0) {
        toast.warn(
          `Batch ${info.batchNo} kesimpan, tapi kartu jahit ${failed.join(", ")} gagal dibuat. Buka lagi batchnya lalu Simpan buat coba ulang.`,
        );
      }
      toast.success(`Batch ${info.batchNo} kesimpan.`);
      await onSaved();
    } catch (e) {
      const message = friendlyError("menyimpan batch", e);
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return {
    info,
    extra,
    kode,
    kodeParts,
    setKodeParts,
    variants,
    toggleSize: (size: string) =>
      setVariants((prev) => prev.map((v) => (v.size === size ? { ...v, aktif: !v.aktif } : v))),
    activeSizes,
    warna,
    qtyMap,
    setQtyMap,
    upah,
    setUpah,
    total,
    template,
    loadingTemplate,
    saving,
    error,
    save,
  };
}
