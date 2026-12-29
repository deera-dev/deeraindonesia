import { Button, ChoiceChips, fieldInputClass, NumberField } from "@deera/shared/components/aurum";
import type { KancingExtraDraft } from "../formUtils";
import { AKSESORIS_SATUAN, fmtRp } from "../utils";
import { Field, MoneyLine, mutedCls } from "./fields";

/** Lace, extra buttons and so on, only for this code. */
export default function AksesorisFields({
  items,
  onChange,
}: {
  items: KancingExtraDraft[];
  onChange: (items: KancingExtraDraft[]) => void;
}) {
  const patch = (idx: number, change: Partial<KancingExtraDraft>) =>
    onChange(items.map((k, i) => (i === idx ? { ...k, ...change } : k)));

  return (
    <div role="group" aria-label="Aksesoris lain" className="space-y-3">
      {items.map((k, i) => {
        const unit = k.satuan || "biji";
        const total = Number(k.qty) * Number(k.harga_per);
        return (
          <div key={i} className="p-3 rounded-2xl border border-aurum-border space-y-3">
            <Field label="Nama aksesoris">
              {(id) => (
                <input
                  id={id}
                  value={k.label ?? ""}
                  placeholder="Renda"
                  onChange={(e) => patch(i, { label: e.target.value })}
                  className={fieldInputClass}
                />
              )}
            </Field>
            <ChoiceChips
              label="Satuan"
              options={AKSESORIS_SATUAN.map((s) => ({ value: s, label: s }))}
              value={[unit]}
              onToggle={(satuan) => patch(i, { satuan })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Field label={`Pemakaian (${unit})`}>
                {(id) => (
                  <NumberField
                    id={id}
                    kind="decimal"
                    min={0}
                    placeholder="0"
                    value={k.qty}
                    onChange={(qty) => patch(i, { qty })}
                    className={fieldInputClass}
                  />
                )}
              </Field>
              <Field label={`Harga per ${unit}`}>
                {(id) => (
                  <NumberField
                    id={id}
                    kind="money"
                    min={0}
                    placeholder="0"
                    value={k.harga_per}
                    onChange={(harga_per) => patch(i, { harga_per })}
                    className={fieldInputClass}
                  />
                )}
              </Field>
            </div>
            {total > 0 && (
              <MoneyLine
                label={`${Number(k.qty)} ${unit} × ${fmtRp(Number(k.harga_per))}`}
                value={fmtRp(total)}
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Hapus ${k.label || "aksesoris"}`}
              onClick={() => onChange(items.filter((_, x) => x !== i))}
            >
              Hapus
            </Button>
          </div>
        );
      })}
      {items.length === 0 && <p className={mutedCls}>Misalnya renda 30 cm atau kancing hias.</p>}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onChange([...items, { label: "", qty: "", satuan: "cm", harga_per: "" }])}
      >
        + Aksesoris lain
      </Button>
    </div>
  );
}
