import { ChoiceChips } from "@deera/shared/components/aurum";
import { Check, TriangleAlert } from "lucide-react";
import type { FinishingStock, StockChoice, StockPlan } from "../finishingStock";
import { rowLabel } from "./gudangText";
import ShortPicker from "./ShortPicker";

interface StockCodeProps {
  kode: string;
  stock: FinishingStock;
  plan: StockPlan;
  choice: StockChoice;
  onChange: (next: StockChoice) => void;
}

const OPEN = ["pick", "counted", "blocked"];

/** One code: what was made, what is left, and what changes in Gudang before it is saved. */
export default function StockCode({ kode, stock, plan, choice, onChange }: StockCodeProps) {
  const open = OPEN.includes(plan.status);
  const waits = plan.status === "later";
  const note = "font-body text-sm font-semibold text-aurum-text-muted";
  return (
    <section
      aria-label={kode}
      className="rounded-[22px] bg-aurum-surface-raised px-4 py-3 space-y-3"
    >
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-body text-base font-extrabold text-aurum-text break-words">{kode}</h3>
          <span
            className={`shrink-0 font-body text-sm font-bold ${open ? "text-aurum-warning" : waits ? "text-aurum-text-muted" : "text-aurum-success"}`}
          >
            {open ? (
              <TriangleAlert className="inline w-4 h-4 mr-1 -mt-0.5" aria-hidden="true" />
            ) : waits ? null : (
              <Check className="inline w-4 h-4 mr-1 -mt-0.5" aria-hidden="true" />
            )}
            {plan.status === "blocked"
              ? "Belum bisa"
              : open
                ? "Pilih dulu"
                : waits
                  ? "Nanti"
                  : "Siap"}
          </span>
        </div>
        <p className={note}>
          Produksi {plan.cut}, finishing {plan.finished}, terjual atau dikirim {plan.out}
        </p>
      </div>

      {plan.status === "blocked" ? (
        <p role="alert" className="font-body text-sm font-bold text-aurum-danger">
          {plan.problem}
        </p>
      ) : (
        <>
          {plan.missing > 0 && (
            <ShortPicker
              kode={kode}
              stock={stock}
              plan={plan}
              choice={choice}
              onChange={onChange}
            />
          )}
          {!waits && plan.status !== "pick" && (
            <div className="space-y-1">
              <p className="font-body text-base font-bold text-aurum-text">
                Sisa {choice.basis === "count" ? plan.inStock : plan.left} pcs
                {plan.other > 0 && (
                  <span className="text-aurum-text-muted">, {plan.other} di luar Gudang</span>
                )}
              </p>
              {plan.changes.length === 0 ? (
                <p className={note}>
                  {choice.basis === "count"
                    ? "Stok tetap pakai hasil hitung."
                    : "Stoknya sudah sama, tidak ada yang berubah."}
                </p>
              ) : (
                <ul aria-label={`Perubahan Gudang ${kode}`} className={note}>
                  {plan.changes.map((c) => (
                    <li
                      key={`${c.size}__${c.warna}`}
                      className="flex justify-between gap-3 tabular-nums"
                    >
                      <span className="min-w-0 break-words">{rowLabel(c, stock.rows)}</span>
                      <span className="shrink-0">
                        Gudang {c.from} jadi <b className="text-aurum-text">{c.to}</b>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {plan.surplusElsewhere > 0 && (
                <p className="font-body text-sm font-bold text-aurum-warning">
                  Catatan di luar Gudang lebih {plan.surplusElsewhere} pcs. Hitung stok di sana.
                </p>
              )}
            </div>
          )}
          {stock.counted && (plan.status === "counted" || choice.basis) && (
            <ChoiceChips
              label="Hasil hitung stok beda dengan finishing. Pakai yang mana?"
              options={[
                { value: "finishing", label: `Finishing, sisa ${plan.left}` },
                { value: "count", label: `Hasil hitung, ${plan.inStock}` },
              ]}
              value={choice.basis ? [choice.basis] : []}
              onToggle={(basis) => onChange({ ...choice, basis })}
            />
          )}
        </>
      )}
    </section>
  );
}
