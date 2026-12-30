import {
  Button,
  ChoiceChips,
  choiceChipClass,
  fieldInputClass,
  fieldLabelClass,
  NumberField,
} from "@deera/shared/components/aurum";
import { type BahanActions, type BahanDraft, subtotalOf, sumWarnaQty } from "../formUtils";
import type { BahanOption } from "../schema";
import { calcQtyPerBaju, fmt4, fmtRp, satuanUkurOptions } from "../utils";
import { cardCls, Field, headingCls, MoneyLine, mutedCls } from "./fields";

const MAX_PRICES = 4;

/** Other prices this fabric was bought at, each as a chip. */
function PriceChips({
  bahan,
  options,
  actions,
}: {
  bahan: BahanDraft;
  options: BahanOption[];
  actions: BahanActions;
}) {
  const same = options.filter(
    (o) =>
      o.nama_bahan === bahan.nama_bahan &&
      (o.kode_bahan ?? "") === (bahan.kode_bahan ?? "") &&
      o.satuan === bahan.satuan &&
      Number(o.harga_satuan) > 0,
  );
  const prices = [...new Map(same.map((o) => [Number(o.harga_satuan), o])).values()];
  if (prices.length === 0 || (prices.length === 1 && !bahan.priceFrom)) return null;
  return (
    <div role="group" aria-label={`Harga ${bahan.nama_bahan} yang pernah dibeli`}>
      <p className={mutedCls}>Pernah dibeli di harga:</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {prices.slice(0, MAX_PRICES).map((o) => {
          const on = !bahan.priceFrom && Number(bahan.harga_satuan) === Number(o.harga_satuan);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() =>
                actions.patch({
                  harga_satuan: o.harga_satuan,
                  bahan_id: o.id,
                  bahan_type: o._type,
                })
              }
              className={choiceChipClass(on)}
            >
              {fmtRp(o.harga_satuan)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Usage({ bahan, actions }: { bahan: BahanDraft; actions: BahanActions }) {
  const unit = bahan.satuan_ukur || bahan.satuan;
  const rows = bahan.warna_qtys ?? [];
  if (bahan.jenis !== "motif") {
    return (
      <Field label={`Total pemakaian (${unit})`}>
        {(id) => (
          <NumberField
            id={id}
            kind="decimal"
            min={0}
            placeholder="0"
            value={bahan.qty_dipakai}
            onChange={(qty_dipakai) => actions.patch({ qty_dipakai })}
            className={fieldInputClass}
          />
        )}
      </Field>
    );
  }
  if (rows.length === 0) {
    return (
      <p className="font-body text-sm font-semibold text-aurum-warning">
        Produknya belum punya warna. Tambah warnanya dulu di halaman Produk.
      </p>
    );
  }
  return (
    <div role="group" aria-label="Pemakaian per warna" className="xl:col-span-2">
      <p className={fieldLabelClass}>Pemakaian per warna ({unit})</p>
      <div className="space-y-2 xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-x-6 xl:gap-y-2">
        {rows.map((w, i) => (
          <label key={`${w.warna}-${i}`} className="flex items-center gap-3">
            <span className="flex-1 min-w-0 font-body text-base font-bold break-words">
              {w.warna || `Warna ${i + 1}`}
            </span>
            <span className="w-32 shrink-0">
              <NumberField
                kind="decimal"
                min={0}
                placeholder="0"
                value={w.qty}
                onChange={(v) => actions.setWarnaQty(i, v)}
                className={fieldInputClass}
              />
            </span>
          </label>
        ))}
      </div>
      <p className={`mt-2 ${mutedCls}`}>
        Total {fmt4(sumWarnaQty(rows))} {unit} dari {rows.length} warna
      </p>
    </div>
  );
}

/** One fabric: price, how much was used, and what that costs per piece. */
export default function BahanCostCard({
  bahan,
  options,
  actions,
  extraFor,
}: {
  bahan: BahanDraft;
  options: BahanOption[];
  actions: BahanActions;
  /** The one code this spread is cut for, and how many of it were cut so far. */
  extraFor?: { kode: string; made: number };
}) {
  const perBaju = calcQtyPerBaju(bahan);
  const units = satuanUkurOptions(bahan.satuan);
  const name = extraFor ? `Gelar tambahan ${extraFor.kode}, ${bahan.nama_bahan}` : bahan.nama_bahan;

  return (
    <section
      aria-label={name}
      className={`${cardCls} xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-4 xl:items-start xl:[&>*:last-child]:col-span-2`}
    >
      <div className="flex items-start justify-between gap-2 xl:col-span-2">
        <div className="min-w-0">
          <h3 className={headingCls}>{bahan.nama_bahan}</h3>
          <p className={mutedCls}>
            {[bahan.bahan_type === "pinjam" ? "Pinjam" : "Beli", bahan.kode_bahan]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Hapus ${name}`}
          onClick={() => actions.remove()}
        >
          Hapus
        </Button>
      </div>
      <Field
        label={`Harga per ${bahan.satuan}`}
        hint={
          bahan.priceFrom && (
            <span className="text-aurum-warning">Harga dari {bahan.priceFrom}, cek dulu.</span>
          )
        }
      >
        {(id) => (
          <NumberField
            id={id}
            kind="money"
            min={0}
            value={bahan.harga_satuan}
            onChange={(harga_satuan) => actions.patch({ harga_satuan })}
            className={fieldInputClass}
          />
        )}
      </Field>
      <PriceChips bahan={bahan} options={options} actions={actions} />
      <ChoiceChips<"motif" | "tambahan">
        label="Dihitung"
        options={[
          { value: "motif", label: "Per warna" },
          { value: "tambahan", label: "Total aja" },
        ]}
        value={[bahan.jenis === "motif" ? "motif" : "tambahan"]}
        onToggle={(jenis) => actions.setJenis(jenis)}
      />
      {units.length > 1 && (
        <ChoiceChips
          label="Ukurannya"
          options={units.map((u) => ({ value: u, label: u }))}
          value={[bahan.satuan_ukur || bahan.satuan]}
          onToggle={(satuan_ukur) => actions.patch({ satuan_ukur })}
        />
      )}
      <Usage bahan={bahan} actions={actions} />
      <Field
        label={extraFor ? `Buat berapa baju ${extraFor.kode}` : "Buat berapa baju"}
        hint={
          extraFor && extraFor.made > 0 && `${extraFor.kode} udah dipotong ${extraFor.made} baju.`
        }
      >
        {(id) => (
          <NumberField
            id={id}
            kind="integer"
            min={1}
            placeholder="1"
            value={bahan.untuk_n_baju}
            onChange={(untuk_n_baju) => actions.patch({ untuk_n_baju })}
            className={fieldInputClass}
          />
        )}
      </Field>
      <MoneyLine
        label={`${extraFor ? "Tambahan per baju" : "Per baju"} ${perBaju > 0 ? `${fmt4(perBaju)} ${bahan.satuan}` : "belum diisi"}`}
        value={fmtRp(subtotalOf(bahan))}
      />
    </section>
  );
}
