import { NumberField } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useStokByLocation } from "@deera/shared/features/stok/hooks";
import type { StokLocation, StokWarnaRow } from "@deera/shared/features/stok/schema";
import { useCreateTransfer, useUpdateTransfer } from "@deera/shared/features/transfers/hooks";
import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { LOCATION_LABELS, TRANSFER_LOCATIONS } from "@deera/shared/lib/marketDay";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { readTransferDraft, useTransferDraftActions } from "../hooks";
import LocationChangeConfirmModal from "./LocationChangeConfirmModal";

const LOC_LABELS: Record<string, string | undefined> = LOCATION_LABELS;

export interface TransferSeed {
  from_location: string;
  to_location: string;
  notes: string;
  items: TransferItem[];
}

type SelectedMap = Record<string, number>;
type SelectedItem = TransferItem & { stok_id: string };

interface PendingLocChange {
  title: string;
  description: string;
  apply: () => void;
}

function compareKodeByProductOrder(a: string, b: string, kodeOrderIndex: Map<string, number>) {
  const ia = kodeOrderIndex.get(a) ?? Infinity;
  const ib = kodeOrderIndex.get(b) ?? Infinity;
  if (ia !== ib) return ia - ib;
  return a.localeCompare(b);
}

function RingkasanAccordion({
  selectedItems,
  totalQty,
  kodeOrderIndex,
}: {
  selectedItems: SelectedItem[];
  totalQty: number;
  kodeOrderIndex: Map<string, number>;
}) {
  const [open, setOpen] = useState(false);
  const byKode = selectedItems.reduce(
    (acc, item) => {
      acc[item.kode] = (acc[item.kode] ?? 0) + item.qty;
      return acc;
    },
    {} as Record<string, number>,
  );
  const grouped = Object.entries(byKode).sort(([a], [b]) =>
    compareKodeByProductOrder(a, b, kodeOrderIndex),
  );
  return (
    <div className="border border-aurum-accent bg-aurum-accent-soft">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-aurum-text"
      >
        <span>Ringkasan Transfer ({totalQty} pcs)</span>
        <span className="text-aurum-text-muted text-base leading-none">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="border-t border-aurum-accent px-3 pb-3 pt-2 space-y-1">
          {grouped.map(([kode, qty]) => (
            <div key={kode} className="flex justify-between text-xs">
              <span className="font-semibold text-aurum-text">{kode}</span>
              <span className="font-bold text-aurum-text">{qty} pcs</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TransferForm({
  onClose,
  onSaved,
  initialData = null,
  duplicateData = null,
}: {
  onClose: () => void;
  onSaved: (transfer: Transfer) => void;
  initialData?: Transfer | null;
  duplicateData?: TransferSeed | null;
}) {
  useBackButtonClose(true, onClose);
  const isEdit = !!initialData;
  const isDuplicate = !!duplicateData;

  const [activeTab, setActiveTab] = useState<"warna" | "total">("warna");

  const draft = !isEdit && !isDuplicate ? readTransferDraft() : null;
  const { saveDraft, clearDraft: clearDraftStorage } = useTransferDraftActions();

  // BUG FIX (November 2026, saran admin: "dropdown dari dan ke nya jangan
  // default terisi, defaultnya kosong, jadi harus tetap isi dan pilih
  // manual") — sebelumnya transfer BARU selalu default "gudang" → "cideng"
  // tanpa admin benar2 memilih, rawan submit tanpa sadar ke lokasi yang
  // salah. SEKARANG kosong ("") utk transfer baru — admin wajib pilih
  // manual (lihat validasi submit di bawah). Mode edit/duplicate TETAP
  // terisi dari data asli (itu bukan "default tebakan", itu data nyata
  // yang sedang diedit/disalin).
  const [fromLoc, setFromLoc] = useState<string>(
    draft?.fromLoc ?? initialData?.from_location ?? duplicateData?.from_location ?? "",
  );
  const [toLoc, setToLoc] = useState<string>(() => {
    const saved = draft?.toLoc ?? initialData?.to_location ?? duplicateData?.to_location ?? "";
    return TRANSFER_LOCATIONS.includes(saved) ? saved : "";
  });
  // Dialog konfirmasi sebelum mengganti Dari/Ke Lokasi yang SUDAH terisi
  // (saran admin: "setiap ganti dari dan ke nya kalau valuenya sudah ada
  // dan mau diubah lagi, ada dialognya dulu") — cuma utk pilihan pertama
  // (dari kosong) yang TIDAK perlu konfirmasi, ganti dari nilai yang sudah
  // ada barulah perlu.
  const [pendingLocChange, setPendingLocChange] = useState<PendingLocChange | null>(null);
  const [useCustomToLoc, setUseCustomToLoc] = useState<boolean>(() => {
    const saved = draft?.useCustomToLoc;
    if (saved !== undefined) return saved;
    if (isEdit && initialData?.to_location && !TRANSFER_LOCATIONS.includes(initialData.to_location))
      return true;
    return false;
  });
  const [customToLocText, setCustomToLocText] = useState<string>(() => {
    if (draft?.customToLocText !== undefined) return draft.customToLocText;
    if (isEdit && initialData?.to_location && !TRANSFER_LOCATIONS.includes(initialData.to_location))
      return initialData.to_location;
    return "";
  });
  const [notes, setNotes] = useState(
    draft?.notes ?? initialData?.notes ?? duplicateData?.notes ?? "",
  );

  const effectiveToLoc = useCustomToLoc ? customToLocText.trim() : toLoc;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [hasDraft, setHasDraft] = useState(
    !isEdit && !isDuplicate && !!draft && Object.keys(draft?.selected ?? {}).length > 0,
  );

  const [selected, setSelected] = useState<SelectedMap>(() => {
    if (isEdit) {
      if (!initialData?.items) return {};
      const init: SelectedMap = {};
      for (const item of initialData.items) {
        const k = `${item.kode}__${item.size}__${item.warna ?? ""}`;
        init[k] = item.qty;
      }
      return init;
    }
    if (isDuplicate) return {};
    return draft?.selected ?? {};
  });
  const [duplicateSeeded, setDuplicateSeeded] = useState(false);
  const [duplicateDropped, setDuplicateDropped] = useState(0);

  useEffect(() => {
    if (isEdit || isDuplicate) return;
    saveDraft({ fromLoc, toLoc, notes, selected, useCustomToLoc, customToLocText });
  }, [fromLoc, toLoc, notes, selected, useCustomToLoc, customToLocText, isEdit, isDuplicate]);

  function clearDraft() {
    clearDraftStorage();
    setHasDraft(false);
  }

  const { items: stokItems, loading: stokLoading } = useStokByLocation(
    fromLoc as StokLocation | "",
  );
  const { products } = useProducts();

  useEffect(() => {
    if (!isDuplicate || duplicateSeeded || stokLoading) return;
    const seeded: SelectedMap = {};
    let dropped = 0;
    for (const di of duplicateData!.items ?? []) {
      const loc = fromLoc as StokLocation;
      const avail = di.aggregate
        ? stokItems
            .filter((it) => it.kode === di.kode && it.size === di.size)
            .reduce((s, it) => s + (it[loc] ?? 0), 0)
        : (stokItems.find(
            (it) =>
              it.kode === di.kode && it.size === di.size && (it.warna ?? "") === (di.warna ?? ""),
          )?.[loc] ?? 0);
      const qty = Math.min(di.qty, avail);
      if (qty > 0) {
        seeded[`${di.kode}__${di.size}__${di.warna ?? ""}`] = qty;
      } else {
        dropped += 1;
      }
    }
    setSelected(seeded);
    setDuplicateDropped(dropped);
    setDuplicateSeeded(true);
  }, [isDuplicate, duplicateSeeded, stokLoading, stokItems, fromLoc, duplicateData]);

  const kodeOrderIndex = useMemo(() => {
    const map = new Map<string, number>();
    (products ?? []).forEach((p, i) => map.set(p.kode, i));
    return map;
  }, [products]);

  const totalDisplayItems = useMemo<StokWarnaRow[]>(() => {
    const loc = fromLoc as StokLocation;
    const byKodeSize = new Map<string, StokWarnaRow>();
    const rowCount = new Map<string, number>();
    for (const item of stokItems) {
      const k = `${item.kode}::${item.size}`;
      rowCount.set(k, (rowCount.get(k) ?? 0) + 1);
      let agg = byKodeSize.get(k);
      if (!agg) {
        agg = {
          id: k,
          kode: item.kode,
          size: item.size,
          warna: "_",
          gudang: 0,
          cideng: 0,
          tegalgubug: 0,
          ngorder: 0,
        };
        byKodeSize.set(k, agg);
      }
      agg[loc] += item[loc] ?? 0;
    }
    for (const item of stokItems) {
      if (item.warna === "_") continue;
      const agg = byKodeSize.get(`${item.kode}::${item.size}`);
      const qty = selected[`${item.kode}__${item.size}__${item.warna ?? ""}`] ?? 0;
      if (qty > 0 && agg) {
        agg[loc] = Math.max(0, agg[loc] - qty);
      }
    }
    return Array.from(byKodeSize.values()).filter(
      (it) => (rowCount.get(`${it.kode}::${it.size}`) ?? 0) > 1,
    );
  }, [stokItems, fromLoc, selected]);

  const createTransfer = useCreateTransfer();
  const updateTransfer = useUpdateTransfer();

  function handleFromLocChange(loc: string) {
    setFromLoc(loc);
    setSelected({});
    setSearch("");
  }

  // Dipanggil langsung dari <select> Dari/Ke Lokasi. Kalau belum ada nilai
  // sebelumnya (pilihan pertama) atau nilainya sama saja, langsung terapkan
  // — konfirmasi cuma perlu begitu ADA nilai sebelumnya yang mau diganti.
  function requestFromLocChange(newLoc: string) {
    if (!fromLoc || fromLoc === newLoc) {
      handleFromLocChange(newLoc);
      return;
    }
    setPendingLocChange({
      title: "Ganti Lokasi Asal?",
      description: `Lokasi asal akan diganti dari "${LOC_LABELS[fromLoc] ?? fromLoc}" ke "${LOC_LABELS[newLoc] ?? newLoc}" — barang yang sudah dipilih akan direset.`,
      apply: () => handleFromLocChange(newLoc),
    });
  }

  function requestToLocChange(newLoc: string) {
    if (!toLoc || toLoc === newLoc) {
      setToLoc(newLoc);
      return;
    }
    setPendingLocChange({
      title: "Ganti Lokasi Tujuan?",
      description: `Lokasi tujuan akan diganti dari "${LOC_LABELS[toLoc] ?? toLoc}" ke "${LOC_LABELS[newLoc] ?? newLoc}".`,
      apply: () => setToLoc(newLoc),
    });
  }

  function swapLocations() {
    if (useCustomToLoc || !fromLoc || !toLoc) return;
    const newFrom = toLoc;
    const newTo = fromLoc;
    handleFromLocChange(newFrom);
    setToLoc(newTo);
  }

  const groupedItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    const groups: Record<string, StokWarnaRow[]> = {};
    const sourceItems = activeTab === "total" ? totalDisplayItems : stokItems;
    for (const item of sourceItems) {
      const kodeMatch = item.kode.toLowerCase().includes(q);
      const sizeMatch = (item.size?.toLowerCase() ?? "").includes(q);
      const warnaMatch = (item.warna?.toLowerCase() ?? "").includes(q);
      if (q && !kodeMatch && !sizeMatch && !warnaMatch) continue;

      const group = (groups[item.kode] ??= []);
      if (q && !kodeMatch && (sizeMatch || warnaMatch)) {
        group.push(item);
      } else {
        group.push(item);
      }
    }

    return Object.entries(groups)
      .sort(([a], [b]) => compareKodeByProductOrder(a, b, kodeOrderIndex))
      .map(([kode, items]) => ({
        kode,
        items: items.sort((a, b) => {
          const sizeCompare = (a.size ?? "").localeCompare(b.size ?? "");
          if (sizeCompare !== 0) return sizeCompare;
          return (a.warna ?? "").localeCompare(b.warna ?? "");
        }),
      }));
  }, [activeTab, totalDisplayItems, stokItems, search, kodeOrderIndex]);

  function itemKey(item: Pick<StokWarnaRow, "kode" | "size" | "warna">) {
    return `${item.kode}__${item.size}__${item.warna ?? ""}`;
  }

  function getQty(item: StokWarnaRow) {
    return selected[itemKey(item)] ?? 0;
  }

  function getAvailable(item: StokWarnaRow) {
    return item[fromLoc as StokLocation] ?? 0;
  }

  function setQty(item: StokWarnaRow, val: string | number) {
    const qty = parseInt(String(val)) || 0;
    const max = getAvailable(item);
    const k = itemKey(item);
    setSelected((prev) => {
      const next = { ...prev };
      if (qty <= 0) {
        delete next[k];
      } else {
        next[k] = Math.min(qty, max);
      }
      return next;
    });
  }

  function addOne(item: StokWarnaRow) {
    const current = getQty(item);
    const max = getAvailable(item);
    if (current < max) setQty(item, current + 1);
  }

  function removeOne(item: StokWarnaRow) {
    const current = getQty(item);
    if (current > 0) setQty(item, current - 1);
  }

  function seriPenuh(kodeItems: StokWarnaRow[]) {
    setSelected((prev) => {
      const next = { ...prev };
      for (const item of kodeItems) {
        const avail = getAvailable(item);
        if (avail <= 0) continue;
        const k = itemKey(item);
        const current = prev[k] ?? 0;
        next[k] = Math.min(current + 1, avail);
      }
      return next;
    });
  }

  function resetKode(kodeItems: StokWarnaRow[]) {
    setSelected((prev) => {
      const next = { ...prev };
      for (const item of kodeItems) {
        delete next[itemKey(item)];
      }
      return next;
    });
  }

  const selectedItems = useMemo(() => {
    const byKey = new Map<string, StokWarnaRow>();
    for (const item of stokItems) byKey.set(itemKey(item), item);
    for (const item of totalDisplayItems) {
      if (!byKey.has(itemKey(item))) byKey.set(itemKey(item), item);
    }
    return Array.from(byKey.values())
      .map((item): SelectedItem | null => {
        const qty = selected[itemKey(item)] ?? 0;
        if (qty <= 0) return null;
        return {
          kode: item.kode,
          size: item.size,
          warna: item.warna ?? null,
          qty,
          stok_id: item.id,
          ...(item.warna === "_" ? { aggregate: true } : {}),
        };
      })
      .filter((i): i is SelectedItem => i !== null);
  }, [selected, stokItems, totalDisplayItems]);

  const totalQty = selectedItems.reduce((s, i) => s + i.qty, 0);

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    setError("");

    // BUG FIX (November 2026) — lihat catatan di state fromLoc/toLoc: wajib
    // dipilih manual, tidak boleh lolos dgn default kosong.
    if (!fromLoc) {
      setError("Pilih lokasi asal dulu.");
      return;
    }
    if (useCustomToLoc && !customToLocText.trim()) {
      setError("Isi nama lokasi tujuan.");
      return;
    }
    if (!effectiveToLoc) {
      setError("Pilih lokasi tujuan dulu.");
      return;
    }
    if (selectedItems.length === 0) {
      setError("Pilih minimal satu barang yang akan ditransfer.");
      return;
    }
    if (fromLoc === effectiveToLoc) {
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fromLocation: fromLoc,
        toLocation: effectiveToLoc,
        items: selectedItems.map(({ stok_id: _id, ...rest }) => rest),
        notes,
      };
      // BUG FIX (November 2026) — laporan admin: "Edit Transfer" malah
      // bikin transfer BARU, bukan mengubah yang lama — transfer lama
      // tetap nyangkut "pending" tanpa pernah tersentuh. Kalau admin
      // (tidak sadar) approve KEDUANYA, stok dipindah dua kali utk
      // barang yang sama, salah satu kemungkinan penyebab stok di
      // lokasi tujuan bisa melebihi produksi. Root cause: handleSubmit
      // SELALU memanggil createTransfer, tidak pernah updateTransfer,
      // walau tombolnya sendiri sudah bilang "Perbarui" saat isEdit.
      if (isEdit) {
        await updateTransfer(initialData!, payload);
        onSaved(initialData!);
      } else {
        const transfer = await createTransfer(payload);
        clearDraft();
        onSaved(transfer);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition";
  const labelCls = "block text-xs text-aurum-text-muted mb-1";

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-aurum-surface w-full max-w-lg mx-auto border-t-2 md:border border-aurum-border shadow-2xl h-[100dvh] md:h-[95dvh] flex flex-col">
        <div className="flex-shrink-0 bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-aurum-text font-semibold">
            {isEdit
              ? "Edit Transfer"
              : isDuplicate
                ? "Salin & Balik Transfer"
                : "Buat Transfer Stok"}
          </span>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl"
          >
            ✕
          </button>
        </div>

        {isDuplicate && (
          <div className="shrink-0 px-4 py-2 bg-aurum-accent-soft border-b border-aurum-accent text-xs text-aurum-accent">
            <p>
              Qty otomatis disesuaikan dengan stok yang tersedia sekarang di{" "}
              {LOC_LABELS[fromLoc] ?? fromLoc}.
            </p>
            {duplicateSeeded && duplicateDropped > 0 && (
              <p className="mt-0.5">
                {duplicateDropped} item tidak disertakan karena stoknya sudah kosong.
              </p>
            )}
          </div>
        )}

        {hasDraft && (
          <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-aurum-warning-soft border-b border-aurum-warning/30 text-xs text-aurum-warning">
            <span>Draft tersimpan dipulihkan.</span>
            <button
              type="button"
              onClick={() => {
                clearDraft();
                setSelected({});
                setFromLoc("");
                setToLoc("");
                setNotes("");
              }}
              className="underline hover:text-aurum-warning"
            >
              Hapus draft
            </button>
          </div>
        )}

        <div className="shrink-0 px-4 pt-4 pb-2 space-y-3 border-b border-aurum-border">
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <label className={labelCls}>Dari Lokasi</label>
              <select
                value={fromLoc}
                onChange={(e) => requestFromLocChange(e.target.value)}
                className={inputCls}
              >
                <option value="" disabled>
                  Pilih lokasi...
                </option>
                {TRANSFER_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {LOC_LABELS[loc]}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={swapLocations}
              disabled={useCustomToLoc || !fromLoc || !toLoc}
              title={
                useCustomToLoc
                  ? "Tidak bisa ditukar saat Ke Lokasi custom"
                  : "Tukar lokasi asal ↔ tujuan"
              }
              aria-label="Tukar lokasi asal dan tujuan"
              className="mt-[26px] w-9 h-9 flex-shrink-0 flex items-center justify-center border border-aurum-border text-aurum-text-muted hover:text-aurum-accent hover:border-aurum-accent transition disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ⇄
            </button>
            <div className="flex-1 min-w-0">
              <label className={labelCls}>Ke Lokasi</label>
              {useCustomToLoc ? (
                <input
                  type="text"
                  value={customToLocText}
                  onChange={(e) => setCustomToLocText(e.target.value)}
                  placeholder="Cth: Reseller Bandung"
                  className={inputCls}
                  autoFocus
                />
              ) : (
                <select
                  value={toLoc}
                  onChange={(e) => requestToLocChange(e.target.value)}
                  className={inputCls}
                >
                  <option value="" disabled>
                    Pilih lokasi...
                  </option>
                  {TRANSFER_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {LOC_LABELS[loc]}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => {
                  setUseCustomToLoc((v) => !v);
                  setCustomToLocText("");
                }}
                className="mt-1 text-[10px] font-body text-aurum-text-muted hover:text-aurum-accent transition underline"
              >
                {useCustomToLoc ? "← Pilih dari daftar" : "Lokasi lain →"}
              </button>
            </div>
          </div>
          {!useCustomToLoc && fromLoc && fromLoc === toLoc && (
            <p className="text-xs text-aurum-warning bg-aurum-warning-soft border border-aurum-warning/30 px-3 py-2">
              ⚠ Lokasi asal dan tujuan tidak boleh sama.
            </p>
          )}
          {useCustomToLoc && customToLocText.trim() && (
            <p className="text-xs text-aurum-warning bg-aurum-warning-soft border border-aurum-warning/30 px-3 py-2">
              ⚠ Stok tidak akan bertambah di lokasi ini (lokasi di luar sistem). Hanya stok di{" "}
              {LOC_LABELS[fromLoc] ?? fromLoc} yang berkurang saat disetujui.
            </p>
          )}
          <div className="flex border border-aurum-border text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("warna")}
              className={`flex-1 py-2 font-semibold transition ${activeTab === "warna" ? "bg-aurum-accent text-aurum-on-accent" : "text-aurum-text-muted hover:bg-aurum-surface-raised"}`}
            >
              Per Warna
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("total")}
              className={`flex-1 py-2 font-semibold transition border-l border-aurum-border ${activeTab === "total" ? "bg-aurum-accent text-aurum-on-accent" : "text-aurum-text-muted hover:bg-aurum-surface-raised"}`}
            >
              Tanpa Warna (Total)
            </button>
          </div>
          {activeTab === "total" && (
            <p className="text-xs text-aurum-text-muted bg-aurum-surface-raised border border-aurum-border px-3 py-2">
              Qty masuk sbg stok belum berwarna di{" "}
              {LOC_LABELS[effectiveToLoc] ?? (effectiveToLoc || "lokasi tujuan")} — otomatis dapat
              warna real saat terjual. Bisa dicampur dengan pilihan di tab Per Warna.
            </p>
          )}
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan (opsional)"
            className="w-full bg-aurum-bg border border-aurum-border px-3 py-2 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, ukuran, warna..."
              className="flex-1 min-w-0 bg-aurum-bg border border-aurum-border px-3 py-2 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent transition"
            />
            {totalQty > 0 && (
              <span className="shrink-0 text-xs font-bold text-aurum-accent">{totalQty} pcs</span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {!fromLoc ? (
            <p className="text-xs text-aurum-text-muted/70 py-8 text-center">
              Pilih lokasi asal dulu.
            </p>
          ) : stokLoading ? (
            <p className="text-xs text-aurum-text-muted py-8 text-center">Memuat stok...</p>
          ) : groupedItems.length === 0 ? (
            <p className="text-xs text-aurum-text-muted/70 py-8 text-center">
              {stokItems.length === 0
                ? `Tidak ada stok di ${LOC_LABELS[fromLoc]}`
                : activeTab === "total" && !search.trim()
                  ? "Semua produk di sini cuma 1 warna — pakai tab Per Warna."
                  : "Tidak ada hasil pencarian"}
            </p>
          ) : (
            <div className="divide-y divide-aurum-border">
              {groupedItems.map(({ kode, items: kodeItems }) => {
                const kodeQtyTotal = kodeItems.reduce(
                  (s, item) => s + (selected[itemKey(item)] ?? 0),
                  0,
                );
                return (
                  <div key={kode} className="border-b border-aurum-border last:border-b-0">
                    <div className="flex items-center justify-between px-3 py-2 bg-aurum-surface-raised border-b border-aurum-border sticky top-0 z-10">
                      <span className="font-mono font-bold text-sm text-aurum-text">{kode}</span>
                      <div className="flex items-center gap-2">
                        {kodeQtyTotal > 0 && (
                          <span className="text-xs font-bold text-aurum-accent">
                            {kodeQtyTotal} pcs
                          </span>
                        )}
                        {kodeQtyTotal > 0 && (
                          <button
                            type="button"
                            onClick={() => resetKode(kodeItems)}
                            className="text-[10px] font-body px-2 py-0.5 border border-aurum-border text-aurum-text-muted hover:border-aurum-danger hover:text-aurum-danger transition"
                          >
                            Reset
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => seriPenuh(kodeItems)}
                          className="text-[10px] font-body px-2 py-0.5 border border-aurum-accent text-aurum-accent hover:bg-aurum-accent hover:text-white transition"
                        >
                          Seri Penuh
                        </button>
                      </div>
                    </div>

                    {kodeItems.map((item) => {
                      const qty = getQty(item);
                      const avail = getAvailable(item);
                      const isSelected = qty > 0;
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center gap-3 pl-5 pr-3 py-2.5 border-b border-aurum-border last:border-b-0 transition ${
                            isSelected ? "bg-aurum-accent-soft" : "hover:bg-aurum-surface-raised"
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-aurum-text">
                                {item.size}
                              </span>
                              {item.warna && item.warna !== "_" && (
                                <span className="text-xs text-aurum-text-muted bg-aurum-bg border border-aurum-border px-1.5 py-0.5">
                                  {item.warna}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-xs mt-0.5 font-medium ${avail === 0 ? "text-aurum-danger" : avail < 3 ? "text-aurum-warning" : "text-aurum-success"}`}
                            >
                              {avail} pcs tersedia
                              {activeTab === "total" ? " (gabungan semua warna)" : ""}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => removeOne(item)}
                              disabled={qty === 0}
                              className="w-7 h-7 flex items-center justify-center border border-aurum-border bg-aurum-surface text-aurum-text hover:bg-aurum-surface-raised disabled:opacity-30 disabled:cursor-not-allowed text-base font-bold"
                            >
                              −
                            </button>
                            <NumberField
                              kind="integer"
                              min={0}
                              max={avail}
                              value={qty || ""}
                              placeholder="0"
                              onChange={(v) => setQty(item, v)}
                              className="w-10 text-center border border-aurum-border bg-aurum-surface text-aurum-text text-sm py-1 focus:outline-none focus:border-aurum-accent"
                            />
                            <button
                              type="button"
                              onClick={() => addOne(item)}
                              disabled={qty >= avail || avail === 0}
                              className="w-7 h-7 flex items-center justify-center border border-aurum-border bg-aurum-surface text-aurum-text hover:bg-aurum-surface-raised disabled:opacity-30 disabled:cursor-not-allowed text-base font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="shrink-0">
          {selectedItems.length > 0 && (
            <RingkasanAccordion
              selectedItems={selectedItems}
              totalQty={totalQty}
              kodeOrderIndex={kodeOrderIndex}
            />
          )}
          {error && (
            <p className="text-sm text-aurum-danger bg-aurum-danger-soft border border-aurum-danger/30 px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border grid grid-cols-2">
          <button
            type="button"
            onClick={onClose}
            className="py-4 text-sm font-semibold text-aurum-text-muted hover:text-aurum-text transition border-r border-aurum-border"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={
              saving ||
              selectedItems.length === 0 ||
              !fromLoc ||
              !effectiveToLoc ||
              (useCustomToLoc && !customToLocText.trim())
            }
            className="py-4 text-sm font-semibold text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-40"
          >
            {saving ? "Menyimpan..." : isEdit ? "Perbarui" : "Buat Surat Jalan"}
          </button>
        </div>
      </div>

      {pendingLocChange && (
        <LocationChangeConfirmModal
          title={pendingLocChange.title}
          description={pendingLocChange.description}
          onConfirm={() => {
            pendingLocChange.apply();
            setPendingLocChange(null);
          }}
          onCancel={() => setPendingLocChange(null)}
        />
      )}
    </div>
  );
}
