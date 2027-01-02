import type { FinishingItem, GajiFinishing, NumLike } from "./schema";
import { calcKancingQty, calcLubangQty, deriveKancingPerPcs, newProduk } from "./utils";

/** One product in the form. "" means: keep what is saved in _o. */
export interface FinishingDraft {
  _o?: FinishingItem;
  kode_produk: string;
  jumlah: string;
  kancing_per_pcs: string;
  pakai_lubang: boolean;
  lubang_per_pcs: string;
}

export function draftsFromFinishing(initial: GajiFinishing | null | undefined): FinishingDraft[] {
  return initial?.items?.length
    ? initial.items.map((it) => ({
        _o: it,
        kode_produk: it.kode_produk ?? "",
        jumlah: "",
        kancing_per_pcs: "",
        pakai_lubang: it.pakai_lubang ?? false,
        lubang_per_pcs: "",
      }))
    : [];
}

export const draftKode = (it: FinishingDraft) => it.kode_produk || it._o?.kode_produk || "";

export const draftFor = (kode: string, pcs: number): FinishingDraft => ({
  ...newProduk(),
  kode_produk: kode,
  jumlah: String(pcs),
});

/** Exactly as a tap on the code put it in, so another tap may take it out. */
export const isUntouched = (it: FinishingDraft, pcs: number) =>
  !it._o && it.jumlah === String(pcs) && !it.kancing_per_pcs && !it.pakai_lubang;

export function deriveItem(it: FinishingDraft, kancingHppByKode: Record<string, NumLike> = {}) {
  const jumlah = it.jumlah !== "" ? Number(it.jumlah) || 0 : Number(it._o?.jumlah) || 0;
  const kode = draftKode(it);
  const kancingPerPcs =
    it.kancing_per_pcs !== ""
      ? Number(it.kancing_per_pcs) || 0
      : deriveKancingPerPcs(it._o) || Number(kancingHppByKode[kode]) || 0;
  const pakaiLubang = it.pakai_lubang ?? false;
  const lubangPerPcsRaw =
    it.lubang_per_pcs !== "" ? Number(it.lubang_per_pcs) || 0 : Number(it._o?.lubang_per_pcs) || 0;
  return {
    kode_produk: kode,
    jumlah,
    kancing_per_pcs: kancingPerPcs,
    kancing_qty: calcKancingQty(jumlah, kancingPerPcs),
    pakai_lubang: pakaiLubang,
    lubang_per_pcs: pakaiLubang ? lubangPerPcsRaw : 0,
    lubang_qty: calcLubangQty(jumlah, lubangPerPcsRaw, pakaiLubang),
  };
}
