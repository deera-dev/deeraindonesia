import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type FormEvent, useEffect, useState } from "react";
import { BahanPickerModal, useBahanOptions } from "../../produksi-hpp";
import type { BahanOption } from "../../produksi-hpp/schema";
import { fetchHppTemplate, useCreateBatches, useKaryawanPotong, useUpdateBatch } from "../hooks";
import type { BatchEntryInput, BatchSize, HppTemplate, ProduksiBatch } from "../schema";
import {
  buildKode,
  type DraftEntry,
  entryTotalKain,
  fmtRp,
  genBatchNo,
  initQtyMap,
  initVariants,
  initWarnaList,
  inputCls,
  labelCls,
  newEntry,
  parseKode,
} from "../utils";
import KodeProdukList from "./KodeProdukList";
import QtyList from "./QtyList";
import UkuranList from "./UkuranList";

type QtyMap = DraftEntry["qtyMap"];

function errMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function bahanKey(b: BahanOption): string {
  return `${b._type}-${b.id}`;
}

export interface BatchPrefill {
  sampelId: string;
  kode?: string | null;
  kodeBahan?: string | null;
  nama?: string | null;
  sizes?: string[];
  warna?: string[];
}

function prefillEntry(p: BatchPrefill): DraftEntry {
  const base = newEntry();
  const { angka, bahan } = parseKode(p.kode);
  return {
    ...base,
    kodeAngka: angka,
    kodeBahan: bahan || (p.kodeBahan ?? "").toUpperCase(),
    nama: p.nama ?? "",
    variants: base.variants.map((v) => ({ ...v, aktif: (p.sizes ?? []).includes(v.size) })),
    warnaList: (p.warna ?? []).filter((w) => w && w !== "_").map((w) => w.toUpperCase()),
  };
}

