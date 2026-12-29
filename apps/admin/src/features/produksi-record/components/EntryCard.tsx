import {
  Button,
  ChoiceChips,
  fieldInputClass,
  fieldLabelClass,
} from "@deera/shared/components/aurum";
import type { BatchEntries, ProductKode } from "../hooks";
import { buildKode, cleanAngka, type DraftEntry, fmtRp } from "../utils";
import { cardCls, UpahField } from "./BatchFields";
import QtyGrid from "./QtyGrid";

function HppNote({ entry, total }: { entry: DraftEntry; total: number }) {
  const { template } = entry;
  if (entry.loadingTpl) return <p>Ngecek HPP...</p>;
  if (template === false) {
    return (
      <p className="text-aurum-warning">
        Belum ada HPP. Tetap bisa disimpan, tapi pemakaian bahannya belum kecatat di Stok Bahan.
      </p>
    );
  }
  if (!template) return null;
  const items = template.bahan_items ?? [];
  return (
    <>
      <p>HPP {fmtRp(template.total_hpp)} per baju</p>
      {total > 0 && items.length > 0 && (
        <p>
          Bahan kepakai{" "}
          {items
            .map(
              (b) =>
                `${b.nama_bahan} ${((Number(b.qty_per_baju) || 0) * total).toFixed(2)} ${b.satuan}`,
            )
            .join(", ")}
        </p>
      )}
      {items.some((b) => !(Number(b.qty_per_baju) > 0)) && (
        <p className="text-aurum-warning">
          Ada bahan yang pemakaiannya 0. Simpan ulang HPP-nya biar kecatat.
        </p>
      )}
    </>
  );
}

/** One code in the batch: number, sizes and the quantity grid. */
export default function EntryCard({
  entry,
  index,
  draft,
  products,
  ownWage,
  canRemove,
}: {
  entry: DraftEntry;
  index: number;
  draft: BatchEntries;
  products: ProductKode[];
  /** With several codes each one may pay a different wage. */
  ownWage: boolean;
  canRemove: boolean;
}) {
  const kode = buildKode(entry.kodeAngka, entry.kodeBahan);
  const isComplete = !!entry.kodeAngka && !!entry.kodeBahan;
  const name = isComplete ? kode : `Kode ${index + 1}`;
  const sizes = entry.variants.filter((v) => v.aktif).map((v) => v.size);
  const exists = products.some((p) => p.kode === kode);
  const total = draft.totalOf(entry);
  const update = (updates: Partial<DraftEntry>) => draft.update(entry._key, updates);

  return (
    <section aria-label={name} className={cardCls}>
      <div>
        <div className="flex items-start justify-between gap-2">
          <p className={fieldLabelClass}>Kode produk</p>
          {canRemove && (
            <Button
              variant="ghost"
              size="sm"
              className="-mt-2"
              aria-label={`Hapus ${name}`}
              onClick={() => draft.remove(entry._key)}
            >
              Hapus kode ini
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 font-body font-bold">
          <span>D</span>
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            value={entry.kodeAngka}
            aria-label={`Nomor kode ${index + 1}`}
            placeholder="118"
            onChange={(e) => update({ kodeAngka: cleanAngka(e.target.value), templateFetched: "" })}
            className={`${fieldInputClass} !w-24`}
          />
          <input
            value={draft.huruf}
            aria-label={`Huruf bahan ${index + 1}`}
            placeholder="RTW"
            onChange={(e) => draft.setHuruf(e.target.value)}
            className={`${fieldInputClass} !w-28`}
          />
        </div>
        <div className="mt-2 space-y-0.5 font-body text-sm font-semibold text-aurum-text-muted">
          {isComplete && (
            <p>
              {exists ? `${kode} udah ada, potongan ini masuk ke kode itu.` : `${kode} kode baru.`}
            </p>
          )}
          <HppNote entry={entry} total={total} />
        </div>
      </div>

      <ChoiceChips
        label="Ukuran"
        options={entry.variants.map((v) => ({ value: v.size, label: v.size }))}
        value={sizes}
        onToggle={(size) =>
          update({
            variants: entry.variants.map((v) => (v.size === size ? { ...v, aktif: !v.aktif } : v)),
          })
        }
      />

      <QtyGrid
        sizes={sizes}
        columns={draft.warna.columns}
        qty={entry.qtyMap}
        total={total}
        label={index > 0 || ownWage ? name : ""}
        onChange={(qtyMap) => update({ qtyMap })}
      />

      {ownWage && (
        <UpahField
          label={`Upah jahit ${name}`}
          value={entry.upahJahit}
          onChange={(v) => update({ upahJahit: v })}
        />
      )}
    </section>
  );
}
