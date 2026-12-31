import { useState } from "react";
import Columns, { type Column } from "../../../../shared/components/charts/Columns";
import { changeText } from "../../../../shared/components/charts/format";
import PressDetail from "../../../../shared/components/charts/PressDetail";
import { bucketName, isUnfinished, type Range, WORD } from "../../periods";
import { isRightAfter } from "../../trendRows";
import { fmtNumber } from "../../utils";

export interface CountPoint {
  periode: string;
  value: number;
}

/** One count per day, week, month or year, such as pieces or customers. */
export default function CountChart({
  points,
  granularity,
  range,
  label,
  name,
  unit,
  height = 130,
  estimate,
}: {
  points: CountPoint[];
  granularity: string;
  range: Range;
  label: string;
  /** What is counted: "Laku" */
  name: string;
  /** "pcs" */
  unit: string;
  height?: number;
  estimate?: Column | null;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const rows = points.map(
    (p): Column => ({
      key: p.periode,
      ...bucketName(p.periode, granularity),
      title: `${bucketName(p.periode, granularity).title}, ${fmtNumber(p.value)} ${unit}`,
      total: p.value,
      text: fmtNumber(p.value),
      isOpen: isUnfinished(p.periode, granularity, range),
    }),
  );
  const all = estimate ? [...rows, estimate] : rows;
  const keys = points.map((p) => p.periode);
  const index = selected === null ? -1 : keys.indexOf(selected);
  const point = points[index];
  const before = points[index - 1];
  const word = WORD[granularity] ?? "hari";
  const change =
    point &&
    before &&
    granularity !== "day" &&
    !rows[index]?.isOpen &&
    !rows[index - 1]?.isOpen &&
    isRightAfter(before.periode, point.periode, granularity)
      ? changeText(point.value, before.value)
      : null;

  return (
    <>
      <Columns
        rows={all}
        label={label}
        height={height}
        selected={point ? point.periode : null}
        onSelect={(key) => setSelected(key === estimate?.key ? null : key)}
      />
      {point && (
        <PressDetail
          keys={keys}
          selected={point.periode}
          onSelect={setSelected}
          hint=""
          title={bucketName(point.periode, granularity).title}
          change={change && `${change} dari ${word} sebelumnya`}
          facts={[{ label: name, value: `${fmtNumber(point.value)} ${unit}` }]}
          note={rows[index]?.isOpen ? `Belum satu ${word} penuh.` : undefined}
        />
      )}
    </>
  );
}
