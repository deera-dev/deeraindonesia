import { Button, ChoiceChips, fieldInputClass, NumberField } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { BahanDraft, DraftRow } from "../hooks";
import { fmtRp, type KnownBahan } from "../utils";
import FotoUpload from "./FotoUpload";
import { cardCls, Field, KnownBahanChips, SATUAN } from "./fields";

const keyOf = (r: DraftRow) => `${r.nama_bahan.trim()}|${r.kode_bahan.trim()}`.toLowerCase();

/** One fabric in a purchase or a loan. */
export default function DraftRowCard({
  row,
  index,
  draft,
  known,
  withUnit,
}: {
  row: DraftRow;
  index: number;
  draft: BahanDraft;
  known: KnownBahan[];
  /** Purchases are always counted in yards. */
  withUnit?: boolean;
}) {
  const isKnown = known.some((b) => b.key === keyOf(row));
  const [isNew, setIsNew] = useState(known.length === 0);
  const price = draft.priceOf(row);
  const units = [...new Set([...SATUAN, row.satuan])];

  return (
    <section aria-label={`Bahan ${index + 1}`} className={cardCls}>
      {draft.rows.length > 1 && (
        <div className="flex items-center justify-between">
          <h2 className="font-body text-base font-extrabold">Bahan {index + 1}</h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Hapus bahan ${index + 1}`}
            onClick={() => draft.removeRow(row.id)}
          >
            Hapus
          </Button>
        </div>
      )}
      <KnownBahanChips
        known={known}
        value={keyOf(row)}
        onPick={(b) => {
          setIsNew(false);
          draft.pick(row.id, b, !withUnit);
        }}
        onOther={() => {
          setIsNew(true);
          if (isKnown) draft.patch(row.id, { nama_bahan: "", kode_bahan: "", harga_satuan: "" });
        }}
      />
      {(isNew || (row.nama_bahan !== "" && !isKnown)) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-2">
          <Field label="Nama bahan">
            {(id) => (
              <input
                id={id}
                value={row.nama_bahan}
                placeholder="Wolfis"
                onChange={(e) => draft.patch(row.id, { nama_bahan: e.target.value })}
                className={fieldInputClass}
              />
            )}
          </Field>
          <Field label="Kode, kalau ada">
            {(id) => (
              <input
                id={id}
                value={row.kode_bahan}
                placeholder="WLF-01"
                onChange={(e) => draft.patch(row.id, { kode_bahan: e.target.value })}
                className={fieldInputClass}
              />
            )}
          </Field>
        </div>
      )}
      {withUnit && (
        <ChoiceChips
          label="Satuan"
          options={units.map((s) => ({ value: s, label: s }))}
          value={[row.satuan]}
          onToggle={(satuan) => draft.patch(row.id, { satuan })}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <Field label={`Jumlah (${row.satuan})`}>
          {(id) => (
            <NumberField
              id={id}
              kind="decimal"
              min={0}
              placeholder="0"
              value={row.jumlah}
              onChange={(v) => draft.patch(row.id, { jumlah: v })}
              className={fieldInputClass}
            />
          )}
        </Field>
        <Field label={`Harga per ${row.satuan}`}>
          {(id) => (
            <NumberField
              id={id}
              kind="money"
              min={0}
              placeholder="0"
              value={row.harga_satuan}
              onChange={(v) => draft.patch(row.id, { harga_satuan: v })}
              className={fieldInputClass}
            />
          )}
        </Field>
      </div>
      <p className="font-body text-sm font-semibold text-aurum-text-muted">
        {isKnown && row.harga_satuan ? "Harga terakhir, bisa diubah. " : ""}
        {price > 0 && <span className="text-aurum-text">Total {fmtRp(price)}</span>}
      </p>
      <FotoUpload value={row.foto_url} onChange={(foto_url) => draft.patch(row.id, { foto_url })} />
    </section>
  );
}
