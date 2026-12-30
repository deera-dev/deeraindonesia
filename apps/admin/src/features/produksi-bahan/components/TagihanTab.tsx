import {
  Button,
  EmptyState,
  Figure,
  Fold,
  GroupLabel,
  RowList,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { useBills, useMarkPaid } from "../hooks";
import type { BahanItemRow, BahanTable } from "../schema";
import { type Bill, fmtRp } from "../utils";
import BahanRow from "./BahanRow";
import BahanTableView from "./BahanTable";

const PAID_SHOWN = 10;

/** What we still owe, the oldest due date first, each with its own Lunas button. */
export default function TagihanTab({
  onOpen,
}: {
  onOpen: (table: BahanTable, row: BahanItemRow) => void;
}) {
  const { loading, unpaid, groups, total, paid, totalPaid } = useBills();
  const { busyId, toggle } = useMarkPaid();
  const [isAllPaid, setIsAllPaid] = useState(false);
  const isTable = useWideScreen(TABLE_WIDTH);

  const payButton =
    (label: string, variant: "primary" | "ghost") =>
    ({ table, row }: Bill) => (
      <Button
        size="sm"
        variant={variant}
        loading={busyId === row.id}
        aria-label={`${label} ${row.nama_bahan}, ${fmtRp(row.total_harga)}`}
        onClick={() => void toggle(table, row)}
      >
        {label}
      </Button>
    );
  const lunas = payButton("Lunas", "primary");
  const belum = payButton("Belum", "ghost");
  const rows = (bills: Bill[], action: typeof lunas) => (
    <RowList>
      {bills.map((bill) => (
        <BahanRow
          key={bill.row.id}
          row={bill.row}
          isPinjam={bill.table === "bahan_pinjam"}
          onOpen={() => onOpen(bill.table, bill.row)}
          action={action(bill)}
        />
      ))}
    </RowList>
  );
  const paidShown = isAllPaid ? paid : paid.slice(0, PAID_SHOWN);

  if (loading) {
    return <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }
  return (
    <div>
      {unpaid.length === 0 ? (
        <EmptyState message="Semua tagihan bahan udah lunas." />
      ) : isTable ? (
        <p className="px-1 pb-3 flex items-baseline gap-2.5 font-body text-sm font-bold text-aurum-text-muted">
          Belum lunas
          <span className="text-2xl font-extrabold leading-none tracking-tight tabular-nums text-aurum-text">
            {fmtRp(total)}
          </span>
          <span>{unpaid.length} tagihan</span>
        </p>
      ) : (
        <Figure label="Belum lunas" value={fmtRp(total)} note={`${unpaid.length} tagihan`} />
      )}
      {isTable && groups.length > 0 && (
        <BahanTableView
          caption="Tagihan bahan"
          groups={groups.map((g) => ({
            key: g.key,
            label: g.label,
            aside: fmtRp(g.total),
            rows: g.bills,
          }))}
          onOpen={onOpen}
          actions={lunas}
        />
      )}
      {(isTable ? [] : groups).map((g) => (
        <section key={g.key} aria-label={g.label}>
          <GroupLabel aside={fmtRp(g.total)}>{g.label}</GroupLabel>
          {rows(g.bills, lunas)}
        </section>
      ))}
      {paid.length > 0 && (
        <div className="mt-4">
          <Fold title="Udah lunas" summary={fmtRp(totalPaid)}>
            <div className="-mx-2">
              {isTable ? (
                <BahanTableView
                  caption="Udah lunas"
                  bills={paidShown}
                  onOpen={onOpen}
                  actions={belum}
                />
              ) : (
                rows(paidShown, belum)
              )}
              {!isAllPaid && paid.length > PAID_SHOWN && (
                <Button variant="ghost" className="w-full" onClick={() => setIsAllPaid(true)}>
                  Tampilkan semua, {paid.length}
                </Button>
              )}
            </div>
          </Fold>
        </div>
      )}
    </div>
  );
}
