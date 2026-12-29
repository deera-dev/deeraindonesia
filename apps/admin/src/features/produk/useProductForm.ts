import type { Product } from "@deera/shared/features/products/schema";
import { buildKode } from "@deera/shared/lib/constants";
import { useState } from "react";
import type { ImageState } from "./components/ImageSection";
import type { VideoFieldState } from "./components/VideoSection";
import { useSaveProduct, useStokWarnaByKode } from "./hooks";
import { totalStok } from "./utils";

export type ProductFormProduct = Pick<
  Product,
  | "kode"
  | "bahan"
  | "hpp"
  | "variants"
  | "warna"
  | "image"
  | "seri_warna"
  | "detail"
  | "video"
  | "discontinued"
>;

const urlState = (url: string | null | undefined) => (url ? { type: "url" as const, url } : null);

export function useProductForm(
  product: ProductFormProduct | null,
  onSaved: (message: string) => void,
) {
  const isEdit = !!product;
  const [originalKode] = useState(product?.kode ?? "");
  const saveProduct = useSaveProduct();

  const parsedParts = product?.kode?.match(/^D-(\d+)-(.+)$/) ?? [];
  const [kodeAngka, setKodeAngka] = useState(parsedParts[1] ?? "");
  const [kodeBahan, setKodeBahan] = useState(parsedParts[2] ?? "");
  const generatedKode = buildKode(kodeAngka, kodeBahan);

  const [bahan, setBahan] = useState(product?.bahan ?? "");
  const [hpp, setHpp] = useState(String(product?.hpp ?? ""));

  const [hargaMap, setHargaMap] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    (product?.variants ?? []).forEach((v) => {
      map[v.size] = String(v.harga ?? "");
    });
    return map;
  });
  const [activeSet, setActiveSet] = useState<Set<string>>(
    () => new Set((product?.variants ?? []).map((v) => v.size)),
  );

  const [warna, setWarna] = useState<string[]>(product?.warna ?? []);
  const [renameMap, setRenameMap] = useState<Record<string, string>>({});
  const { stokWarnaMap, loading: stokLoading } = useStokWarnaByKode(originalKode, {
    enabled: isEdit,
  });

  const [mainImage, setMainImage] = useState<ImageState | null>(urlState(product?.image));
  const [seriWarnaImage, setSeriWarnaImage] = useState<ImageState | null>(
    urlState(product?.seri_warna),
  );
  const [detailImages, setDetailImages] = useState<ImageState[]>(
    (product?.detail ?? []).map((url) => ({ type: "url" as const, url })),
  );
  const [videoFile, setVideoFile] = useState<VideoFieldState | null>(urlState(product?.video));

  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [confirmsOrphans, setConfirmsOrphans] = useState(false);

  function toggleSize(size: string) {
    setActiveSet((prev) => {
      const n = new Set(prev);
      n.has(size) ? n.delete(size) : n.add(size);
      return n;
    });
  }
  function setHarga(size: string, val: string) {
    setHargaMap((prev) => ({ ...prev, [size]: val.replace(/\D/g, "") }));
  }
  function warnaHasStok(w: string): boolean {
    const original = Object.keys(renameMap).find((k) => renameMap[k] === w) ?? w;
    return Object.values(stokWarnaMap).some((warnaMap) => {
      const stok = warnaMap[original];
      return !!stok && (stok.gudang > 0 || stok.cideng > 0 || stok.tegalgubug > 0);
    });
  }
  function renameWarna(old: string, next: string) {
    setWarna((prev) => prev.map((w) => (w === old ? next : w)));
    setRenameMap((prev) => {
      const chainedKey = Object.keys(prev).find((k) => prev[k] === old);
      if (chainedKey) return { ...prev, [chainedKey]: next };
      return { ...prev, [old]: next };
    });
  }

  // Colors that have a stock row but are no longer in the list. Saving removes them.
  const orphanStok = new Map<string, number>();
  if (isEdit && !stokLoading) {
    const currentSet = new Set(warna.length > 0 ? warna : ["_"]);
    for (const warnaMap of Object.values(stokWarnaMap)) {
      for (const [w, stok] of Object.entries(warnaMap)) {
        if (currentSet.has(w)) continue;
        if (renameMap[w] && renameMap[w] !== w) continue;
        const qty = Math.max(0, totalStok(stok));
        orphanStok.set(w, (orphanStok.get(w) ?? 0) + qty);
      }
    }
  }
  const orphanEntries = [...orphanStok].filter(([, qty]) => qty > 0);

  async function save(finalKode: string) {
    setSaving(true);
    try {
      const warnaRenames = Object.entries(renameMap)
        .filter(([from, to]) => from !== to)
        .map(([from, to]) => ({ from, to }));
      await saveProduct({
        isEdit,
        originalKode,
        finalKode,
        fields: { bahan, hpp },
        mainImage,
        seriWarnaImage,
        videoFile,
        detailImages,
        warna,
        warnaRenames,
        activeSet,
        hargaMap,
      });
      onSaved(isEdit ? `${finalKode} berhasil diperbarui.` : `${finalKode} berhasil ditambahkan.`);
    } catch (err: unknown) {
      setErrMsg(`Gagal simpan: ${(err as Error)?.message ?? String(err)}`);
      setSaving(false);
    }
  }

  async function submit() {
    setErrMsg("");
    const finalKode = generatedKode || originalKode;
    if (!finalKode) return setErrMsg("Kode wajib diisi (isi nomor dan kode bahan)");
    if (activeSet.size === 0) return setErrMsg("Pilih minimal 1 ukuran");
    // Removing a color that still has stock deletes that stock, so it needs its own yes.
    if (orphanEntries.length > 0 && !confirmsOrphans) {
      setConfirmsOrphans(true);
      return;
    }
    await save(finalKode);
  }

  return {
    isEdit,
    originalKode,
    kodeAngka,
    setKodeAngka,
    kodeBahan,
    setKodeBahan,
    generatedKode,
    bahan,
    setBahan,
    hpp,
    setHpp,
    hargaMap,
    setHarga,
    activeSet,
    toggleSize,
    warna,
    addWarna: (w: string) => setWarna((prev) => [...prev, w]),
    removeWarna: (w: string) => setWarna((prev) => prev.filter((x) => x !== w)),
    renameWarna,
    warnaHasStok,
    orphanNames: [...orphanStok.keys()],
    orphanEntries,
    confirmsOrphans,
    confirmOrphans: async () => {
      setConfirmsOrphans(false);
      await save(generatedKode || originalKode);
    },
    cancelOrphans: () => setConfirmsOrphans(false),
    images: {
      mainImage,
      setMainImage,
      seriWarnaImage,
      setSeriWarnaImage,
      detailImages,
      setDetailImages,
    },
    videoFile,
    setVideoFile,
    saving,
    errMsg,
    setErrMsg,
    submit,
  };
}
