import {
  Button,
  ChoiceChips,
  choiceChipClass,
  fieldInputClass,
  NumberField,
} from "@deera/shared/components/aurum";
import { type BahanStat, fmtRp } from "../utils";
import { cardCls, Field, mutedCls } from "./fields";

export type KalkulatorJenis = "motif" | "polos";

export interface KalkulatorRow {
  id: number;
  jenis: KalkulatorJenis;
  cari: boolean;
  pakai: string | null;
  harga: string | null;
}

export default function KalkulatorBahanRow({
  row,
  stat,
  canRemove,
  onChange,
  onJenis,
  onRemove,
}: {
  row: KalkulatorRow;
  stat: BahanStat | null | undefined;
  canRemove: boolean;
  onChange: (patch: Partial<KalkulatorRow>) => void;
  onJenis: (jenis: KalkulatorJenis) => void;
  onRemove: () => void;
}) {
  const pakai = row.pakai ?? (stat ? String(stat.avg) : "");
  const harga = row.harga ?? (stat?.avgHarga ? String(stat.avgHarga) : "");

  return (
    <section
      aria-label={`Bahan ${row.jenis}`}
      className={cardCls}
      data-testid="kalkulator-bahan-row"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ChoiceChips<KalkulatorJenis>
          label="Jenis bahan"
          hideLabel
          options={[
            { value: "motif", label: "Motif" },
            { value: "polos", label: "Polos" },
          ]}
          value={[row.jenis]}
          onToggle={onJenis}
        />
        {canRemove && (
          <Button variant="ghost" size="sm" aria-label="Hapus bahan" onClick={onRemove}>
            Hapus
          </Button>
        )}
      </div>
      <button
        type="button"
        aria-pressed={row.cari}
        onClick={() => onChange({ cari: !row.cari })}
        className={choiceChipClass(row.cari)}
      >
        Cari harga maksimal
      </button>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Pemakaian (yard)">
          {(id) => (
            <NumberField
              id={id}
              kind="decimal"
              min={0}
              value={pakai}
              onChange={(v) => onChange({ pakai: v })}
              className={fieldInputClass}
            />
          )}
        </Field>
        {row.cari ? (
          <p className={`self-end pb-3 ${mutedCls}`}>Harganya dicari</p>
        ) : (
          <Field label="Harga per yard">
            {(id) => (
              <NumberField
                id={id}
                kind="money"
                min={0}
                value={harga}
                onChange={(v) => onChange({ harga: v })}
                className={fieldInputClass}
              />
            )}
          </Field>
        )}
      </div>
      <p className={mutedCls}>
        {stat
          ? `Rata-rata ${stat.n} bahan ${row.jenis}: ${stat.avg} yard${stat.avgHarga ? `, ${fmtRp(stat.avgHarga)} per yard` : ""}. Paling sedikit ${stat.min}, paling banyak ${stat.max}.`
          : `Belum ada data ${row.jenis} di HPP, isi sendiri.`}
      </p>
    </section>
  );
}
