import type { ReactNode } from "react";
import { fmtRp } from "../utils";

function Line({
  label,
  strong,
  children,
}: {
  label: string;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex justify-between gap-3 ${strong ? "text-lg font-extrabold" : "font-semibold"}`}
    >
      <dt className={strong ? "" : "text-aurum-text-muted"}>{label}</dt>
      <dd className="shrink-0 tabular-nums">{children}</dd>
    </div>
  );
}

/** Wage total, the advance that is taken off, and what is left to pay. */
export default function MoneyLines({
  vendor,
  totalModal,
  kasbonDipakai,
  totalBersih,
}: {
  vendor: string;
  totalModal: number;
  kasbonDipakai: number;
  totalBersih: number;
}) {
  return (
    <dl className="space-y-1 font-body text-[15px] lg:max-w-sm">
      <Line label="Total upah">{fmtRp(totalModal)}</Line>
      {kasbonDipakai > 0 && (
        <Line label={`Potong kasbon ${vendor}`}>
          <span className="text-aurum-warning">-{fmtRp(kasbonDipakai)}</span>
        </Line>
      )}
      <Line label="Dibayar" strong>
        {fmtRp(totalBersih)}
      </Line>
    </dl>
  );
}
