import { useProducts } from "@deera/shared/features/products/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useMemo, useState } from "react";
import { useBatches } from "../produksi-record/hooks";
import {
  addMissingWarna,
  type BahanDraft,
  bahanFromOption,
  buildHppPayloads,
  draftBahan,
  entryFromTemplate,
  newProdukEntry,
  type ProdukEntry,
  recompute,
  setJenis,
  withWarnaQtys,
} from "./formUtils";
import { useBahanOptionsQuery, useHppConfigQuery, useHppTemplatesQuery } from "./queries";
import type { BahanOption, HppTemplate, SaveHppTemplatePayload } from "./schema";
import { copyBahan, copyCosts, similarTemplates } from "./similarUtils";
import { getBatchSiblingKodes, hasHpp, produksiTotalPcsByKode } from "./utils";

/** Either a saved HPP to correct, or codes to fill for the first time. */
export type HppFormStart = { tpl: HppTemplate } | { kodes: string[] };

export function useHppForm(
  start: HppFormStart,
  onSave: (payloads: SaveHppTemplatePayload[]) => Promise<unknown>,
) {
  const editing = "tpl" in start ? start.tpl : null;
  const products = useProducts().products ?? undefined;
  const { batches } = useBatches();
  const { data: templates = [] } = useHppTemplatesQuery();
  const { data: config = {} } = useHppConfigQuery();
  const { data: bahanOptions = [] } = useBahanOptionsQuery();
  const templateOf = (kode: string) => templates.find((t) => t.kode_produk === kode);
  /** Saved costs when there are any: a row with only fabrics isn't filled in yet. */
  const entryOf = (kode: string) => {
    const tpl = templateOf(kode);
    return tpl && hasHpp(tpl) ? entryFromTemplate(tpl) : newProdukEntry(kode);
  };
  const siblings = editing ? getBatchSiblingKodes(batches, editing.kode_produk) : [];
  const onlyFabrics = siblings.filter((kode) => {
    const tpl = templateOf(kode);
    return tpl !== undefined && !hasHpp(tpl);
  });

  const [produkList, setProdukList] = useState<ProdukEntry[]>(() => {
    if (!editing) return "kodes" in start ? start.kodes.map(newProdukEntry) : [];
    const together = siblings.filter((kode) => !onlyFabrics.includes(kode));
    return [entryFromTemplate(editing), ...together.map(entryOf)];
  });
  const [bahanItems, setBahanItems] = useState<BahanDraft[]>(() =>
    draftBahan(
      (editing ?? ("kodes" in start ? templateOf(start.kodes[0] ?? "") : null))?.bahan_items,
    ),
  );
  const [copiedFrom, setCopiedFrom] = useState("");
  const [isTouched, setIsTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const kodes = produkList.map((p) => p.kode);
  const kodesKey = kodes.join(",");
  const warnas = useMemo(() => {
    const all = new Set<string>();
    for (const kode of kodesKey.split(",")) {
      for (const w of products?.find((p) => p.kode === kode)?.warna ?? []) {
        if (w && w !== "_") all.add(w);
      }
    }
    return [...all];
  }, [kodesKey, products]);

  useEffect(() => {
    setBahanItems((prev) => addMissingWarna(prev, warnas));
  }, [warnas]);

  const input = {
    bahanItems,
    produksiTotalByKode: useMemo(() => produksiTotalPcsByKode(batches), [batches]),
    config,
  };

  function editBahan(idx: number, change: (b: BahanDraft) => BahanDraft) {
    setIsTouched(true);
    setBahanItems((prev) => prev.map((b, i) => (i === idx ? change(b) : b)));
  }

  async function save() {
    setError("");
    setSaving(true);
    try {
      await onSave(buildHppPayloads(produkList, input));
    } catch (e) {
      setError(friendlyError("menyimpan HPP", e));
    } finally {
      setSaving(false);
    }
  }

  return {
    editing,
    products: products ?? [],
    templates,
    config,
    bahanOptions,
    produkList,
    bahanItems,
    input,
    copiedFrom,
    isTouched,
    saving,
    error,
    save,
    similar: editing
      ? []
      : similarTemplates(templates, kodes, getBatchSiblingKodes(batches, kodes[0])),
    /** Cut together with the opened code but still without HPP: saved only when added. */
    leftOut: onlyFabrics.filter((kode) => !kodes.includes(kode)),
    addProduk: (kode: string) => setProdukList((prev) => [...prev, entryOf(kode)]),
    removeProduk: (kode: string) => setProdukList((prev) => prev.filter((p) => p.kode !== kode)),
    patchProduk: (kode: string, patch: Partial<ProdukEntry>) => {
      setIsTouched(true);
      setProdukList((prev) => prev.map((p) => (p.kode === kode ? { ...p, ...patch } : p)));
    },
    addBahan: (opt: BahanOption) => {
      setIsTouched(true);
      setBahanItems((prev) => [...prev, bahanFromOption(opt, prev.length === 0, warnas)]);
    },
    removeBahan: (idx: number) => {
      setIsTouched(true);
      setBahanItems((prev) => prev.filter((_, i) => i !== idx));
    },
    patchBahan: (idx: number, patch: Partial<BahanDraft>) =>
      editBahan(idx, (b) =>
        recompute({ ...b, ...("harga_satuan" in patch && { priceFrom: undefined }), ...patch }),
      ),
    setBahanJenis: (idx: number, jenis: "motif" | "tambahan") =>
      editBahan(idx, (b) => setJenis(b, jenis, warnas)),
    setWarnaQty: (idx: number, wIdx: number, qty: string) =>
      editBahan(idx, (b) =>
        withWarnaQtys(
          b,
          (b.warna_qtys ?? []).map((w, i) => (i === wIdx ? { ...w, qty } : w)),
        ),
      ),
    /** Fills the form only. Fabrics copied from another code before are replaced. */
    copyFrom: (tpl: HppTemplate) => {
      const recorded = draftBahan(templateOf(kodes[0] ?? "")?.bahan_items);
      setBahanItems(addMissingWarna(copyBahan(recorded, tpl, warnas), warnas));
      setProdukList((prev) => prev.map((p) => copyCosts(p, tpl)));
      setCopiedFrom(tpl.kode_produk);
      setIsTouched(false);
    },
  };
}

export type HppFormState = ReturnType<typeof useHppForm>;
