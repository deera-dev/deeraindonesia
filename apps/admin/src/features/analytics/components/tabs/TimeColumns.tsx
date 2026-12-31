import { useState } from "react";
import Columns from "../../../../shared/components/charts/Columns";
import { inUnit, money, moneyUnit } from "../../../../shared/components/charts/format";
import { Legend } from "../../../../shared/components/charts/Legend";
import PressDetail from "../../../../shared/components/charts/PressDetail";
import { fmtNumber, fmtRp } from "../../utils";

const num = (v: unknown) => Number(v) || 0;
const hour = (h: number) => `${String(h).padStart(2, "0")}.00`;

/** When goods sell: per day of the week, or per hour of the day. */
export default function TimeColumns({
  kind,
  rows,
}: {
  kind: "weekday" | "hour";
  rows: Array<Record<string, unknown>>;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  if (rows.length === 0) {
    return <p className="text-sm text-aurum-text-muted text-center py-5">Belum ada data.</p>;
  }

  const isWeekday = kind === "weekday";
  const unit = moneyUnit(rows.map((r) => num(r.revenue)));
  const named = rows.map((r) => {
    const name = isWeekday ? String(r.label ?? "") : hour(num(r.hour));
    return { ...r, key: name, name, tick: isWeekday ? name.slice(0, 3) : name.slice(0, 2) };
  }) as (Record<string, unknown> & { key: string; name: string; tick: string })[];
  const current = named.find((r) => r.key === selected);
  const profit = num(current?.profit);

  return (
    <div className="rounded-[22px] bg-aurum-surface p-4 font-body text-aurum-text">
      <Columns
        rows={named.map((r) => ({
          key: r.key,
          tick: r.tick,
          title: `${isWeekday ? r.name : `Jam ${r.name}`}, laku ${money(num(r.revenue))}`,
          total: num(r.revenue),
          part: num(r.profit),
          text: inUnit(num(r.revenue), unit),
        }))}
        label={isWeekday ? "Penjualan per hari" : "Penjualan per jam"}
        height={140}
        selected={current ? current.key : null}
        onSelect={setSelected}
      />
      <div className="mt-2">
        <Legend
          items={[
            ["strong", "Untung"],
            ["quiet", "Modal"],
          ]}
        />
        <p className="mt-1.5 text-sm font-semibold">Dalam {unit.name} rupiah.</p>
      </div>
      <PressDetail
        keys={named.map((r) => r.key)}
        selected={current ? current.key : null}
        onSelect={setSelected}
        hint="Pencet batangnya buat lihat rincian"
        title={current && (isWeekday ? current.name : `Jam ${current.name}`)}
        facts={
          current && [
            { label: "Laku", value: fmtRp(num(current.revenue)) },
            { label: profit < 0 ? "Rugi" : "Untung", value: fmtRp(Math.abs(profit)) },
            { label: "Jumlah", value: `${fmtNumber(num(current.qty))} pcs` },
            { label: "Transaksi", value: fmtNumber(num(current.transaksi)) },
          ]
        }
      />
    </div>
  );
}
