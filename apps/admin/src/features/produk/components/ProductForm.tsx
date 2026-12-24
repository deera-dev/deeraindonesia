import type { Product } from "@deera/shared/features/products/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { buildKode } from "@deera/shared/lib/constants";
import { MAX_VIDEO_MB, validateMedia } from "@deera/shared/lib/mediaUpload";
import { useState } from "react";
import { useSaveProduct, useStokWarnaByKode } from "../hooks";
import HppSection from "./HppSection";
import type { ImageState } from "./ImageSection";
import ImageSection from "./ImageSection";
import OrphanStokConfirmModal from "./OrphanStokConfirmModal";
import SizeSection from "./SizeSection";
import WarnaSection from "./WarnaSection";

const inputCls =
  "w-full bg-aurum-surface border-2 border-aurum-border px-4 py-3 text-aurum-text text-base tracking-wide focus:outline-none focus:border-aurum-accent disabled:opacity-40 disabled:bg-aurum-bg placeholder:text-aurum-text-muted/70 transition";
const labelCls = "block text-sm tracking-[0.2em] text-aurum-text mb-2 uppercase";

type ProductFormProduct = Pick<
  Product,
  | "kode"
  | "nama"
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

type VideoFieldState = { type: "url"; url: string } | { type: "file"; file: File; sizeMB: number };

export interface ProductFormProps {
  product: ProductFormProduct | null;
  onClose: () => void;
  onSaved: (message: string) => void;
  onDelete?: () => void;
  onToggleDiscontinued?: (next: boolean) => Promise<void> | void;
}

