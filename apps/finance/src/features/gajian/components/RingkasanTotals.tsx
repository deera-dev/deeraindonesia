import type { ReactNode } from "react";
import { fmtRp } from "../../../shared/lib/format";
import { type RingkasanValues, useRingkasanValues } from "../hooks";
import type { GajianMinggu } from "../schema";

const TIM_LABELS = [
  ["potong", "Tim Potong"],
  ["jahit", "Tim Jahit"],
  ["finishing", "Tim Finishing"],
  ["qa", "Tim QC"],
  ["kreatif", "Tim Kreatif"],
  ["cmt", "CMT"],
] as const;

function Line({
  label,
  value,
  strong,
  minus,
}: {
  label: ReactNode;
  value: number | string | null | undefined;
  strong?: boolean;
  minus?: boolean;
}) {
  const tone = minus ? "text-aurum-danger" : strong ? "text-aurum-text" : "text-aurum-text-muted";
  return (
    <div
      className={`flex justify-between gap-3 py-0.5 font-body ${
        strong
          ? "mt-1 pt-2 border-t border-aurum-border text-base font-extrabold"
          : "text-sm font-semibold"
      }`}
    >
      <span className={tone}>{label}</span>
      <span className={`shrink-0 tabular-nums ${minus ? "text-aurum-danger" : "text-aurum-text"}`}>
        {minus && "−"}
        {fmtRp(value)}
      </span>
    </div>
  );
}

export default function RingkasanTotals({
  gajian,
  v,
}: {
  gajian: GajianMinggu;
  v: RingkasanValues;
}) {
  const { isFinal, totals, loadingTotals, totalGaji, fullTambahan, sKasbonDed, totalRequest } = v;
  const pettyNominal = isFinal ? (gajian.pettycash ?? 0) : Number(v.pettycash) || 0;
  const extras = (isFinal ? (gajian.tambahan ?? []) : fullTambahan).filter(
    (t) => Number(t.jumlah) > 0,
  );

  return (
    <div>
      {loadingTotals ? (
        <p className="py-2 font-body text-sm text-aurum-text-muted">Memuat...</p>
      ) : (
        <>
          {TIM_LABELS.map(([key, label]) => {
            const val = isFinal ? gajian[`total_${key}` as const] : totals?.[key];
            return val ? <Line key={key} label={label} value={val} /> : null;
          })}
          <Line strong label="Total Gaji" value={totalGaji} />
        </>
      )}
      {pettyNominal > 0 && <Line label="+ Kas yang terpakai" value={pettyNominal} />}
      {extras.map((t, i) => (
        <Line key={i} label={`+ ${t.label || "Tambahan"}`} value={t.jumlah} />
      ))}
      {!isFinal && sKasbonDed > 0 && <Line minus label="− Potongan Kasbon" value={sKasbonDed} />}
      {isFinal &&
        (gajian.kasbon_deductions ?? [])
          .filter((k) => Number(k.jumlah) > 0)
          .map((k, i) => <Line key={i} minus label={`− Kasbon ${k.nama}`} value={k.jumlah} />)}
      <Line strong label="Total Mingguan" value={totalRequest} />
    </div>
  );
}

/** The same sums beside a team page on a laptop. */
export function RingkasanPanel({ gajianId, gajian }: { gajianId: string; gajian: GajianMinggu }) {
  const v = useRingkasanValues(gajianId, gajian);
  return (
    <div className="rounded-[22px] bg-aurum-surface p-4">
      <RingkasanTotals gajian={gajian} v={v} />
    </div>
  );
}
