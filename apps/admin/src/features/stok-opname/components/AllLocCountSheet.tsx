import type { Product } from "@deera/shared/features/products/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useEffect, useRef, useState } from "react";
import type { ChangedMap, CheckStokSemuaResult, LocKey, OverItem, StokWarnaRow } from "../schema";
import type { FullStokRow } from "../utils";
import { blockingOver, buildAllLocChanged, changedToFullRows, LOCS, SIZE_ORDER } from "../utils";
import ProductPhotoBanner from "./ProductPhotoBanner";

const LOC_ABBR: Record<string, string> = {
  gudang: "GD",
  cideng: "CD",
  tegalgubug: "TG",
  ngorder: "NG",
};

export default function AllLocCountSheet({
  product,
  rows,
  onClose,
  onSubmit,
  onCheck,
}: {
  product: Pick<Product, "kode" | "nama" | "image">;
  rows: StokWarnaRow[];
  onClose: () => void;
  onSubmit: (payload: { changed: ChangedMap }) => Promise<void>;
  onCheck?: (rows: FullStokRow[]) => Promise<CheckStokSemuaResult | null | undefined>;
}) {
  useBackButtonClose(true, onClose);
  const [entries, setEntries] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [over, setOver] = useState<OverItem[]>([]);
  // `checkedKey` menandai perubahan terakhir yang sudah dapat hasil cek dari
  // server — selama belum sama dengan `key` saat ini, tombol Simpan ditahan
  // ("Memeriksa…") supaya peringatan "over" yang ditampilkan tidak basi dari
  // ketikan sebelumnya. Opname TIDAK PERNAH diblokir simpannya — produksi
  // adalah angka turunan, stok opname adalah kebenaran lapangan.
  const [checkedKey, setCheckedKey] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const sizes = [...new Set(rows.map((r) => r.size))].sort(
    (a, b) => (SIZE_ORDER[a] ?? 99) - (SIZE_ORDER[b] ?? 99),
  );
  const changed = buildAllLocChanged(entries, rows);
  const changedCount = Object.keys(changed).length;
  const delta = Object.entries(changed).reduce<Record<string, number>>((acc, [id, vals]) => {
    const row = rows.find((r) => String(r.id) === id);
    for (const [loc, n] of Object.entries(vals)) {
      acc[loc] = (acc[loc] ?? 0) + ((n ?? 0) - (row?.[loc as LocKey] ?? 0));
    }
    return acc;
  }, {});
  const key = JSON.stringify(changed);
  const blocked = blockingOver(over, changed, rows);
  const checkPending = changedCount > 0 && !!onCheck && checkedKey !== key;

  useEffect(() => {
    let cancelled = false;
    if (changedCount === 0 || !onCheck) {
      setOver([]);
      setCheckedKey(key);
      return undefined;
    }
    onCheck(changedToFullRows(changed, rows))
      .then((r) => {
        if (cancelled) return;
        setOver(r?.over ?? []);
        setCheckedKey(key);
      })
      .catch(() => {
        if (cancelled) return;
        setOver([]);
        setCheckedKey(key);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  async function save() {
    setSaving(true);
    try {
      await onSubmit({ changed });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-mono text-base font-bold text-aurum-text">{product.kode}</h2>
            <p className="text-xs text-aurum-text-muted truncate">
              {product.nama} · <b>Semua lokasi</b>
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="text-2xl px-2 text-aurum-text-muted flex-shrink-0"
          >
            ×
          </button>
        </div>
        <ProductPhotoBanner image={product.image} kode={product.kode} />

        <div ref={bodyRef} className="flex-1 overflow-y-auto divide-y divide-aurum-border">
          <p className="px-4 py-2 text-xs text-aurum-text-muted">
            Utk laporan jarak jauh (telepon/WA dari lokasi lain) — bukan hitung fisik langsung 3
            lokasi sekaligus. Isi angka baru di lokasi yang berubah. Kolom kosong = tidak diubah.
          </p>
          {sizes.map((size) => (
            <section key={size} className="px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-aurum-text mb-2">
                {size}
              </p>
              <div className="grid grid-cols-[1fr_repeat(4,56px)] gap-1.5 items-center text-[10px] uppercase text-aurum-text-muted mb-1">
                <span />
                {LOCS.map((l) => (
                  <span key={l.key} className="text-center">
                    {LOC_ABBR[l.key] ?? l.label}
                  </span>
                ))}
              </div>
              {rows
                .filter((r) => r.size === size)
                .map((r) => (
                  <div
                    key={r.id}
                    className="grid grid-cols-[1fr_repeat(4,56px)] gap-1.5 items-center py-1"
                  >
                    <span className="text-sm text-aurum-text truncate">
                      {r.warna === "_" ? "Belum dibagi warna" : r.warna}
                    </span>
                    {LOCS.map((l) => (
                      <input
                        key={l.key}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        aria-label={`${r.warna}, ${size}, ${l.label}`}
                        placeholder={String(r[l.key as LocKey] ?? 0)}
                        value={entries[`${r.id}:${l.key}`] ?? ""}
                        onChange={(e) =>
                          setEntries((p) => ({ ...p, [`${r.id}:${l.key}`]: e.target.value }))
                        }
                        className="w-full text-center bg-aurum-bg border border-aurum-border py-1.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent placeholder:text-aurum-text-muted/70"
                      />
                    ))}
                  </div>
                ))}
            </section>
          ))}
          {sizes.length === 0 && (
            <p className="px-4 py-6 text-sm text-aurum-text-muted/70 italic">
              Belum ada data stok untuk produk ini.
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 space-y-2">
          {changedCount > 0 && (
            <p className="text-sm text-aurum-text text-center" data-testid="all-summary">
              {LOCS.map(
                (l) => `${l.label} ${(delta[l.key] ?? 0) > 0 ? "+" : ""}${delta[l.key] ?? 0}`,
              ).join(" · ")}
            </p>
          )}
          {over.length > 0 && (
            <div
              data-testid="all-over"
              className="text-xs px-2 py-1.5 border border-aurum-danger/40 bg-aurum-danger/10 text-aurum-danger"
            >
              {over.map((o) => (
                <p key={o.size}>
                  {o.size}: stok jadi {o.total_after} + terjual {o.sold} melebihi produksi{" "}
                  {o.produced} (lebih {o.excess}).
                </p>
              ))}
            </div>
          )}
          {blocked.length > 0 && (
            <p className="text-xs text-aurum-danger" data-testid="all-blocked">
              Perhatian: stok + terjual melebihi produksi tercatat — tetap bisa disimpan, cek data
              produksi/buku potongan.
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              disabled={saving}
              className="px-4 py-3 border-2 border-aurum-border text-sm uppercase tracking-[0.1em] text-aurum-text"
            >
              Batal
            </button>
            <button
              onClick={save}
              disabled={saving || changedCount === 0 || checkPending}
              className="flex-1 py-3 bg-aurum-accent text-aurum-on-accent text-sm tracking-[0.1em] uppercase font-semibold hover:bg-aurum-accent-hover disabled:opacity-40"
            >
              {saving ? "Menyimpan…" : checkPending ? "Memeriksa…" : "Simpan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
