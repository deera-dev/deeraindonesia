import type { Product } from "@deera/shared/features/products/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useEffect, useRef, useState } from "react";
import type { BukuPotonganData, ChangedMap, LocKey, OverflowPlan, StokWarnaRow } from "../schema";
import {
  buildChanged,
  bukuCompare,
  computeSizeCount,
  dikerjakanKey,
  LOCS,
  SIZE_ORDER,
} from "../utils";
import DiffSummary from "./DiffSummary";
import ProductPhotoBanner from "./ProductPhotoBanner";
import SizeCountSection from "./SizeCountSection";

export default function ProductCountSheet({
  product,
  rows,
  loc,
  dikerjakanMap = {},
  buku,
  onClose,
  onSubmit,
  onPreviewOverflow,
  hasNext,
}: {
  product: Pick<Product, "kode" | "nama" | "image">;
  rows: StokWarnaRow[];
  loc: LocKey;
  dikerjakanMap?: Record<string, number>;
  buku?: BukuPotonganData;
  onClose: () => void;
  onSubmit: (payload: { changed: ChangedMap; selisih: number; next: boolean }) => Promise<void>;
  onPreviewOverflow?: (changed: ChangedMap) => Promise<OverflowPlan | null | undefined>;
  hasNext?: boolean;
}) {
  useBackButtonClose(true, () => tryClose());
  const [entries, setEntries] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<Record<string, string>>({});
  const [step, setStep] = useState<"isi" | "periksa">("isi");
  const [saving, setSaving] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [overflowPlan, setOverflowPlan] = useState<OverflowPlan | null>(null);

  const locLabel = LOCS.find((l) => l.key === loc)?.label ?? loc;
  const sizes = [...new Set(rows.map((r) => r.size))].sort(
    (a, b) => (SIZE_ORDER[a] ?? 99) - (SIZE_ORDER[b] ?? 99),
  );
  const bySize = (size: string) => rows.filter((r) => r.size === size);
  const results = sizes.map((size) =>
    computeSizeCount({
      kode: product.kode,
      size,
      sizeRows: bySize(size),
      loc,
      entries,
      totalRaw: totals[size] ?? "",
    }),
  );
  const changes = results.flatMap((r) => r.changes);
  const selisih = changes.reduce((s, c) => s + (c.next - c.old), 0);
  const dirty =
    Object.values(entries).some((v) => v !== "") || Object.values(totals).some((v) => v !== "");
  const anyOver = results.some((r) => r.over);
  const cmp = bukuCompare(buku, product.kode, rows, selisih);

  const changesKey = JSON.stringify(changes.map((c) => [c.row.id, c.next]));
  useEffect(() => {
    let cancelled = false;
    if (step !== "periksa" || !onPreviewOverflow || changes.length === 0) {
      setOverflowPlan(null);
      return undefined;
    }
    onPreviewOverflow(buildChanged(changes, loc))
      .then((plan) => !cancelled && setOverflowPlan(plan?.overflow ? plan : null))
      .catch(() => !cancelled && setOverflowPlan(null));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, changesKey, loc]);
  const gudangTake = (overflowPlan?.sizes ?? []).reduce((s, z) => s + Number(z.take_total || 0), 0);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (e.key !== "Enter" || target.tagName !== "INPUT" || !bodyRef.current) return;
    e.preventDefault();
    const inputs = [...bodyRef.current.querySelectorAll<HTMLInputElement>("[data-count-input]")];
    inputs[inputs.indexOf(target as HTMLInputElement) + 1]?.focus();
  }

  function tryClose() {
    if (dirty && !confirmClose) setConfirmClose(true);
    else onClose();
  }

  async function submit(next: boolean) {
    setSaving(true);
    try {
      await onSubmit({ changed: buildChanged(changes, loc), selisih, next });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={tryClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-mono text-base font-bold text-aurum-text">{product.kode}</h2>
            <p className="text-xs text-aurum-text-muted truncate">
              {product.nama} · <b>{locLabel}</b> ·{" "}
              {step === "isi" ? "Langkah 1/2: isi hitungan" : "Langkah 2/2: periksa"}
            </p>
          </div>
          <button
            onClick={tryClose}
            aria-label="Tutup"
            className="text-2xl px-2 text-aurum-text-muted flex-shrink-0"
          >
            ×
          </button>
        </div>
        <ProductPhotoBanner image={product.image} kode={product.kode} />

        <div
          ref={bodyRef}
          onKeyDown={handleKeyDown}
          className="flex-1 overflow-y-auto divide-y divide-aurum-border"
        >
          {confirmClose && (
            <div className="px-4 py-3 bg-aurum-warning/10 text-sm text-aurum-warning" role="alert">
              Hitungan di layar ini belum disimpan.{" "}
              <button className="underline font-bold" onClick={onClose}>
                Tutup tanpa simpan
              </button>{" "}
              ·{" "}
              <button className="underline font-bold" onClick={() => setConfirmClose(false)}>
                Lanjut hitung
              </button>
            </div>
          )}
          {step === "isi" ? (
            sizes.length === 0 ? (
              <p className="px-4 py-6 text-sm text-aurum-text-muted/70 italic">
                Belum ada data stok untuk produk ini.
              </p>
            ) : (
              sizes.map((size) => (
                <SizeCountSection
                  key={size}
                  kode={product.kode}
                  size={size}
                  sizeRows={bySize(size)}
                  loc={loc}
                  entries={entries}
                  totalRaw={totals[size] ?? ""}
                  dikerjakan={dikerjakanMap[dikerjakanKey(product.kode, size)] ?? 0}
                  buku={buku}
                  onEntry={(id, v) => setEntries((p) => ({ ...p, [String(id)]: v }))}
                  onTotal={(sz, v) => setTotals((p) => ({ ...p, [sz]: v }))}
                />
              ))
            )
          ) : (
            <DiffSummary changes={changes} />
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 space-y-2">
          {step === "periksa" && changes.length > 0 && (
            <p className="text-sm text-aurum-text text-center">
              Stok {locLabel} berubah:{" "}
              <b>
                {selisih > 0 ? "+" : ""}
                {selisih} pcs
              </b>
            </p>
          )}
          {step === "periksa" && overflowPlan && (
            <div
              data-testid="overflow-info"
              className="text-xs px-2 py-1.5 border border-aurum-accent/40 bg-aurum-accent/10 text-aurum-accent space-y-0.5"
            >
              <p className="font-semibold">
                Stok Gudang otomatis berkurang {gudangTake} pcs (stok + terjual tidak boleh melebihi
                produksi)
              </p>
              {overflowPlan.sizes.flatMap((z) =>
                z.adjustments.map((a) => (
                  <p key={z.size + a.warna}>
                    {z.size} · {a.warna === "_" ? "Tanpa warna" : a.warna}: gudang {a.gudang_from} →{" "}
                    {a.gudang_to}
                  </p>
                )),
              )}
              {overflowPlan.sizes.some((z) => Number(z.unresolved) > 0) && (
                <p className="text-aurum-warning">
                  Stok gudang tidak cukup untuk menutup semuanya, periksa lagi hitungan.
                </p>
              )}
            </div>
          )}
          {step === "periksa" && cmp && (
            <p
              data-testid="buku-compare"
              className={`text-xs text-center px-2 py-1.5 border ${
                cmp.selisih === 0
                  ? "text-aurum-success border-aurum-success/40 bg-aurum-success/10"
                  : "text-aurum-warning border-aurum-warning/40 bg-aurum-warning/10"
              }`}
            >
              {cmp.selisih === 0
                ? `✓ Cocok dengan buku potongan: total semua lokasi ${cmp.stok} pcs`
                : `Total semua lokasi setelah simpan ${cmp.stok} pcs, buku potongan ${cmp.seharusnya} pcs → ${cmp.selisih > 0 ? "lebih" : "kurang"} ${Math.abs(cmp.selisih)} (cek lokasi lain yang belum dihitung)`}
            </p>
          )}
          <div className="flex gap-2">
            {step === "isi" ? (
              <button
                onClick={() => setStep("periksa")}
                disabled={anyOver}
                className="flex-1 py-3 bg-aurum-accent text-aurum-on-accent text-sm tracking-[0.15em] uppercase font-semibold hover:bg-aurum-accent-hover disabled:opacity-40"
              >
                Periksa
              </button>
            ) : (
              <>
                <button
                  onClick={() => setStep("isi")}
                  disabled={saving}
                  className="px-4 py-3 border-2 border-aurum-border text-sm uppercase tracking-[0.1em] text-aurum-text"
                >
                  Kembali
                </button>
                <button
                  onClick={() => submit(false)}
                  disabled={saving}
                  className="flex-1 py-3 bg-aurum-accent text-aurum-on-accent text-sm tracking-[0.1em] uppercase font-semibold hover:bg-aurum-accent-hover disabled:opacity-40"
                >
                  {saving ? "Menyimpan…" : "Simpan"}
                </button>
                {hasNext && (
                  <button
                    onClick={() => submit(true)}
                    disabled={saving}
                    className="flex-1 py-3 border-2 border-aurum-accent text-aurum-accent text-sm tracking-[0.1em] uppercase font-semibold disabled:opacity-40"
                  >
                    Simpan & berikutnya
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
