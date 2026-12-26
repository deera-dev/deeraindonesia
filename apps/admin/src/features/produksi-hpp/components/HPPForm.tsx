import type { Product } from "@deera/shared/features/products/schema";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import type {
  BahanItem,
  BahanOption,
  HppConfigMap,
  HppTemplate,
  KancingExtra,
  SaveHppTemplatePayload,
} from "../schema";
import {
  AKSESORIS_SATUAN,
  calcBiayaStudioPerBaju,
  calcQtyPerBaju,
  calcTotal,
  fieldCls,
  fieldFullCls,
  fmt4,
  fmtRp,
  labelCls,
  normItem,
  resolveJumlahBajuStudio,
  satuanUkurOptions,
} from "../utils";
import BahanPickerModal from "./BahanPickerModal";
import RangeWithMarks from "./RangeWithMarks";

interface KancingExtraDraft {
  label?: string;
  qty: number | string;
  harga_per: number | string;
  satuan?: string;
  _o?: { qty?: number; harga_per?: number };
}

interface ProdukEntry {
  kode: string;
  nama: string;
  upah_jahit: number;
  bordir: number;
  jumlah_baju_studio: string;
  kancing_qty: number;
  kancing_extra: KancingExtraDraft[];
}

type WarnaRow = NonNullable<BahanItem["warna_qtys"]>[number];

function newProdukEntry(kode: string, nama: string): ProdukEntry {
  return {
    kode,
    nama,
    upah_jahit: 0,
    bordir: 0,
    jumlah_baju_studio: "",
    kancing_qty: 0,
    kancing_extra: [],
  };
}

function buildProdukEntryFromKode(
  kode: string,
  products: Product[] | undefined,
  templates: HppTemplate[] | undefined,
): ProdukEntry {
  const p = products?.find((x) => x.kode === kode);
  const tpl = templates?.find((t) => t.kode_produk === kode);
  if (tpl) {
    return {
      kode,
      nama: p?.nama ?? kode,
      upah_jahit: tpl.upah_jahit ?? 0,
      bordir: tpl.bordir ?? 0,
      jumlah_baju_studio: Number(tpl.jumlah_baju_studio) > 0 ? String(tpl.jumlah_baju_studio) : "",
      kancing_qty: tpl.kancing_qty ?? 0,
      kancing_extra: tpl.kancing_extra ?? [],
    };
  }
  return newProdukEntry(kode, p?.nama ?? kode);
}

function sumWarnaQty(warna_qtys: WarnaRow[] | undefined) {
  return (warna_qtys ?? []).reduce((s, w) => s + (Number(w.qty) || 0), 0);
}

