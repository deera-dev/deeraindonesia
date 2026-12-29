import { useProducts } from "@deera/shared/features/products/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useMemo, useState } from "react";
import { useBatches } from "../produksi-record/hooks";
import {
  addMissingWarna,
  type BahanDraft,
  bahanActions,
  bahanFromOption,
  buildHppPayloads,
  draftBahan,
  emptySpreadOf,
  entryFromTemplate,
  newProdukEntry,
  type ProdukEntry,
} from "./formUtils";
import { useBahanOptionsQuery, useHppConfigQuery, useHppTemplatesQuery } from "./queries";
import type { BahanOption, HppTemplate, SaveHppTemplatePayload } from "./schema";
import { copyBahan, copyCosts, similarTemplates } from "./similarUtils";
import { getBatchSiblingKodes, hasHpp, produksiTotalPcsByKode } from "./utils";

/** Either a saved HPP to correct, or codes to fill for the first time. */
export type HppFormStart = { tpl: HppTemplate } | { kodes: string[] };

const warnasOf = (
  products: { kode: string; warna?: string[] | null }[] | undefined,
  kode: string,
) => (products?.find((p) => p.kode === kode)?.warna ?? []).filter((w) => w && w !== "_");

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
  const warnas = useMemo(
    () => [...new Set(kodesKey.split(",").flatMap((kode) => warnasOf(products, kode)))],
    [kodesKey, products],
  );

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

  function editExtra(kode: string, change: (extra: BahanDraft[]) => BahanDraft[]) {
    setIsTouched(true);
    setProdukList((prev) =>
      prev.map((p) => (p.kode === kode ? { ...p, extra_bahan: change(p.extra_bahan) } : p)),
    );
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
    bahanAt: (idx: number) =>
      bahanActions(
        (change) => editBahan(idx, change),
        () => {
          setIsTouched(true);
          setBahanItems((prev) => prev.filter((_, i) => i !== idx));
        },
        warnas,
      ),
    /** From a fabric already in the form, or a bought one the shared spread doesn't use. */
    addExtraSpread: (kode: string, source: BahanDraft | BahanOption) =>
      editExtra(kode, (extra) => [
        ...extra,
        "_type" in source
          ? bahanFromOption(source, false, [])
          : emptySpreadOf(source, warnasOf(products, kode)),
      ]),
    extraSpreadAt: (kode: string, idx: number) =>
      bahanActions(
        (change) => editExtra(kode, (extra) => extra.map((b, i) => (i === idx ? change(b) : b))),
        () => editExtra(kode, (extra) => extra.filter((_, i) => i !== idx)),
        warnasOf(products, kode),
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
