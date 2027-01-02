import { ChoiceChips, NumberStepper } from "@deera/shared/components/aurum";
import {
  type FinishingStock,
  rowKey,
  type ShortReason,
  type StockChoice,
  type StockPlan,
} from "../finishingStock";
import { rowLabel } from "./gudangText";

interface ShortPickerProps {
  kode: string;
  stock: FinishingStock;
  plan: StockPlan;
  choice: StockChoice;
  onChange: (next: StockChoice) => void;
}

/** Fewer finished than cut: rejected, unless the rest still has to be finished, and in which color. */
export default function ShortPicker({ kode, stock, plan, choice, onChange }: ShortPickerProps) {
  const cut = stock.rows.filter((r) => r.cut > 0);
  const waits = plan.status === "later";

  function setReason(reason: ShortReason) {
    if (reason !== choice.reason) onChange({ ...choice, reason, short: {}, basis: null });
  }

  return (
    <div className="space-y-3">
      <ChoiceChips
        label={`Kurang ${plan.missing} pcs dari produksi`}
        options={[
          { value: "reject", label: `${plan.missing} pcs reject` },
          { value: "later", label: "Sisanya belum selesai" },
        ]}
        value={[choice.reason]}
        onToggle={setReason}
      />
      {waits ? (
        <p className="font-body text-sm font-semibold text-aurum-text-muted">
          Stoknya tidak diubah dulu. Dicocokkan lagi kalau finishing-nya sudah lengkap.
        </p>
      ) : (
        <div>
          <p
            role="status"
            className={`font-body text-sm font-bold ${plan.unpicked === 0 ? "text-aurum-text-muted" : "text-aurum-warning"}`}
          >
            {choice.reason === "reject" ? "Warna yang reject" : "Warna yang belum selesai"}
            {plan.unpicked > 0 && `: pilih ${plan.unpicked} pcs lagi`}
            {plan.unpicked < 0 && `: kelebihan ${-plan.unpicked} pcs`}
          </p>
          {choice.reason === "later" && plan.status === "pick" && (
            <p className="font-body text-sm font-semibold text-aurum-text-muted">
              Kalau dibiarkan, kode ini belum ikut disimpan.
            </p>
          )}
          <ul className="divide-y divide-aurum-border">
            {cut.map((r) => {
              const key = rowKey(r);
              return (
                <li key={key} className="flex items-center justify-between gap-3 py-1.5">
                  <span className="min-w-0 font-body text-sm font-bold text-aurum-text break-words">
                    {rowLabel(r, cut)}
                    <span className="block font-semibold text-aurum-text-muted">dari {r.cut}</span>
                  </span>
                  <NumberStepper
                    label={`${kode} ${rowLabel(r, cut)}`}
                    value={choice.short[key] ?? null}
                    max={r.cut}
                    onChange={(n) =>
                      onChange({ ...choice, short: { ...choice.short, [key]: n ?? 0 } })
                    }
                  />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