export default function BatchForm({
  initial,
  prefill,
  onSave,
  onCancel,
}: {
  initial?: ProduksiBatch | null;
  prefill?: BatchPrefill | null;
  onSave: () => unknown;
  onCancel: () => void;
}) {
  const invalidateProducts = useInvalidateProducts();
  const createBatches = useCreateBatches();
  const updateBatch = useUpdateBatch();
  const { karyawanList: tukangPotongList } = useKaryawanPotong();
  const bahanOptions = useBahanOptions();
  const isEdit = !!initial;
  const today = new Date().toISOString().split("T")[0] as string;

  const [batchNo, setBatchNo] = useState(initial?.batch_no ?? genBatchNo());
  const [tanggal, setTanggal] = useState(initial?.tanggal_produksi ?? today);
  const [tukangPotongId, setTukangPotongId] = useState(initial?.tukang_potong_id ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const tukangPotongNama = tukangPotongList.find((k) => k.id === tukangPotongId)?.nama ?? "";

  const { angka: initAngka, bahan: initBahanKode } = isEdit
    ? parseKode(initial!.kode_produk)
    : { angka: "", bahan: "" };
  const [kodeAngka, setKodeAngka] = useState(isEdit ? initAngka : "");
  const [kodeBahan, setKodeBahan] = useState(isEdit ? initBahanKode : "");
  const [variants, setVariants] = useState(
    isEdit ? initVariants(initial!.sizes) : initVariants([]),
  );
  const [warnaInput, setWarnaInput] = useState("");
  const [warnaList, setWarnaList] = useState<string[]>(isEdit ? initWarnaList(initial!.sizes) : []);
  const [qtyMap, setQtyMap] = useState<QtyMap>(isEdit ? initQtyMap(initial!.sizes) : {});
  const [template, setTemplate] = useState<HppTemplate | null>(null);
  const [loadingTpl, setLoadingTpl] = useState(false);
  const [upahJahit, setUpahJahit] = useState(
    isEdit && (initial!.upah_jahit ?? 0) > 0 ? String(initial!.upah_jahit) : "",
  );

  const editKode = buildKode(kodeAngka, kodeBahan);
  const nama = (initial?.nama_produk || "").trim() || editKode;
  const editActiveVariants = variants.filter((v) => v.aktif);
  const editEffectiveWarna = warnaList.length > 0 ? warnaList : ["_"];
  const editTotalKain = Object.values(qtyMap).reduce(
    (s, wMap) => s + Object.values(wMap).reduce<number>((ss, q) => ss + (Number(q) || 0), 0),
    0,
  );

  useEffect(() => {
    if (!isEdit) return;
    if (!editKode || !editKode.match(/^D-\w+-[A-Z]+$/i)) {
      setTemplate(null);
      return;
    }
    setLoadingTpl(true);
    fetchHppTemplate(editKode).then((t) => {
      setTemplate(t);
      setLoadingTpl(false);
    });
  }, [editKode, isEdit]);

  const [productEntries, setProductEntries] = useState<DraftEntry[]>(() =>
    isEdit ? [] : [prefill ? prefillEntry(prefill) : newEntry()],
  );

  const [sharedWarnaInput, setSharedWarnaInput] = useState("");
  const [sharedWarnaList, setSharedWarnaList] = useState<string[]>(() =>
    prefill && !isEdit ? prefillEntry(prefill).warnaList : [],
  );

  function sharedAddWarna() {
    const w = sharedWarnaInput.trim().toUpperCase();
    if (!w || sharedWarnaList.includes(w)) {
      setSharedWarnaInput("");
      return;
    }
    const next = [...sharedWarnaList, w];
    setSharedWarnaList(next);
    setProductEntries((prev) => prev.map((e) => ({ ...e, warnaList: next })));
    setSharedWarnaInput("");
  }

  function sharedRemoveWarna(w: string) {
    const next = sharedWarnaList.filter((x) => x !== w);
    setSharedWarnaList(next);
    setProductEntries((prev) =>
      prev.map((e) => {
        const newQtyMap = { ...e.qtyMap };
        for (const size of Object.keys(newQtyMap)) {
          if (newQtyMap[size]) {
            const s = { ...newQtyMap[size] };
            delete s[w];
            newQtyMap[size] = s;
          }
        }
        return { ...e, warnaList: next, qtyMap: newQtyMap };
      }),
    );
  }

  const [sharedBahanList, setSharedBahanList] = useState<BahanOption[]>([]);
  const [showBahanPicker, setShowBahanPicker] = useState(false);
  const [sharedUpahJahit, setSharedUpahJahit] = useState("");
  const [sharedKodeBahan, setSharedKodeBahan] = useState("");

  function addSharedBahan(opt: BahanOption) {
    if (sharedBahanList.some((b) => bahanKey(b) === bahanKey(opt))) return;
    const next = [...sharedBahanList, opt];
    setSharedBahanList(next);
    setProductEntries((prev) => prev.map((e) => ({ ...e, bahan: next[0]?.nama_bahan ?? "" })));
  }
  function removeSharedBahan(opt: BahanOption) {
    const next = sharedBahanList.filter((b) => bahanKey(b) !== bahanKey(opt));
    setSharedBahanList(next);
    setProductEntries((prev) => prev.map((e) => ({ ...e, bahan: next[0]?.nama_bahan ?? "" })));
  }
  function updateSharedUpahJahit(v: string) {
    const prevShared = sharedUpahJahit;
    setSharedUpahJahit(v);
    setProductEntries((prev) =>
      prev.map((e) => ((e.upahJahit ?? "") === prevShared ? { ...e, upahJahit: v } : e)),
    );
  }
  function updateSharedKodeBahan(v: string) {
    const vUpper = v.toUpperCase();
    const prevShared = sharedKodeBahan;
    setSharedKodeBahan(vUpper);
    setProductEntries((prev) =>
      prev.map((e) => ((e.kodeBahan ?? "") === prevShared ? { ...e, kodeBahan: vUpper } : e)),
    );
  }

  const kodeValues = productEntries.map((e) => buildKode(e.kodeAngka, e.kodeBahan));

  useEffect(() => {
    if (isEdit) return;
    productEntries.forEach((entry, idx) => {
      const kode = buildKode(entry.kodeAngka, entry.kodeBahan);
      if (!kode || !kode.match(/^D-\w+-[A-Z]+$/i)) return;
      if (entry.templateFetched === kode) return;
      setProductEntries((prev) =>
        prev.map((e, i) => (i === idx ? { ...e, loadingTpl: true, templateFetched: kode } : e)),
      );
      fetchHppTemplate(kode).then((t) => {
        setProductEntries((prev) =>
          prev.map((e, i) => (i === idx ? { ...e, template: t ?? false, loadingTpl: false } : e)),
        );
      });
    });
  }, [isEdit, kodeValues.join(",")]);

  function updateEntry(idx: number, updates: Partial<DraftEntry>) {
    setProductEntries((prev) => prev.map((e, i) => (i === idx ? { ...e, ...updates } : e)));
  }

  function removeEntry(idx: number) {
    setProductEntries((prev) => prev.filter((_, i) => i !== idx));
  }

  function addEntry() {
    setProductEntries((prev) => [
      ...prev,
      {
        ...newEntry(),
        warnaList: sharedWarnaList,
        bahan: sharedBahanList[0]?.nama_bahan ?? "",
        upahJahit: sharedUpahJahit,
        kodeBahan: sharedKodeBahan,
      },
    ]);
  }

  function editAddWarna() {
    const w = warnaInput.trim().toUpperCase();
    if (w && !warnaList.includes(w)) setWarnaList((prev) => [...prev, w]);
    setWarnaInput("");
  }
  function editRemoveWarna(w: string) {
    setWarnaList((prev) => prev.filter((x) => x !== w));
    setQtyMap((prev) => {
      const next = { ...prev };
      for (const size of Object.keys(next)) {
        if (next[size]) {
          const s = { ...next[size] };
          delete s[w];
          next[size] = s;
        }
      }
      return next;
    });
  }
  function editSetQty(size: string, warna: string, val: string) {
    setQtyMap((prev) => ({ ...prev, [size]: { ...(prev[size] ?? {}), [warna]: val } }));
  }

  function entrySetQty(idx: number, size: string, warna: string, val: string) {
    const entry = productEntries[idx];
    if (!entry) return;
    updateEntry(idx, {
      qtyMap: { ...entry.qtyMap, [size]: { ...(entry.qtyMap[size] ?? {}), [warna]: val } },
    });
  }
  function entryToggleVariant(idx: number, vidx: number) {
    const entry = productEntries[idx];
    if (!entry) return;
    updateEntry(idx, {
      variants: entry.variants.map((v, i) => (i === vidx ? { ...v, aktif: !v.aktif } : v)),
    });
  }

  function buildEntryDto(entry: DraftEntry, errLabel: string): BatchEntryInput {
    const entryKode = buildKode(entry.kodeAngka, entry.kodeBahan);
    if (!entry.kodeAngka.trim() || !entry.kodeBahan.trim())
      throw new Error(`${errLabel}: kode produk belum lengkap.`);
    const activeV = entry.variants.filter((v) => v.aktif);
    if (activeV.length === 0) throw new Error(`${entryKode}: pilih minimal 1 ukuran.`);
    const totalK = entryTotalKain(entry);
    if (totalK === 0) throw new Error(`${entryKode}: isi qty produksi minimal 1.`);
    const effWarna = entry.warnaList.length > 0 ? entry.warnaList : ["_"];

    const sizes: BatchSize[] = [];
    for (const v of activeV) {
      const warnaItems = effWarna
        .map((w) => ({ warna: w, qty: Number(entry.qtyMap[v.size]?.[w]) || 0 }))
        .filter((x) => x.qty > 0);
      if (warnaItems.length > 0) sizes.push({ size: v.size, warna: warnaItems });
    }

    return {
      kode: entryKode,
      nama: (entry.nama || "").trim() || entryKode,
      bahan: (entry.bahan || "").trim(),
      activeVariants: activeV,
      warnaList: entry.warnaList,
      sizes,
      totalKain: totalK,
      template: entry.template || null,
      upahJahit: Number(entry.upahJahit) || 0,
    };
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    try {
      if (isEdit) {
        if (!kodeAngka.trim() || !kodeBahan.trim()) throw new Error("Kode produk wajib diisi.");
        if (editActiveVariants.length === 0) throw new Error("Pilih minimal 1 ukuran.");
        if (editTotalKain === 0) throw new Error("Isi qty produksi minimal 1.");

        const sizes: BatchSize[] = [];
        for (const v of editActiveVariants) {
          const warnaItems = editEffectiveWarna
            .map((w) => ({ warna: w, qty: Number(qtyMap[v.size]?.[w]) || 0 }))
            .filter((x) => x.qty > 0);
          if (warnaItems.length > 0) sizes.push({ size: v.size, warna: warnaItems });
        }
        const bahanDipakai =
          (
            (initial!.hpp_snapshot as Pick<HppTemplate, "bahan_items"> | null) ?? template
          )?.bahan_items?.map((b) => ({
            nama_bahan: b.nama_bahan,
            kode_bahan: b.kode_bahan ?? "",
            satuan: b.satuan,
            jumlah: Math.round((Number(b.qty_per_baju) || 0) * editTotalKain * 100) / 100,
          })) ??
          initial!.bahan_dipakai ??
          [];

        const extraEntries = productEntries.map((entry, idx) =>
          buildEntryDto(entry, `Produk tambahan ${idx + 1}`),
        );

        const { jahitCardsError, extraFailures } = await updateBatch(
          {
            initial: initial!,
            kode: editKode,
            nama: nama.trim(),
            tanggal,
            totalKain: editTotalKain,
            sizes,
            bahanDipakai,
            batchNo,
            upahJahit: Number(upahJahit) || 0,
            tukangPotongId: tukangPotongId || null,
            tukangPotongNama: tukangPotongNama || null,
          },
          extraEntries,
          {
            batchNo,
            tanggal,
            tukangPotongId: tukangPotongId || null,
            tukangPotongNama: tukangPotongNama || null,
            bahanList: sharedBahanList,
          },
        );

        invalidateProducts();
        if (jahitCardsError) {
          toast.warn(
            `Batch ${batchNo} tersimpan, tapi kartu jahit ${editKode} gagal dibuat otomatis (${errMessage(jahitCardsError)}). Buka lagi batch ini & Simpan utk coba ulang.`,
          );
        }
        if (extraFailures?.length) {
          toast.warn(
            `Produk tambahan ${extraFailures.join(", ")} tersimpan, tapi kartu jahitnya gagal dibuat otomatis. Buka lagi batch ini & Simpan utk coba ulang.`,
          );
        }
      } else {
        if (productEntries.length === 0) throw new Error("Tambah minimal 1 produk.");

        const entries = productEntries.map((entry, idx) =>
          buildEntryDto(entry, `Produk ${idx + 1}`),
        );

        const { failures } = await createBatches(entries, {
          sampelId: prefill?.sampelId ?? null,
          batchNo,
          tanggal,
          tukangPotongId: tukangPotongId || null,
          tukangPotongNama: tukangPotongNama || null,
          bahanList: sharedBahanList,
        });

        invalidateProducts();
        if (failures.length > 0) {
          toast.warn(
            `Batch ${batchNo} tersimpan, tapi kartu jahit utk ${failures.join(", ")} gagal dibuat otomatis. Buka lagi batch-nya & Simpan utk coba ulang.`,
          );
        }
      }

      const msg =
        !isEdit && productEntries.length > 1
          ? `${productEntries.length} produk & batch berhasil dibuat.`
          : isEdit
            ? `Batch ${batchNo} berhasil diperbarui.`
            : `Batch ${batchNo} berhasil dibuat.`;
      toast.success(msg);
      await onSave();
    } catch (e) {
      setErr(errMessage(e));
      toast.error(friendlyError("menyimpan batch", e));
    } finally {
      setSaving(false);
    }
  }

  const totalBajuAll = productEntries.reduce((s, e) => s + entryTotalKain(e), 0);
  const pickedBahanOptions = bahanOptions.filter(
    (o) => !sharedBahanList.some((b) => bahanKey(b) === bahanKey(o)),
  );

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col h-full">
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2 space-y-5">
          <section className="space-y-3">
            <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
              Info Batch
            </p>
            <div>
              <label className={labelCls}>No. Batch</label>
              <input
                type="text"
                className={inputCls}
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Tanggal Produksi</label>
              <input
                type="date"
                className={inputCls}
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>
                Tukang Potong{" "}
                <span className="normal-case text-aurum-text-muted">
                  (dipakai di kartu Jahit yang di-print)
                </span>
              </label>
              {tukangPotongList.length === 0 ? (
                <p className="text-xs text-aurum-text-muted">
                  Belum ada karyawan tim Potong aktif. Tambahkan dulu di Finance &rarr; Karyawan.
                </p>
              ) : (
                <select
                  className={inputCls}
                  value={tukangPotongId}
                  onChange={(e) => setTukangPotongId(e.target.value)}
                >
                  <option value="">— Pilih tukang potong —</option>
                  {tukangPotongList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </section>

          {isEdit && (
            <>
              <section className="space-y-3">
                <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
                  Identitas Produk
                </p>
                <div>
                  <label className={labelCls}>Kode Produk</label>
                  <div className="flex gap-2 items-center">
                    <span className="text-sm text-aurum-text-muted shrink-0">D -</span>
                    <input
                      type="text"
                      placeholder="07"
                      className={`${inputCls} flex-1`}
                      value={kodeAngka}
                      onChange={(e) => setKodeAngka(e.target.value)}
                    />
                    <span className="text-sm text-aurum-text-muted shrink-0">-</span>
                    <input
                      type="text"
                      placeholder="OSK"
                      className={`${inputCls} flex-1`}
                      value={kodeBahan}
                      onChange={(e) => setKodeBahan(e.target.value.toUpperCase())}
                    />
                  </div>
                  {editKode && (
                    <p className="text-xs text-aurum-text-muted mt-1">
                      Kode: <span className="font-semibold text-aurum-accent">{editKode}</span>
                      {editKode !== initial!.kode_produk && (
                        <span className="ml-2 text-aurum-warning">
                          ⚠ berubah dari {initial!.kode_produk}
                        </span>
                      )}
                      {loadingTpl && <span className="ml-2">Mengecek HPP...</span>}
                      {!loadingTpl && template && (
                        <span className="ml-2 text-aurum-success">✓ Template HPP ditemukan</span>
                      )}
                      {!loadingTpl && !template && (
                        <span className="ml-2 text-aurum-warning">⚠ Belum ada Template HPP</span>
                      )}
                    </p>
                  )}
                  {!loadingTpl && !template && (
                    <p className="text-[10px] text-aurum-warning bg-aurum-warning/10 px-2 py-1.5 mt-1 leading-snug">
                      Tanpa Template HPP, pemakaian bahan batch ini tidak tercatat di Stok Bahan.
                      Simpan perubahan tetap akan menyimpan pemakaian bahan lama (jika ada) apa
                      adanya — buat Template HPP dulu lalu simpan ulang, atau gunakan tombol
                      &ldquo;Sinkronkan&rdquo; di kartu batch nanti.
                    </p>
                  )}
                </div>
                <div>
                  <label className={labelCls}>Upah Jahit</label>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    placeholder="Cth: 25000"
                    value={upahJahit}
                    onChange={(e) => setUpahJahit(e.target.value)}
                  />
                </div>
              </section>

              <section className="space-y-3">
                <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
                  Ukuran
                </p>
                {variants.map((v, idx) => (
                  <label key={v.size} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-aurum-accent"
                      checked={v.aktif}
                      onChange={() =>
                        setVariants((prev) =>
                          prev.map((vv, i) => (i === idx ? { ...vv, aktif: !vv.aktif } : vv)),
                        )
                      }
                    />
                    <span className="text-sm text-aurum-text">{v.size}</span>
                    <span className="text-xs text-aurum-text-muted">
                      LD {v.ld} · PB {v.pb}
                    </span>
                  </label>
                ))}
              </section>

              <section className="space-y-3">
                <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
                  Warna
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Cth: HITAM"
                    value={warnaInput}
                    onChange={(e) => setWarnaInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        editAddWarna();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={editAddWarna}
                    className="px-4 py-2.5 text-sm font-body border border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition shrink-0"
                  >
                    Tambah
                  </button>
                </div>
                {warnaList.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {warnaList.map((w) => (
                      <span
                        key={w}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-aurum-surface-raised border border-aurum-border text-sm"
                      >
                        {w}
                        <button
                          type="button"
                          onClick={() => editRemoveWarna(w)}
                          className="text-aurum-danger hover:text-aurum-danger leading-none"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </section>

              {editActiveVariants.length > 0 && (
                <section className="space-y-3">
                  <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
                    Qty Produksi{" "}
                    <span className="normal-case text-aurum-text-muted">
                      ({editTotalKain} total)
                    </span>
                  </p>
                  {editActiveVariants.map((v) => (
                    <div key={v.size}>
                      <p className="text-xs font-semibold text-aurum-text mb-2">{v.size}</p>
                      <div className="space-y-2">
                        {editEffectiveWarna.map((w) => (
                          <div key={w} className="flex items-center gap-3">
                            <span className="w-24 shrink-0 text-sm text-aurum-text-muted">
                              {w === "_" ? "— (tanpa warna)" : w}
                            </span>
                            <input
                              type="number"
                              min="0"
                              className={inputCls}
                              placeholder="0"
                              value={qtyMap[v.size]?.[w] ?? ""}
                              onChange={(e) => editSetQty(v.size, w, e.target.value)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}

          <section className="space-y-3">
            <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
              Warna
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                className={inputCls}
                placeholder="Cth: HITAM"
                value={sharedWarnaInput}
                onChange={(e) => setSharedWarnaInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    sharedAddWarna();
                  }
                }}
              />
              <button
                type="button"
                onClick={sharedAddWarna}
                className="px-4 py-2.5 text-sm font-body border border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition shrink-0"
              >
                Tambah
              </button>
            </div>
            {sharedWarnaList.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {sharedWarnaList.map((w) => (
                  <span
                    key={w}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-aurum-surface-raised border border-aurum-border text-sm"
                  >
                    {w}
                    <button
                      type="button"
                      onClick={() => sharedRemoveWarna(w)}
                      className="text-aurum-danger hover:text-aurum-danger leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
              Detail Produk
            </p>
            <div>
              <label className={labelCls}>Kode Bahan</label>
              <input
                type="text"
                className={`${inputCls}`}
                placeholder="Cth: OSK"
                value={sharedKodeBahan}
                onChange={(e) => updateSharedKodeBahan(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Bahan</label>
              {sharedBahanList.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setShowBahanPicker(true)}
                  className={`${inputCls} text-left text-aurum-text-muted`}
                >
                  Pilih bahan...
                </button>
              ) : (
                <div className="space-y-2">
                  {sharedBahanList.map((b) => (
                    <div
                      key={bahanKey(b)}
                      className="flex items-center gap-2 px-3 py-2.5 bg-aurum-surface border border-aurum-border text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-aurum-text truncate">{b.nama_bahan}</p>
                        <p className="text-xs text-aurum-text-muted">
                          {fmtRp(b.harga_satuan)}/{b.satuan}
                          {b.kode_bahan ? ` · ${b.kode_bahan}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSharedBahan(b)}
                        className="text-aurum-danger hover:text-aurum-danger text-lg leading-none shrink-0"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowBahanPicker(true)}
                    className="text-xs font-body text-aurum-accent hover:text-aurum-accent transition"
                  >
                    + Tambah Bahan
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className={labelCls}>Upah Jahit</label>
              <input
                type="number"
                min="0"
                className={inputCls}
                placeholder="Cth: 25000"
                value={sharedUpahJahit}
                onChange={(e) => updateSharedUpahJahit(e.target.value)}
              />
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-aurum-border">
              <p className="text-xs font-body text-aurum-text-muted">
                {isEdit ? (
                  <>
                    Tambah Produk ke Batch Ini
                    {productEntries.length > 0 && (
                      <span className="ml-2 normal-case font-normal text-aurum-text-muted">
                        ({productEntries.length} produk)
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    Kode Produk
                    {productEntries.length > 1 && (
                      <span className="ml-2 normal-case font-normal text-aurum-text-muted">
                        ({productEntries.length} produk · {totalBajuAll} baju total)
                      </span>
                    )}
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={addEntry}
                className="text-xs font-body text-aurum-accent hover:text-aurum-accent transition"
              >
                + Tambah Produk
              </button>
            </div>

            <KodeProdukList
              entries={productEntries}
              canRemove={productEntries.length > 1}
              onKodeAngkaChange={(idx, v) =>
                updateEntry(idx, { kodeAngka: v, templateFetched: "" })
              }
              onUpahJahitChange={(idx, v) => updateEntry(idx, { upahJahit: v })}
              onRemove={removeEntry}
            />
          </section>

          {productEntries.length > 0 && (
            <section className="space-y-3">
              <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
                Ukuran
              </p>
              <UkuranList
                entries={productEntries}
                onToggleVariant={(idx, vidx) => entryToggleVariant(idx, vidx)}
              />
            </section>
          )}

          {productEntries.length > 0 && (
            <section className="space-y-3">
              <p className="text-xs font-body text-aurum-text-muted pb-1 border-b border-aurum-border">
                Qty Produksi
              </p>
              <QtyList
                entries={productEntries}
                onSetQty={(idx, size, warna, val) => entrySetQty(idx, size, warna, val)}
              />
            </section>
          )}

          {err && <p className="text-sm text-aurum-danger py-1">{err}</p>}
        </div>

        <div className="shrink-0 border-t border-aurum-border px-4 pt-3 pb-3 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 font-body text-sm border border-aurum-border text-aurum-text hover:border-aurum-text transition"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || (!isEdit && totalBajuAll === 0) || (isEdit && editTotalKain === 0)}
            className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover disabled:opacity-60 transition"
          >
            {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat Produk & Batch"}
          </button>
        </div>
      </form>

      {showBahanPicker && (
        <BahanPickerModal
          options={pickedBahanOptions}
          onSelect={(opt) => {
            addSharedBahan(opt);
            setShowBahanPicker(false);
          }}
          onClose={() => setShowBahanPicker(false)}
        />
      )}
    </>
  );
}
