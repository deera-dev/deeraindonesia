import { useEffect, useState } from "react";
import type { BahanOption } from "../produksi-hpp/schema";
import { splitWarna, suggestKode } from "../produksi-sampel/hooks";
import { fetchHppTemplate } from "./api";
import type { BatchEntryInput } from "./schema";
import {
  buildKode,
  type DraftEntry,
  entryTotalKain,
  newEntry,
  parseKode,
  toBatchSizes,
  visibleQty,
} from "./utils";

export interface BatchPrefill {
  sampelId: string;
  kode?: string | null;
  kodeBahan?: string | null;
  sizes?: string[];
  warna?: string[];
}

export type ProductKode = { kode: string; bahan?: string | null };

const isKode = (kode: string) => /^D-\w+-[A-Z]+$/i.test(kode);
export const bahanKey = (b: BahanOption) => `${b._type}-${b.id}`;

function prefillEntry(p: BatchPrefill): DraftEntry {
  const base = newEntry();
  const { angka, bahan } = parseKode(p.kode);
  return {
    ...base,
    kodeAngka: angka,
    kodeBahan: bahan || (p.kodeBahan ?? "").toUpperCase(),
    variants: base.variants.map((v) => ({ ...v, aktif: (p.sizes ?? []).includes(v.size) })),
  };
}

/** Colors already chosen plus the ones still being typed. */
export function useWarna(initial: string[]) {
  const [list, setList] = useState(initial);
  const [text, setText] = useState("");
  const warna = [...list, ...splitWarna(text).filter((w) => !list.includes(w))];
  return {
    list,
    text,
    setText,
    warna,
    columns: warna.length > 0 ? warna : ["_"],
    commit: () => {
      setList(warna);
      setText("");
    },
    /** Takes the color that is being typed from the known ones. */
    pick: (w: string) => {
      const typed = splitWarna(text.slice(0, text.lastIndexOf(",") + 1));
      setList((prev) => [...new Set([...prev, ...typed, w.toUpperCase()])]);
      setText("");
    },
    remove: (w: string) => setList((prev) => prev.filter((x) => x !== w)),
  };
}

/** The codes cut in one go: they share colors, fabric, fabric letters and the default wage. */
export function useBatchEntries({
  prefill,
  products,
  startEmpty,
}: {
  prefill?: BatchPrefill | null;
  products: ProductKode[];
  startEmpty?: boolean;
}) {
  const [first] = useState(() => (prefill ? prefillEntry(prefill) : newEntry()));
  const [entries, setEntries] = useState<DraftEntry[]>(startEmpty ? [] : [first]);
  const warna = useWarna(
    (prefill?.warna ?? []).filter((w) => w && w !== "_").map((w) => w.toUpperCase()),
  );
  const [bahanList, setBahanList] = useState<BahanOption[]>([]);
  const [huruf, setHurufState] = useState(first.kodeBahan);
  const [suggestedHuruf, setSuggestedHuruf] = useState("");
  const [sharedUpah, setSharedUpah] = useState("");
  // A new batch with one code shows a single wage field, so that is the code's own wage.
  const upah = !startEmpty && entries.length === 1 ? entries[0]!.upahJahit : sharedUpah;

  useEffect(() => {
    for (const entry of entries) {
      const kode = buildKode(entry.kodeAngka, entry.kodeBahan);
      if (!isKode(kode) || entry.templateFetched === kode) continue;
      const patch = (updates: Partial<DraftEntry>) =>
        setEntries((prev) =>
          prev.map((e) =>
            e._key === entry._key && buildKode(e.kodeAngka, e.kodeBahan) === kode
              ? { ...e, ...updates }
              : e,
          ),
        );
      patch({ loadingTpl: true, templateFetched: kode, template: null });
      fetchHppTemplate(kode).then((t) => patch({ template: t ?? false, loadingTpl: false }));
    }
  }, [entries]);

  const update = (key: number, updates: Partial<DraftEntry>) =>
    setEntries((prev) => prev.map((e) => (e._key === key ? { ...e, ...updates } : e)));

  function setHuruf(value: string) {
    const next = value.toUpperCase().replace(/[^A-Z]/g, "");
    setHurufState(next);
    setEntries((prev) => prev.map((e) => ({ ...e, kodeBahan: next })));
  }

  function setUpah(value: string) {
    setEntries((prev) => prev.map((e) => (e.upahJahit === upah ? { ...e, upahJahit: value } : e)));
    setSharedUpah(value);
  }

  /** The first fabric names the code. Letters typed by hand are never replaced. */
  function suggestFrom(option: BahanOption) {
    const suggested = suggestKode(products, option.nama_bahan);
    if (huruf === "" || huruf === suggestedHuruf) {
      setHuruf(suggested.huruf);
      setSuggestedHuruf(suggested.huruf);
    }
    setEntries((prev) =>
      prev.map((e, i) =>
        i === 0 && !e.kodeAngka && !startEmpty ? { ...e, kodeAngka: suggested.angka } : e,
      ),
    );
  }

  function addBahan(option: BahanOption) {
    if (bahanList.some((b) => bahanKey(b) === bahanKey(option))) return;
    setBahanList((prev) => [...prev, option]);
    if (bahanList.length === 0) suggestFrom(option);
  }

  function removeBahan(option: BahanOption) {
    const left = bahanList.filter((b) => bahanKey(b) !== bahanKey(option));
    setBahanList(left);
    if (left[0] && left[0] !== bahanList[0]) suggestFrom(left[0]);
  }

  function add() {
    setSharedUpah(upah);
    setEntries((prev) => [...prev, { ...newEntry(), kodeBahan: huruf, upahJahit: upah }]);
  }

  const dropEntries = (keys: number[]) =>
    setEntries((prev) => prev.filter((e) => !keys.includes(e._key)));

  const activeSizes = (entry: DraftEntry) =>
    entry.variants.filter((v) => v.aktif).map((v) => v.size);

  const totalOf = (entry: DraftEntry) =>
    entryTotalKain({
      ...entry,
      qtyMap: visibleQty(entry.qtyMap, activeSizes(entry), warna.columns),
    });

  function toInput(entry: DraftEntry, label: string): BatchEntryInput {
    const kode = buildKode(entry.kodeAngka, entry.kodeBahan);
    if (!entry.kodeAngka.trim() || !entry.kodeBahan.trim())
      throw new Error(`${label}: kodenya belum lengkap.`);
    const activeVariants = entry.variants.filter((v) => v.aktif);
    if (activeVariants.length === 0) throw new Error(`${kode}: pilih ukurannya dulu.`);
    const totalKain = totalOf(entry);
    if (totalKain === 0) throw new Error(`${kode}: isi jumlahnya dulu, minimal 1.`);
    return {
      kode,
      bahan: (bahanList[0]?.nama_bahan ?? "").trim(),
      activeVariants,
      warnaList: warna.warna,
      sizes: toBatchSizes(entry.qtyMap, activeSizes(entry), warna.columns),
      totalKain,
      template: entry.template || null,
      upahJahit: Number(entry.upahJahit) || 0,
    };
  }

  return {
    entries,
    warna,
    huruf,
    setHuruf,
    upah,
    setUpah,
    bahanList,
    addBahan,
    removeBahan,
    add,
    remove: (key: number) => dropEntries([key]),
    dropSaved: dropEntries,
    update,
    totalOf,
    total: entries.reduce((n, e) => n + totalOf(e), 0),
    toInputs: (label: string) => entries.map((e, i) => toInput(e, `${label} ${i + 1}`)),
  };
}

export type BatchEntries = ReturnType<typeof useBatchEntries>;
