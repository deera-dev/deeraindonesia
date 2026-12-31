import type { ReactNode } from "react";
import { useState } from "react";
import Columns, { type Column } from "../../../../shared/components/charts/Columns";
import { changeText, inUnit, money, moneyUnit } from "../../../../shared/components/charts/format";
import { Legend, type SwatchColor } from "../../../../shared/components/charts/Legend";
import PressDetail, { type DetailFact } from "../../../../shared/components/charts/PressDetail";
import { bucketName, bucketRange, isUnfinished, type Range, WORD } from "../../periods";
import { type FilledBucket, isRightAfter } from "../../trendRows";
import { fmtNumber, fmtRp } from "../../utils";

export interface Estimate {
  value: number;
  /** "72–79", what stands above the bar. */
  text: string;
  tick: string;
  under?: string;
  title: string;
  facts: DetailFact[];
  note: ReactNode;
}

const ESTIMATE = "estimate";

/** Sales per day, week, month or year with the profit inside, and the numbers behind a press. */
export default function BucketChart({
  buckets,
  granularity,
  range,
  piecesWithoutCost,
  label,
  look = "tile",
  height,
  estimate,
}: {
  buckets: FilledBucket[];
  granularity: string;
  range: Range;
  piecesWithoutCost: (range: Range) => number;
  label: string;
  look?: "tile" | "card";
  height?: number;
  estimate?: Estimate | null;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const unit = moneyUnit([...buckets.map((b) => b.revenue), estimate?.value ?? 0]);
  const word = WORD[granularity] ?? "hari";

  const rows = buckets.map((b): Column => {
    const { tick, under, title } = bucketName(b.periode, granularity);
    const isKnown = piecesWithoutCost(bucketRange(b.periode, granularity)) < Math.max(1, b.qty);
    return {
      key: b.periode,
      tick,
      under,
      title: `${title}, laku ${money(b.revenue)}`,
      total: b.revenue,
      part: isKnown ? b.profit : undefined,
      text: inUnit(b.revenue, unit),
      isOpen: isUnfinished(b.periode, granularity, range),
    };
  });
  if (estimate) {
    rows.push({
      key: ESTIMATE,
      tick: estimate.tick,
      under: estimate.under,
      title: `${estimate.title}, kira-kira ${estimate.text}`,
      total: estimate.value,
      text: estimate.text,
      isOpen: true,
    });
  }

  const keys = rows.map((r) => r.key);
  const current = selected !== null && keys.includes(selected) ? selected : null;
  const index = buckets.findIndex((b) => b.periode === current);
  const bucket = buckets[index];
  const row = rows[index];

  const detail = () => {
    if (current === ESTIMATE && estimate)
      return { title: estimate.title, facts: estimate.facts, note: estimate.note };
    if (!bucket || !row) return {};
    const days = bucketRange(bucket.periode, granularity);
    const unknown = piecesWithoutCost(days);
    const before = buckets[index - 1];
    const canCompare =
      granularity !== "day" &&
      !row.isOpen &&
      before !== undefined &&
      !rows[index - 1]?.isOpen &&
      isRightAfter(before.periode, bucket.periode, granularity);
    const change = canCompare ? changeText(bucket.revenue, before.revenue) : null;
    return {
      title: bucketName(bucket.periode, granularity).title,
      change: change && `${change} dari ${word} sebelumnya`,
      facts: [
        { label: "Laku", value: fmtRp(bucket.revenue) },
        {
          label: bucket.profit < 0 ? "Rugi" : "Untung",
          value: row.part === undefined ? "Belum ketahuan" : fmtRp(Math.abs(bucket.profit)),
        },
        { label: "Jumlah", value: `${fmtNumber(bucket.qty)} pcs` },
        ...(bucket.customer === undefined
          ? []
          : [{ label: "Pelanggan", value: fmtNumber(bucket.customer) }]),
      ],
      note: [
        row.isOpen && `Belum satu ${word} penuh.`,
        unknown > 0 && `${fmtNumber(unknown)} pcs belum ada HPP-nya, jadi untungnya belum pas.`,
      ]
        .filter(Boolean)
        .join(" "),
    };
  };

  const onTile = look === "tile";
  const whole = onTile ? "whole" : "quiet";
  const legend: [SwatchColor, string][] = rows.some((r) => r.part !== undefined)
    ? [
        [onTile ? "profit" : "strong", "Untung"],
        [whole, "Modal"],
      ]
    : [[onTile ? "whole" : "strong", "Laku"]];
  if (rows.some((r) => (r.part ?? 0) < 0)) legend.push(["loss", "Rugi"]);
  if (rows.some((r) => r.isOpen))
    legend.push([onTile ? "open" : "openCard", estimate ? "Perkiraan" : `Belum penuh`]);

  return (
    <>
      <Columns
        rows={rows}
        label={label}
        height={height}
        onTile={onTile}
        selected={current}
        onSelect={setSelected}
      />
      <div className="mt-2">
        <Legend items={legend} />
        {unit.name && (
          <p className="mt-1.5 text-sm font-semibold">Angka di grafik dalam {unit.name} rupiah.</p>
        )}
      </div>
      <PressDetail
        keys={keys}
        selected={current}
        onSelect={setSelected}
        hint="Pencet batangnya buat lihat rincian"
        look={look}
        {...detail()}
      />
    </>
  );
}