export default function ProductForm({
  product,
  onClose,
  onSaved,
  onDelete,
  onToggleDiscontinued,
}: ProductFormProps) {
  useBackButtonClose(true, onClose);
  const isEdit = !!product;
  const [originalKode] = useState(product?.kode ?? "");
  const saveProduct = useSaveProduct();

  const parsedParts = product?.kode?.match(/^D-(\d+)-(.+)$/) ?? [];
  const [kodeAngka, setKodeAngka] = useState(parsedParts[1] ?? "");
  const [kodeBahan, setKodeBahan] = useState(parsedParts[2] ?? "");
  const generatedKode = buildKode(kodeAngka, kodeBahan);

  const [nama, setNama] = useState(product?.nama ?? "");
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

  const [mainImage, setMainImage] = useState<ImageState | null>(
    product?.image ? { type: "url", url: product.image } : null,
  );
  const [seriWarnaImage, setSeriWarnaImage] = useState<ImageState | null>(
    product?.seri_warna ? { type: "url", url: product.seri_warna } : null,
  );
  const [detailImages, setDetailImages] = useState<ImageState[]>(
    (product?.detail ?? []).map((url) => ({ type: "url" as const, url })),
  );

  const [videoFile, setVideoFile] = useState<VideoFieldState | null>(
    product?.video ? { type: "url", url: product.video } : null,
  );

  const [saving, setSaving] = useState(false);
  const [togglingDiscontinued, setTogglingDiscontinued] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [videoErr, setVideoErr] = useState("");
  const [showOrphanStokConfirm, setShowOrphanStokConfirm] = useState(false);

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
    for (const warnaMap of Object.values(stokWarnaMap)) {
      const stok = warnaMap[original];
      if (stok && (stok.gudang > 0 || stok.cideng > 0 || stok.tegalgubug > 0)) return true;
    }
    return false;
  }

  function handleRenameWarna(old: string, next: string) {
    setWarna((prev) => prev.map((w) => (w === old ? next : w)));
    setRenameMap((prev) => {
      const chainedKey = Object.keys(prev).find((k) => prev[k] === old);
      if (chainedKey) return { ...prev, [chainedKey]: next };
      return { ...prev, [old]: next };
    });
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    setErrMsg("");
    const finalKode = generatedKode || originalKode;
    if (!finalKode) return setErrMsg("Kode wajib diisi (isi nomor dan kode bahan)");
    if (!nama.trim()) return setErrMsg("Nama wajib diisi");
    if (activeSet.size === 0) return setErrMsg("Pilih minimal 1 ukuran");

    // BUG FIX (November 2026) — lihat catatan di OrphanStokConfirmModal.jsx.
    // Warna yang dihapus dari daftar tapi MASIH punya stok > 0 wajib
    // dikonfirmasi eksplisit dulu (stoknya akan dihapus permanen saat
    // disimpan) — tidak lagi boleh lewat diam2 cuma krn admin klik Simpan.
    if (orphanWarnaStokEntries.length > 0 && !showOrphanStokConfirm) {
      setShowOrphanStokConfirm(true);
      return;
    }

    await doSave(finalKode);
  }

  async function doSave(finalKode: string) {
    setSaving(true);
    try {
      const warnaRenames = Object.entries(renameMap)
        .filter(([from, to]) => from !== to)
        .map(([from, to]) => ({ from, to }));
      await saveProduct({
        isEdit,
        originalKode,
        finalKode,
        fields: { nama, bahan, hpp },
        mainImage,
        seriWarnaImage,
        videoFile,
        detailImages,
        warna,
        warnaRenames,
        activeSet,
        hargaMap,
      });

      onSaved(product ? `${finalKode} berhasil diperbarui.` : `${finalKode} berhasil ditambahkan.`);
    } catch (err: unknown) {
      setErrMsg(`Gagal simpan: ${(err as Error)?.message ?? String(err)}`);
      setSaving(false);
    }
  }

  async function handleToggleDiscontinued() {
    if (!onToggleDiscontinued || !product) return;
    setTogglingDiscontinued(true);
    setErrMsg("");
    try {
      await onToggleDiscontinued(!product.discontinued);
    } catch (err) {
      setErrMsg(`Gagal ubah status: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setTogglingDiscontinued(false);
    }
  }

  const orphanWarnas = (() => {
    if (!isEdit || stokLoading) return new Set<string>();
    const currentSet = new Set(warna.length > 0 ? warna : ["_"]);
    const orphans = new Set<string>();
    for (const warnaMap of Object.values(stokWarnaMap)) {
      for (const w of Object.keys(warnaMap)) {
        if (currentSet.has(w)) continue;
        if (renameMap[w] && renameMap[w] !== w) continue;
        orphans.add(w);
      }
    }
    return orphans;
  })();

  // BUG FIX (November 2026) — subset dari orphanWarnas yang MASIH punya
  // stok > 0 (lihat OrphanStokConfirmModal.jsx). Orphan dgn stok 0 tetap
  // aman dibersihkan diam2 seperti sebelumnya, tidak masuk sini.
  const orphanWarnaStokEntries: Array<[string, number]> = (() => {
    if (orphanWarnas.size === 0) return [];
    const qtyByWarna = new Map<string, number>();
    for (const warnaMap of Object.values(stokWarnaMap)) {
      for (const [w, stok] of Object.entries(warnaMap)) {
        if (!orphanWarnas.has(w)) continue;
        const qty =
          (stok?.gudang ?? 0) +
          (stok?.cideng ?? 0) +
          (stok?.tegalgubug ?? 0) +
          (stok?.ngorder ?? 0);
        if (qty <= 0) continue;
        qtyByWarna.set(w, (qtyByWarna.get(w) ?? 0) + qty);
      }
    }
    return [...qtyByWarna.entries()];
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={saving ? undefined : onClose} />

      <form
        onSubmit={handleSubmit}
        className="relative bg-aurum-surface w-full max-w-2xl mx-auto border-t-2 md:border-2 border-aurum-border shadow-xl flex flex-col h-[100dvh] md:h-auto md:max-h-[90dvh]"
      >
        <div className="flex-shrink-0 flex items-center justify-between px-5 py-4 border-b-2 border-aurum-border">
          <h2 className="text-aurum-accent text-2xl leading-none font-display flex items-center gap-2">
            {isEdit ? "Edit Produk" : "Tambah Produk"}
            {isEdit && product.discontinued && (
              <span className="text-[11px] font-sans tracking-[0.1em] uppercase px-2 py-0.5 bg-slate-600 text-white">
                Sold Out Permanen
              </span>
            )}
          </h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            disabled={saving}
            className="w-10 h-10 flex items-center justify-center text-aurum-text-muted hover:text-aurum-danger transition text-2xl disabled:opacity-40"
          >
            ×
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-6 md:px-10">
          <div className="mb-6">
            <label className={labelCls}>Kode Produk</label>
            <div className="flex items-center gap-3">
              <span className="text-aurum-text-muted text-base">D -</span>
              <input
                type="text"
                inputMode="numeric"
                value={kodeAngka}
                onChange={(e) => setKodeAngka(e.target.value.replace(/\D/g, ""))}
                disabled={saving}
                placeholder="72"
                maxLength={4}
                className="w-24 bg-aurum-surface border-2 border-aurum-border px-3 py-3 text-aurum-text text-base text-center focus:outline-none focus:border-aurum-accent disabled:opacity-40 transition"
              />
              <span className="text-aurum-text-muted text-base">-</span>
              <input
                type="text"
                value={kodeBahan}
                onChange={(e) => setKodeBahan(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
                disabled={saving}
                placeholder="JTB"
                maxLength={5}
                className="w-28 bg-aurum-surface border-2 border-aurum-border px-3 py-3 text-aurum-text text-base text-center focus:outline-none focus:border-aurum-accent disabled:opacity-40 transition"
              />
            </div>
            {generatedKode && (
              <p className="mt-2 text-sm text-aurum-text">
                Kode: <span className="text-aurum-accent font-medium">{generatedKode}</span>
              </p>
            )}
            {isEdit && generatedKode && generatedKode !== originalKode && (
              <p className="mt-1 text-sm text-aurum-warning">
                Berubah dari {originalKode} — link lama tidak berlaku
              </p>
            )}
          </div>

          <div className="mb-5">
            <label className={labelCls}>Nama</label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              disabled={saving}
              placeholder="Bahan x Style"
              className={inputCls}
              required
            />
          </div>

          <div className="mb-6">
            <label className={labelCls}>Bahan</label>
            <input
              type="text"
              value={bahan ?? ""}
              onChange={(e) => setBahan(e.target.value)}
              disabled={saving}
              placeholder="Aurora burkat mix jasmin"
              className={inputCls}
            />
          </div>

          <WarnaSection
            warna={warna}
            onAdd={(w) => setWarna((prev) => [...prev, w])}
            onRemove={(w) => setWarna((prev) => prev.filter((x) => x !== w))}
            onRename={handleRenameWarna}
            warnaHasStok={warnaHasStok}
            saving={saving}
          />

          <SizeSection
            activeSet={activeSet}
            hargaMap={hargaMap}
            onToggle={toggleSize}
            onHarga={setHarga}
            saving={saving}
          />

          {orphanWarnas.size > 0 && (
            <div className="mb-6 px-4 py-3 bg-aurum-warning-soft border border-aurum-warning/30 text-sm text-aurum-warning leading-relaxed">
              ⚠ Data stok untuk <strong>{orphanWarnas.size} warna yang sudah dihapus</strong> (
              <span className="font-medium">{[...orphanWarnas].join(", ")}</span>) akan otomatis
              dihapus saat produk disimpan.
            </div>
          )}

          <HppSection
            hpp={hpp}
            onHpp={setHpp}
            activeSet={activeSet}
            hargaMap={hargaMap}
            saving={saving}
          />

          <ImageSection
            mainImage={mainImage}
            setMainImage={setMainImage}
            seriWarnaImage={seriWarnaImage}
            setSeriWarnaImage={setSeriWarnaImage}
            detailImages={detailImages}
            setDetailImages={setDetailImages}
            saving={saving}
          />

          <div className="mb-6">
            <label className={labelCls}>
              Video{" "}
              <span className="normal-case text-xs font-normal tracking-normal text-aurum-text-muted/70">
                (opsional)
              </span>
            </label>
            {videoFile ? (
              <div className="space-y-2">
                {videoFile.type === "url" ? (
                  <video
                    src={videoFile.url}
                    className="w-full max-h-48 bg-black"
                    controls
                    muted
                    playsInline
                  />
                ) : (
                  <div className="flex items-center gap-3 border-2 border-aurum-border p-3 text-sm text-aurum-text">
                    <span>▶</span>
                    <span className="truncate">{videoFile.file.name}</span>
                    {videoFile.sizeMB != null && (
                      <span className="text-aurum-text-muted/70 shrink-0">
                        ({videoFile.sizeMB.toFixed(1)} MB)
                      </span>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setVideoFile(null)}
                  disabled={saving}
                  className="text-sm text-aurum-danger hover:text-aurum-danger transition disabled:opacity-40"
                >
                  Hapus Video
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center w-full h-20 border-2 border-dashed border-aurum-border cursor-pointer hover:border-aurum-accent transition">
                <div className="flex flex-col items-center gap-1 text-aurum-text-muted pointer-events-none">
                  <span className="text-xl">▶</span>
                  <span className="text-xs tracking-[0.15em] uppercase">Upload Video</span>
                </div>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  disabled={saving}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const { ok, sizeMB } = validateMedia(file, "video");
                    if (!ok) {
                      setVideoErr(
                        `Ukuran video melebihi batas maksimum ${MAX_VIDEO_MB} MB untuk paket Cloudinary Free.`,
                      );
                      return;
                    }
                    setVideoErr("");
                    setVideoFile({ type: "file", file, sizeMB });
                  }}
                />
              </label>
            )}
            {videoErr && (
              <p className="mt-2 text-xs text-aurum-danger bg-aurum-danger-soft border border-aurum-danger/30 px-3 py-2">
                {videoErr}
              </p>
            )}
          </div>

          {errMsg && (
            <p className="mt-2 text-sm text-aurum-danger bg-aurum-danger-soft border border-aurum-danger/30 px-4 py-3">
              {errMsg}
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t-2 border-aurum-border p-4 space-y-3">
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-4 bg-aurum-accent text-aurum-on-accent text-base tracking-[0.2em] uppercase hover:bg-aurum-accent-hover transition disabled:opacity-40"
            >
              {saving ? "Menyimpan..." : isEdit ? "Simpan" : "Tambah Produk"}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-8 py-4 border-2 border-aurum-border text-base tracking-[0.2em] uppercase text-aurum-text-muted hover:text-aurum-text hover:border-aurum-text transition disabled:opacity-40"
            >
              Batal
            </button>
          </div>
          {isEdit && onToggleDiscontinued && (
            <button
              type="button"
              onClick={handleToggleDiscontinued}
              disabled={saving || togglingDiscontinued}
              className={`w-full py-3 border-2 text-sm tracking-[0.2em] uppercase transition disabled:opacity-40 ${
                product.discontinued
                  ? "border-aurum-success text-aurum-success hover:bg-aurum-success hover:text-aurum-on-accent"
                  : "border-aurum-warning text-aurum-warning hover:bg-aurum-warning hover:text-aurum-on-accent"
              }`}
            >
              {togglingDiscontinued
                ? "Memproses..."
                : product.discontinued
                  ? "↺ Aktifkan Kembali"
                  : "⊘ Tandai Sold Out Permanen"}
            </button>
          )}
          {isEdit && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={saving}
              className="w-full py-3 border-2 border-aurum-danger text-aurum-danger text-sm tracking-[0.2em] uppercase hover:bg-aurum-danger hover:text-aurum-on-accent transition disabled:opacity-40"
            >
              ⊗ Hapus Produk Ini
            </button>
          )}
        </div>
      </form>

      <OrphanStokConfirmModal
        entries={showOrphanStokConfirm ? orphanWarnaStokEntries : []}
        onConfirm={async () => {
          setShowOrphanStokConfirm(false);
          await doSave(generatedKode || originalKode);
        }}
        onCancel={() => setShowOrphanStokConfirm(false)}
        loading={saving}
      />
    </div>
  );
}