function ProdukPicker({
  products,
  selectedKodes,
  onAdd,
  onClose,
}: {
  products?: Product[];
  selectedKodes: string[];
  onAdd: (p: Product) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const list = (products ?? []).filter(
    (p) =>
      !selectedKodes.includes(p.kode) &&
      (q === "" ||
        p.kode.toLowerCase().includes(q.toLowerCase()) ||
        p.nama.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <div className="border-2 border-aurum-accent bg-aurum-surface p-3 space-y-2 mt-2">
      <input
        type="text"
        autoFocus
        placeholder="Cari kode / nama produk..."
        className={fieldFullCls}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="max-h-44 overflow-y-auto divide-y divide-aurum-border">
        {list.length === 0 ? (
          <p className="text-xs text-aurum-text-muted text-center py-3">Tidak ada produk.</p>
        ) : (
          list.map((p) => (
            <button
              key={p.kode}
              type="button"
              onClick={() => {
                onAdd(p);
                onClose();
              }}
              className="w-full text-left px-3 py-2 hover:bg-aurum-surface-raised transition"
            >
              <span className="text-sm font-medium text-aurum-text">{p.kode}</span>
              <span className="ml-2 text-xs text-aurum-text-muted">{p.nama}</span>
            </button>
          ))
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full text-xs text-aurum-text-muted py-1 hover:text-aurum-text transition"
      >
        Batal
      </button>
    </div>
  );
}

export default function HPPForm({
  initial,
  products,
  config,
  bahanOptions,
  siblingKodes = [],
  templates = [],
  produksiTotalByKode = {},
  onSave,
  onCancel,
}: {
  initial: HppTemplate | null;
  products?: Product[];
  config: HppConfigMap;
  bahanOptions: BahanOption[];
  siblingKodes?: string[];
  templates?: HppTemplate[];
  produksiTotalByKode?: Record<string, number>;
  onSave: (payloads: SaveHppTemplatePayload[]) => Promise<unknown>;
  onCancel: () => void;
}) {
  const isEdit = !!initial;

  function buildEditProdukList(): ProdukEntry[] {
    if (!initial) return [];
    const mainEntry: ProdukEntry = {
      kode: initial.kode_produk,
      nama: products?.find((x) => x.kode === initial.kode_produk)?.nama ?? initial.kode_produk,
      upah_jahit: initial.upah_jahit ?? 0,
      bordir: initial.bordir ?? 0,
      jumlah_baju_studio:
        Number(initial.jumlah_baju_studio) > 0 ? String(initial.jumlah_baju_studio) : "",
      kancing_qty: initial.kancing_qty ?? 0,
      kancing_extra: initial.kancing_extra ?? [],
    };
    const siblingEntries = (siblingKodes ?? []).map((kode) =>
      buildProdukEntryFromKode(kode, products, templates),
    );
    return [mainEntry, ...siblingEntries];
  }

  const [produkList, setProdukList] = useState<ProdukEntry[]>(() => {
    if (isEdit) return buildEditProdukList();
    return [];
  });

  useEffect(() => {
    if (!isEdit) return;
    setProdukList(buildEditProdukList());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id]);

  const [bahanItems, setBahanItems] = useState<BahanItem[]>(() =>
    (initial?.bahan_items ?? []).map(normItem),
  );
  const [showBahanPicker, setShowBahanPicker] = useState(false);
  const [showProdukPicker, setShowProdukPicker] = useState(false);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(isEdit ? 0 : null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  function recompute(item: BahanItem): BahanItem {
    const qpb = calcQtyPerBaju(item);
    return {
      ...item,
      qty_per_baju: qpb,
      subtotal: Math.round(qpb * (Number(item.harga_satuan) || 0)),
    };
  }

  function getWarnasFromProdukList() {
    const all = new Set<string>();
    for (const p of produkList) {
      const prod = products?.find((x) => x.kode === p.kode);
      for (const w of prod?.warna ?? []) {
        if (w && w !== "_") all.add(w);
      }
    }
    return [...all];
  }

  const produkKodesKey = produkList.map((p) => p.kode).join(",");

  useEffect(() => {
    const warnas = getWarnasFromProdukList();
    setBahanItems((prev) =>
      prev.map((b) => {
        if (b.jenis !== "motif") return b;
        const existingRows = b.warna_qtys ?? [];
        const existingWarnas = new Set(existingRows.map((w) => w.warna));
        const missing = warnas
          .filter((w) => !existingWarnas.has(w))
          .map((w) => ({ warna: w, qty: "" }));
        if (missing.length === 0) return b;
        const newWQ = [...existingRows, ...missing];
        return recompute({ ...b, warna_qtys: newWQ, qty_dipakai: String(sumWarnaQty(newWQ)) });
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [produkKodesKey]);

  function handleSelectBahan(opt: BahanOption) {
    setShowBahanPicker(false);
    const isFirst = bahanItems.length === 0;
    const jenisNew: BahanItem["jenis"] = isFirst ? "motif" : "tambahan";
    const initWarnaQtys =
      jenisNew === "motif" ? getWarnasFromProdukList().map((w) => ({ warna: w, qty: "" })) : [];
    setBahanItems((prev) => [
      ...prev,
      recompute({
        bahan_id: opt.id,
        bahan_type: opt._type,
        nama_bahan: opt.nama_bahan,
        kode_bahan: opt.kode_bahan ?? "",
        satuan: opt.satuan,
        harga_satuan: opt.harga_satuan,
        jenis: jenisNew,
        qty_dipakai: "",
        satuan_ukur: opt.satuan,
        untuk_n_baju: "",
        warna_qtys: initWarnaQtys,
        qty_per_baju: 0,
        subtotal: 0,
      }),
    ]);
  }

  const updateBahan = (idx: number, field: keyof BahanItem, val: string) =>
    setBahanItems((prev) =>
      prev.map((b, i) => (i !== idx ? b : recompute({ ...b, [field]: val }))),
    );

  const toggleJenisBahan = (idx: number) =>
    setBahanItems((prev) =>
      prev.map((b, i) => {
        if (i !== idx) return b;
        const newJenis: BahanItem["jenis"] = b.jenis === "motif" ? "tambahan" : "motif";
        const initWQ =
          newJenis === "motif" ? getWarnasFromProdukList().map((w) => ({ warna: w, qty: "" })) : [];
        return recompute({
          ...b,
          jenis: newJenis,
          warna_qtys: initWQ,
          qty_dipakai: newJenis === "tambahan" ? (b.qty_dipakai ?? "") : "",
        });
      }),
    );

  const removeBahan = (idx: number) => setBahanItems((prev) => prev.filter((_, i) => i !== idx));

  function updateWarnaRow(idx: number, wIdx: number, field: keyof WarnaRow, val: string) {
    setBahanItems((prev) =>
      prev.map((b, i) => {
        if (i !== idx) return b;
        const newWQ = (b.warna_qtys ?? []).map((w, wi) =>
          wi === wIdx ? { ...w, [field]: val } : w,
        );
        return recompute({ ...b, warna_qtys: newWQ, qty_dipakai: String(sumWarnaQty(newWQ)) });
      }),
    );
  }

  function addProduk(p: Product) {
    setProdukList((prev) => [...prev, newProdukEntry(p.kode, p.nama)]);
    setExpandedIdx(produkList.length);
    setShowProdukPicker(false);
  }

  function removeProduk(idx: number) {
    setProdukList((prev) => prev.filter((_, i) => i !== idx));
    setExpandedIdx(null);
  }

  const updateProduk = <K extends keyof ProdukEntry>(idx: number, field: K, val: ProdukEntry[K]) =>
    setProdukList((prev) => prev.map((p, i) => (i !== idx ? p : { ...p, [field]: val })));

  function calcProdukHPP(p: ProdukEntry) {
    const biaya_studio = calcBiayaStudioPerBaju(
      p.jumlah_baju_studio,
      produksiTotalByKode[p.kode],
      config?.studio,
    );
    const { total } = calcTotal({
      bahanItems,
      upah_jahit: p.upah_jahit,
      bordir: p.bordir,
      kancing_qty: p.kancing_qty,
      kancing_extra: p.kancing_extra as KancingExtra[],
      biaya_studio,
      config,
    });
    return total;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (produkList.length === 0) return setErr("Pilih minimal 1 produk.");
    setErr("");
    setSaving(true);
    try {
      const cleanItems = bahanItems.map((b) => {
        const qpb = calcQtyPerBaju(b);
        return {
          bahan_id: b.bahan_id,
          bahan_type: b.bahan_type,
          nama_bahan: b.nama_bahan,
          kode_bahan: b.kode_bahan ?? "",
          satuan: b.satuan,
          harga_satuan: Number(b.harga_satuan) || 0,
          jenis: b.jenis ?? "tambahan",
          qty_dipakai: Number(b.qty_dipakai) || 0,
          satuan_ukur: b.satuan_ukur ?? b.satuan,
          untuk_n_baju: Number(b.untuk_n_baju) || 1,
          warna_qtys: b.jenis === "motif" ? (b.warna_qtys ?? []) : [],
          qty_per_baju: qpb,
          subtotal: Math.round(qpb * (Number(b.harga_satuan) || 0)),
        };
      });
      const payloads = produkList.map((p) => {
        const biaya_studio = calcBiayaStudioPerBaju(
          p.jumlah_baju_studio,
          produksiTotalByKode[p.kode],
          config?.studio,
        );
        const { total } = calcTotal({
          bahanItems,
          upah_jahit: p.upah_jahit,
          bordir: p.bordir,
          kancing_qty: p.kancing_qty,
          kancing_extra: p.kancing_extra as KancingExtra[],
          biaya_studio,
          config,
        });
        return {
          kode_produk: p.kode,
          bahan_items: cleanItems,
          upah_jahit: Number(p.upah_jahit) || 0,
          bordir: Number(p.bordir) || 0,
          biaya_studio,
          jumlah_baju_studio:
            resolveJumlahBajuStudio(p.jumlah_baju_studio, produksiTotalByKode[p.kode]) || 1,
          kancing_qty: Number(p.kancing_qty) || 0,
          kancing_extra: (p.kancing_extra ?? [])
            .filter((k) => Number(k.qty) > 0 && Number(k.harga_per) > 0)
            .map((k) => ({ ...k, qty: Number(k.qty), harga_per: Number(k.harga_per) })),
          catatan: "",
          config_snapshot: config,
          total_hpp: total,
        };
      });
      await onSave(payloads);
    } catch (e) {
      setErr(friendlyError("menyimpan template HPP", e));
    } finally {
      setSaving(false);
    }
  }

  function hppFor(p: (typeof produkList)[number]) {
    const biaya_studio_per_baju = Math.round(
      Number(p.jumlah_baju_studio) > 0 ? (config?.studio ?? 0) / Number(p.jumlah_baju_studio) : 0,
    );
    return calcTotal({
      bahanItems,
      upah_jahit: p.upah_jahit,
      bordir: p.bordir,
      kancing_qty: p.kancing_qty,
      kancing_extra: p.kancing_extra as KancingExtra[],
      biaya_studio: biaya_studio_per_baju,
      config,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className={labelCls + " !mb-0"}>
              Produk
              {produkList.length > 1 && (
                <span className="ml-1 normal-case text-[10px] font-normal text-aurum-text-muted">
                  ({produkList.length} produk)
                </span>
              )}
            </p>
            {!isEdit && (
              <button
                type="button"
                onClick={() => setShowProdukPicker((v) => !v)}
                className="text-xs font-body text-aurum-accent hover:text-aurum-accent transition"
              >
                + Tambah Produk
              </button>
            )}
          </div>

          {produkList.length === 0 && !showProdukPicker && (
            <p className="text-sm text-aurum-text-muted py-2">
              Klik "+ Tambah Produk" untuk memulai.
            </p>
          )}

          {showProdukPicker && (
            <ProdukPicker
              products={products}
              selectedKodes={produkList.map((p) => p.kode)}
              onAdd={addProduk}
              onClose={() => setShowProdukPicker(false)}
            />
          )}

          {produkList.map((p, idx) => {
            const isOpen = expandedIdx === idx;
            const hpp = calcProdukHPP(p);
            const biaya_studio_per_baju = calcBiayaStudioPerBaju(
              p.jumlah_baju_studio,
              produksiTotalByKode[p.kode],
              config?.studio,
            );
            return (
              <div key={p.kode} className="border border-aurum-border bg-aurum-surface-raised">
                <div
                  className="flex items-center justify-between px-3 py-3 cursor-pointer"
                  onClick={() => setExpandedIdx(isOpen ? null : idx)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-aurum-text">{p.kode}</p>
                    <p className="text-xs text-aurum-text-muted truncate">{p.nama}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-aurum-accent">{fmtRp(hpp)}</span>
                    {(!isEdit || idx > 0) && produkList.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeProduk(idx);
                        }}
                        className="text-aurum-danger hover:text-aurum-danger text-lg leading-none"
                      >
                        ×
                      </button>
                    )}
                    <span className="text-aurum-text-muted text-xs">{isOpen ? "▴" : "▾"}</span>
                  </div>
                </div>

                {isOpen && (
                  <div className="px-3 pb-3 space-y-4 border-t border-aurum-border pt-3">
                    <div>
                      <label className={labelCls}>Upah Jahit</label>
                      <RangeWithMarks
                        value={p.upah_jahit}
                        onChange={(v) => updateProduk(idx, "upah_jahit", v)}
                        min={0}
                        max={50000}
                        step={500}
                        marks={[
                          { value: 35000, label: "35rb" },
                          { value: 45000, label: "45rb" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Bordir</label>
                      <RangeWithMarks
                        value={p.bordir}
                        onChange={(v) => updateProduk(idx, "bordir", v)}
                        min={0}
                        max={20000}
                        step={500}
                        marks={[
                          { value: 10000, label: "10rb" },
                          { value: 15000, label: "15rb" },
                        ]}
                        zeroLabel="Tidak ada"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Biaya Studio</label>
                      <div className="bg-aurum-surface border border-aurum-border px-3 py-2.5 space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-aurum-text-muted">Total biaya studio</span>
                          <span className="font-medium text-aurum-text">
                            {fmtRp(config?.studio ?? 0)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-aurum-text-muted shrink-0">÷</span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            data-testid={`jumlah-baju-studio-${idx}`}
                            placeholder={
                              (produksiTotalByKode[p.kode] ?? 0) > 0
                                ? String(produksiTotalByKode[p.kode])
                                : "0 = tidak ada"
                            }
                            className={"flex-1 min-w-0 " + fieldCls}
                            value={p.jumlah_baju_studio}
                            onChange={(e) =>
                              updateProduk(idx, "jumlah_baju_studio", e.target.value)
                            }
                          />
                          <span className="text-xs text-aurum-text-muted shrink-0">baju</span>
                        </div>
                        {p.jumlah_baju_studio === "" && (produksiTotalByKode[p.kode] ?? 0) > 0 && (
                          <p className="text-[11px] text-aurum-text-muted/70">
                            Otomatis dari total Produksi:{" "}
                            <span className="font-semibold text-aurum-text-muted">
                              {produksiTotalByKode[p.kode]} baju
                            </span>
                          </p>
                        )}
                        <div className="flex justify-between text-xs font-semibold border-t border-aurum-border pt-1.5">
                          <span className="text-aurum-text-muted">Per baju</span>
                          <span className="text-aurum-accent">{fmtRp(biaya_studio_per_baju)}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className={labelCls}>Jumlah Kancing</label>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            updateProduk(idx, "kancing_qty", Math.max(0, p.kancing_qty - 1))
                          }
                          className="w-10 h-10 flex items-center justify-center border border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent text-xl transition shrink-0"
                        >
                          −
                        </button>
                        <span className="flex-1 text-center text-xl font-bold text-aurum-text">
                          {p.kancing_qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateProduk(idx, "kancing_qty", p.kancing_qty + 1)}
                          className="w-10 h-10 flex items-center justify-center border border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent text-xl transition shrink-0"
                        >
                          +
                        </button>
                      </div>
                      {p.kancing_qty > 0 && (
                        <p className="text-xs text-aurum-text-muted mt-1 text-center">
                          {p.kancing_qty} × {fmtRp(config?.kancing_satuan ?? 500)} ={" "}
                          {fmtRp(p.kancing_qty * (config?.kancing_satuan ?? 500))}
                        </p>
                      )}
                    </div>

                    <div className="col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className={labelCls}>Aksesoris Lain (khusus kode ini)</label>
                        <button
                          type="button"
                          onClick={() =>
                            updateProduk(idx, "kancing_extra", [
                              ...(p.kancing_extra ?? []),
                              { label: "", qty: "", satuan: "cm", harga_per: "" },
                            ])
                          }
                          className="text-xs text-aurum-accent hover:text-aurum-accent transition"
                        >
                          + Tambah
                        </button>
                      </div>
                      {(p.kancing_extra ?? []).length === 0 && (
                        <p className="text-xs text-aurum-text-muted/70 italic">
                          Belum ada. Contoh: renda 30 cm × Rp 500 per cm, atau kancing tambahan
                        </p>
                      )}
                      <div className="space-y-2">
                        {(p.kancing_extra ?? []).map((ke, ki) => (
                          <div
                            key={ki}
                            className="bg-aurum-bg border border-aurum-border p-2 space-y-1.5"
                          >
                            <div className="flex gap-1.5 items-center">
                              <input
                                type="text"
                                value={ke.label}
                                onChange={(e) => {
                                  const next = [...(p.kancing_extra ?? [])];
                                  next[ki] = { ...ke, label: e.target.value };
                                  updateProduk(idx, "kancing_extra", next);
                                }}
                                placeholder="Nama (cth. Renda)"
                                className="flex-1 min-w-0 px-2 py-1.5 text-xs border border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateProduk(
                                    idx,
                                    "kancing_extra",
                                    (p.kancing_extra ?? []).filter((_, i) => i !== ki),
                                  )
                                }
                                className="text-aurum-danger hover:text-aurum-danger text-lg leading-none px-1 shrink-0"
                              >
                                ×
                              </button>
                            </div>
                            <div
                              className="flex gap-1 flex-wrap"
                              role="group"
                              aria-label="Satuan pemakaian"
                            >
                              {AKSESORIS_SATUAN.map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => {
                                    const next = [...(p.kancing_extra ?? [])];
                                    next[ki] = { ...ke, satuan: s };
                                    updateProduk(idx, "kancing_extra", next);
                                  }}
                                  className={`px-2.5 py-1 text-[11px] border transition ${
                                    (ke.satuan || "biji") === s
                                      ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft font-bold"
                                      : "border-aurum-border text-aurum-text-muted"
                                  }`}
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <label className="text-[10px] text-aurum-text-muted tracking-wide block mb-0.5">
                                  Pemakaian ({ke.satuan || "biji"})
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  value={ke.qty}
                                  placeholder={ke._o?.qty != null ? String(ke._o.qty) : "0"}
                                  onChange={(e) => {
                                    const next = [...(p.kancing_extra ?? [])];
                                    next[ki] = { ...ke, qty: e.target.value };
                                    updateProduk(idx, "kancing_extra", next);
                                  }}
                                  className="w-full px-2 py-1.5 text-xs border border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-aurum-text-muted tracking-wide block mb-0.5">
                                  Harga per {ke.satuan || "biji"} (Rp)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  value={ke.harga_per}
                                  placeholder={
                                    ke._o?.harga_per != null ? String(ke._o.harga_per) : "0"
                                  }
                                  onChange={(e) => {
                                    const next = [...(p.kancing_extra ?? [])];
                                    next[ki] = { ...ke, harga_per: e.target.value };
                                    updateProduk(idx, "kancing_extra", next);
                                  }}
                                  className="w-full px-2 py-1.5 text-xs border border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent"
                                />
                              </div>
                            </div>
                            {Number(ke.qty) > 0 && Number(ke.harga_per) > 0 && (
                              <p className="text-xs text-aurum-text-muted text-right">
                                {Number(ke.qty)} {ke.satuan || "biji"} ×{" "}
                                {fmtRp(Number(ke.harga_per))} ={" "}
                                {fmtRp(Number(ke.qty) * Number(ke.harga_per))}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="space-y-3 border-t border-aurum-border pt-4">
          <div className="flex items-center justify-between">
            <p className={labelCls + " !mb-0"}>Bahan</p>
            <button
              type="button"
              onClick={() => setShowBahanPicker(true)}
              className="text-xs font-body text-aurum-accent hover:text-aurum-accent transition"
            >
              + Tambah Bahan
            </button>
          </div>

          {produkList.length > 1 && (
            <p className="text-[10px] text-aurum-text-muted bg-aurum-surface-raised border border-aurum-border px-2.5 py-2 leading-relaxed">
              Bahan di bawah akan disimpan SAMA untuk semua produk di atas (
              {produkList.map((p) => p.kode).join(", ")}) — dianggap 1 gelaran kain yang sama.
            </p>
          )}

          {bahanItems.length === 0 && (
            <p className="text-sm text-aurum-text-muted py-2">
              Klik "+ Tambah Bahan" untuk memulai.
            </p>
          )}

          {bahanItems.map((b, idx) => {
            const qpb = calcQtyPerBaju(b);
            const subtotal = Math.round(qpb * (Number(b.harga_satuan) || 0));
            const opts = satuanUkurOptions(b.satuan);
            const showConv = b.satuan_ukur && b.satuan_ukur !== b.satuan;
            const isMotif = b.jenis === "motif";
            const warnaTotal = isMotif ? sumWarnaQty(b.warna_qtys) : 0;

            return (
              <div
                key={idx}
                className="border border-aurum-border p-3 space-y-3 bg-aurum-surface-raised"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-aurum-text">{b.nama_bahan}</p>
                    <p className="text-xs text-aurum-text-muted">
                      {b.bahan_type === "pinjam" ? "Pinjam" : "Beli"} · beli/{b.satuan}
                      {b.kode_bahan ? ` · ${b.kode_bahan}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleJenisBahan(idx)}
                      className={`text-[10px] font-bold px-2 py-0.5 border transition ${
                        isMotif
                          ? "border-aurum-accent text-aurum-accent bg-aurum-accent/10"
                          : "border-aurum-border text-aurum-text-muted bg-aurum-surface hover:border-aurum-accent hover:text-aurum-accent"
                      }`}
                    >
                      {isMotif ? "Motif" : "Tambahan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBahan(idx)}
                      className="text-aurum-danger hover:text-aurum-danger text-lg leading-none"
                    >
                      ×
                    </button>
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Harga / {b.satuan}</label>
                  <input
                    type="number"
                    min="0"
                    className={fieldFullCls}
                    value={b.harga_satuan}
                    onChange={(e) => updateBahan(idx, "harga_satuan", e.target.value)}
                  />
                </div>

                {isMotif ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className={labelCls + " !mb-0"}>Pemakaian Per Warna</label>
                      <div className="flex items-center gap-2">
                        {opts.length > 1 && (
                          <select
                            className={"w-20 shrink-0 " + fieldCls}
                            value={b.satuan_ukur}
                            onChange={(e) => updateBahan(idx, "satuan_ukur", e.target.value)}
                          >
                            {opts.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>

                    {(b.warna_qtys ?? []).length === 0 && (
                      <p className="text-xs text-aurum-warning italic py-1">
                        Produk belum punya data warna. Tambah warna di Admin → Edit Produk terlebih
                        dahulu.
                      </p>
                    )}

                    {(b.warna_qtys ?? []).map((wRow, wIdx) => (
                      <div key={wIdx} className="flex items-center gap-2">
                        <span className="shrink-0 w-24 px-2 py-1.5 bg-aurum-surface-raised border border-aurum-border text-xs font-body font-semibold text-aurum-text truncate">
                          {wRow.warna || "—"}
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="0"
                          className={fieldCls + " flex-1 min-w-0"}
                          value={wRow.qty}
                          onChange={(e) => updateWarnaRow(idx, wIdx, "qty", e.target.value)}
                        />
                        <span className="text-xs text-aurum-text-muted shrink-0 w-10 text-center">
                          {b.satuan_ukur || b.satuan}
                        </span>
                      </div>
                    ))}

                    {(b.warna_qtys ?? []).length > 0 && (
                      <div className="bg-aurum-surface border border-aurum-border px-3 py-2 space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-aurum-text-muted">
                            Total ({(b.warna_qtys ?? []).length} warna):
                          </span>
                          <span className="font-medium text-aurum-text">
                            {warnaTotal > 0
                              ? `${fmt4(warnaTotal)} ${b.satuan_ukur || b.satuan}`
                              : "—"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pt-1 border-t border-aurum-border">
                          <span className="text-xs text-aurum-text-muted shrink-0">untuk</span>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            placeholder="1"
                            className={"flex-1 min-w-0 " + fieldCls}
                            value={b.untuk_n_baju}
                            onChange={(e) => updateBahan(idx, "untuk_n_baju", e.target.value)}
                          />
                          <span className="text-xs text-aurum-text-muted shrink-0">baju</span>
                        </div>
                        {showConv && warnaTotal > 0 && (
                          <div className="flex justify-between text-xs text-aurum-text-muted">
                            <span>Konversi:</span>
                            <span>
                              {fmt4(warnaTotal / Math.max(Number(b.untuk_n_baju) || 1, 1))}{" "}
                              {b.satuan_ukur}
                              {" → "}
                              {qpb > 0 ? `${fmt4(qpb)} ${b.satuan}` : "—"}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-aurum-text-muted">Per baju:</span>
                          <span className="text-aurum-text">
                            {qpb > 0 ? `${fmt4(qpb)} ${b.satuan}` : "—"}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-aurum-text-muted">Biaya per baju:</span>
                          <span className="font-semibold text-aurum-accent">{fmtRp(subtotal)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className={labelCls}>Total Pemakaian</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0"
                        className={"flex-1 min-w-0 " + fieldCls}
                        value={b.qty_dipakai}
                        onChange={(e) => updateBahan(idx, "qty_dipakai", e.target.value)}
                      />
                      {opts.length > 1 ? (
                        <select
                          className={"w-20 shrink-0 " + fieldCls}
                          value={b.satuan_ukur}
                          onChange={(e) => updateBahan(idx, "satuan_ukur", e.target.value)}
                        >
                          {opts.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="shrink-0 self-center text-sm text-aurum-text-muted">
                          {b.satuan}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-aurum-text-muted shrink-0">untuk</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        placeholder="1"
                        className={"flex-1 min-w-0 " + fieldCls}
                        value={b.untuk_n_baju}
                        onChange={(e) => updateBahan(idx, "untuk_n_baju", e.target.value)}
                      />
                      <span className="text-xs text-aurum-text-muted shrink-0">baju</span>
                    </div>
                    <div className="bg-aurum-surface border border-aurum-border px-3 py-2 space-y-1">
                      {showConv && Number(b.qty_dipakai) > 0 && (
                        <div className="flex justify-between text-xs text-aurum-text-muted">
                          <span>Konversi:</span>
                          <span>
                            {fmt4(Number(b.qty_dipakai) / Math.max(Number(b.untuk_n_baju) || 1, 1))}{" "}
                            {b.satuan_ukur}
                            {" → "}
                            {qpb > 0 ? `${fmt4(qpb)} ${b.satuan}` : "—"}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-xs">
                        <span className="text-aurum-text-muted">Per baju:</span>
                        <span className="font-medium text-aurum-text">
                          {qpb > 0 ? `${fmt4(qpb)} ${b.satuan}` : "—"}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-aurum-text-muted">Biaya per baju:</span>
                        <span className="font-semibold text-aurum-accent">{fmtRp(subtotal)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {produkList.length > 0 && (
          <div className="space-y-3 border-t border-aurum-border pt-4">
            <p className={labelCls + " !mb-0"}>Rincian HPP</p>
            {produkList.map((p) => {
              const { total: hpp, breakdown } = hppFor(p);
              return (
                <div key={p.kode} className="border-2 border-aurum-accent p-4 space-y-1.5">
                  {produkList.length > 1 && (
                    <p className="text-xs font-semibold text-aurum-text mb-2">
                      {p.kode} — {p.nama}
                    </p>
                  )}
                  {bahanItems.map((b, bi) => {
                    const qpb = calcQtyPerBaju(b);
                    const cost = Math.round(qpb * (Number(b.harga_satuan) || 0));
                    const nBaju = Number(b.untuk_n_baju) || 1;
                    const isMotif = b.jenis === "motif";
                    const warnaCount = (b.warna_qtys ?? []).filter((w) => Number(w.qty) > 0).length;
                    return (
                      <div key={bi} className="flex justify-between text-xs">
                        <span className="text-aurum-text-muted truncate max-w-[65%]">
                          {b.nama_bahan}
                          {isMotif && warnaCount > 0 && (
                            <span className="ml-1 opacity-60">{warnaCount} warna</span>
                          )}
                          {nBaju > 1 && <span className="ml-1 opacity-60">÷{nBaju} baju</span>}
                        </span>
                        <span className={cost > 0 ? "" : "text-aurum-text-muted/70"}>
                          {cost > 0 ? fmtRp(cost) : "—"}
                        </span>
                      </div>
                    );
                  })}
                  {breakdown.map(({ label, val }) => (
                    <div key={label} className="flex justify-between text-xs">
                      <span className="text-aurum-text-muted pl-1">· {label}</span>
                      <span className={val === 0 ? "text-aurum-text-muted/70" : ""}>
                        {val === 0 ? "—" : fmtRp(val)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between font-bold border-t-2 border-aurum-accent/40 pt-2 mt-1">
                    <span className="font-body text-sm text-aurum-text">HPP / Baju</span>
                    <span className="text-xl text-aurum-accent">{fmtRp(hpp)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {err && <p className="text-sm text-aurum-danger">{err}</p>}
      </div>

      {produkList.length > 0 && (
        <div
          aria-label="Ringkasan HPP"
          className="shrink-0 border-t border-aurum-border px-4 pt-2 flex flex-wrap gap-x-4 gap-y-1"
        >
          {produkList.map((p) => (
            <p key={p.kode} className="text-sm text-aurum-text">
              {produkList.length > 1 && (
                <span className="text-aurum-text-muted">{`${p.kode}: `}</span>
              )}
              HPP / baju{" "}
              <span className="font-bold text-aurum-accent">{fmtRp(hppFor(p).total)}</span>
            </p>
          ))}
        </div>
      )}

      <div className="shrink-0 border-t border-aurum-border px-4 pt-3 pb-3 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 font-body text-sm border-2 border-aurum-border text-aurum-text transition"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover disabled:opacity-60 transition"
        >
          {saving ? "Menyimpan..." : `Simpan ${produkList.length} Produk`}
        </button>
      </div>
      {showBahanPicker && (
        <BahanPickerModal
          options={bahanOptions}
          onSelect={handleSelectBahan}
          onClose={() => setShowBahanPicker(false)}
        />
      )}
    </form>
  );
}
