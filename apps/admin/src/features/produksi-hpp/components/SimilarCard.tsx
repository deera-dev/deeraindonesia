import { ConfirmDialog, choiceChipClass } from "@deera/shared/components/aurum";
import { useState } from "react";
import { splitSpreads } from "../extraSpread";
import type { HppFormState } from "../hooks";
import type { HppTemplate } from "../schema";
import { fmtRp, hasHpp } from "../utils";
import { cardCls, headingCls, mutedCls } from "./fields";
import PickKodeModal from "./PickKodeModal";

const hasExtraSpread = (tpl: HppTemplate | undefined) =>
  splitSpreads(tpl?.bahan_items).extras.length > 0;

/** Copies a similar code into the form. Nothing is saved until Simpan. */
export default function SimilarCard({ form }: { form: HppFormState }) {
  const [isPicking, setIsPicking] = useState(false);
  const [pending, setPending] = useState<HppTemplate | null>(null);
  const kodes = form.produkList.map((p) => p.kode);
  const sources = form.templates.filter((t) => hasHpp(t) && !kodes.includes(t.kode_produk));
  if (sources.length === 0) return null;

  const pick = (tpl: HppTemplate) => (form.isTouched ? setPending(tpl) : form.copyFrom(tpl));
  const shown = form.similar.map((s) => s.tpl);
  const other = sources.find((t) => t.kode_produk === form.copiedFrom);
  const chips = other && !shown.includes(other) ? [...shown, other] : shown;

  return (
    <section aria-label="Samain" className={`${cardCls} 2xl:col-span-2`}>
      <h2 className={headingCls}>Samain dengan produk mirip</h2>
      <div className="flex flex-wrap gap-2 !mt-3">
        {chips.map((tpl) => {
          const on = tpl.kode_produk === form.copiedFrom;
          return (
            <button
              key={tpl.kode_produk}
              type="button"
              aria-pressed={on}
              onClick={() => pick(tpl)}
              className={choiceChipClass(on)}
            >
              {tpl.kode_produk}, {fmtRp(tpl.total_hpp)}
            </button>
          );
        })}
        <button type="button" onClick={() => setIsPicking(true)} className={choiceChipClass(false)}>
          Kode lain
        </button>
      </div>
      <p role="status" className={`!mt-3 ${mutedCls}`}>
        {form.copiedFrom
          ? `Disalin dari ${form.copiedFrom}. Belum kesimpan, cek dulu angkanya.${
              hasExtraSpread(other) ? " Gelar tambahannya nggak ikut disalin." : ""
            }`
          : "Bahan, pemakaian, sama ongkosnya disalin ke sini."}
      </p>
      {isPicking && (
        <PickKodeModal
          title="Samain dengan kode apa?"
          items={sources.map((t) => {
            const p = form.products.find((x) => x.kode === t.kode_produk);
            return {
              kode: t.kode_produk,
              photo: p?.image,
              bahan: p?.bahan,
              note: fmtRp(t.total_hpp),
            };
          })}
          onPick={(kode) => {
            setIsPicking(false);
            const tpl = sources.find((t) => t.kode_produk === kode);
            if (tpl) pick(tpl);
          }}
          onClose={() => setIsPicking(false)}
        />
      )}
      <ConfirmDialog
        open={pending !== null}
        title={`Samain dengan ${pending?.kode_produk ?? ""}?`}
        message="Angka yang udah diisi di sini keganti."
        confirmLabel="Samain"
        onConfirm={() => {
          if (pending) form.copyFrom(pending);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
