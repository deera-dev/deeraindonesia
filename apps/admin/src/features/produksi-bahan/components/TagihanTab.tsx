import {
  Button,
  EmptyState,
  Figure,
  Fold,
  GroupLabel,
  RowList,
} from "@deera/shared/components/aurum";
import { useState } from "react";
import { useBills, useMarkPaid } from "../hooks";
import type { BahanItemRow, BahanTable } from "../schema";
import { type Bill, fmtRp } from "../utils";
import BahanRow from "./BahanRow";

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

  const rows = (bills: Bill[], label: string, variant: "primary" | "ghost") => (
    <RowList>
      {bills.map(({ table, row }) => (
        <BahanRow
          key={row.id}
          row={row}
          isPinjam={table === "bahan_pinjam"}
          onOpen={() => onOpen(table, row)}
          action={
            <Button
              size="sm"
              variant={variant}
              loading={busyId === row.id}
              aria-label={`${label} ${row.nama_bahan}, ${fmtRp(row.total_harga)}`}
              onClick={() => void toggle(table, row)}
            >
              {label}
            </Button>
          }
        />
      ))}
    </RowList>
  );

  if (loading) {
    return <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }
  return (
    <div>
      {unpaid.length === 0 ? (
        <EmptyState message="Semua tagihan bahan udah lunas." />
      ) : (
        <Figure label="Belum lunas" value={fmtRp(total)} note={`${unpaid.length} tagihan`} />
      )}
      {groups.map((g) => (
        <section key={g.key} aria-label={g.label}>
          <GroupLabel aside={fmtRp(g.total)}>{g.label}</GroupLabel>
          {rows(g.bills, "Lunas", "primary")}
        </section>
      ))}
      {paid.length > 0 && (
        <div className="mt-4">
          <Fold title="Udah lunas" summary={fmtRp(totalPaid)}>
            <div className="-mx-2">
              {rows(isAllPaid ? paid : paid.slice(0, PAID_SHOWN), "Belum", "ghost")}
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
