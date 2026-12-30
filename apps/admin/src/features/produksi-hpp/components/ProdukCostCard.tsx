import {
  Button,
  Fold,
  fieldInputClass,
  NumberField,
  NumberStepper,
  PhotoThumb,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { entryTotal, type ProdukEntry, studioPerBaju } from "../formUtils";
import type { HppFormState } from "../hooks";
import { fmtRp } from "../utils";
import AksesorisFields from "./AksesorisFields";
import { cardCls, Field, MoneyChoice, MoneyLine, mutedCls } from "./fields";

const UPAH = [
  { value: 35000, label: "35rb" },
  { value: 45000, label: "45rb" },
];
const BORDIR = [
  { value: 0, label: "Nggak ada" },
  { value: 10000, label: "10rb" },
  { value: 15000, label: "15rb" },
];

/** Costs of one code: wage, embroidery, studio, buttons and extras. */
export default function ProdukCostCard({
  produk,
  form,
  canRemove,
}: {
  produk: ProdukEntry;
  form: HppFormState;
  canRemove: boolean;
}) {
  const isWide = useWideScreen(TABLE_WIDTH);
  const { kode } = produk;
  const set = (patch: Partial<ProdukEntry>) => form.patchProduk(kode, patch);
  const made = form.input.produksiTotalByKode[kode] ?? 0;
  const { total, breakdown } = entryTotal(produk, form.input);
  const kancing = form.config.kancing_satuan ?? 500;

  return (
    <section aria-label={kode} className={cardCls}>
      <div className="flex items-center gap-3">
        <PhotoThumb photo={form.products.find((p) => p.kode === kode)?.image} compact />
        <div className="flex-1 min-w-0 font-body">
          <h3 className="text-base font-extrabold tabular-nums">{kode}</h3>
          <p className={mutedCls}>{fmtRp(total)} per baju</p>
        </div>
        {canRemove && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Hapus ${kode}`}
            onClick={() => form.removeProduk(kode)}
          >
            Hapus
          </Button>
        )}
      </div>
      <MoneyChoice
        label="Upah jahit"
        value={produk.upah_jahit}
        presets={UPAH}
        onChange={(upah_jahit) => set({ upah_jahit })}
      />
      <MoneyChoice
        label="Bordir"
        value={produk.bordir}
        presets={BORDIR}
        onChange={(bordir) => set({ bordir })}
      />
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-body text-sm font-bold text-aurum-text-muted">Kancing</p>
          <p className={mutedCls}>
            {fmtRp(kancing)} per biji, jadi {fmtRp(produk.kancing_qty * kancing)}
          </p>
        </div>
        <NumberStepper
          label="Kancing"
          value={produk.kancing_qty}
          onChange={(n) => set({ kancing_qty: n ?? 0 })}
        />
      </div>
      <Field
        label="Biaya studio dibagi berapa baju"
        hint={
          <>
            {fmtRp(form.config.studio ?? 0)} dibagi, jadi {fmtRp(studioPerBaju(produk, form.input))}{" "}
            per baju.
            {produk.jumlah_baju_studio === "" &&
              made > 0 &&
              ` Otomatis dari yang dipotong, ${made} baju.`}
          </>
        }
      >
        {(id) => (
          <NumberField
            id={id}
            kind="integer"
            min={0}
            placeholder={made > 0 ? String(made) : "Kosong berarti nggak dihitung"}
            value={produk.jumlah_baju_studio}
            onChange={(jumlah_baju_studio) => set({ jumlah_baju_studio })}
            className={fieldInputClass}
          />
        )}
      </Field>
      <AksesorisFields
        items={produk.kancing_extra ?? []}
        onChange={(kancing_extra) => set({ kancing_extra })}
      />
      <Fold title="Rincian HPP" summary={fmtRp(total)} defaultOpen={isWide}>
        <div role="group" aria-label={`Rincian HPP ${kode}`} className="space-y-1.5">
          {form.bahanItems.map((b, i) => (
            <MoneyLine key={i} label={b.nama_bahan} value={fmtRp(b.subtotal)} />
          ))}
          {produk.extra_bahan.map((b, i) => (
            <MoneyLine
              key={`extra-${i}`}
              label={`${b.nama_bahan}, gelar tambahan`}
              value={fmtRp(b.subtotal)}
            />
          ))}
          {breakdown
            .filter((row) => row.val > 0)
            .map((row) => (
              <MoneyLine key={row.label} label={row.label} value={fmtRp(row.val)} />
            ))}
          <MoneyLine label="HPP per baju" value={fmtRp(total)} />
        </div>
      </Fold>
    </section>
  );
}
