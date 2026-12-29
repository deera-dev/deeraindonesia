import { toast } from "@deera/shared/features/toast/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useBahanItemsQuery, useToggleLunasMutation } from "./queries";
import type { BahanItemRow, BahanTable } from "./schema";
import { type Bill, collectBills, groupBills, sumBills } from "./utils";

/** Marks one row as paid or not, with a way back. */
export function useMarkPaid() {
  const { mutateAsync: togglePembelian } = useToggleLunasMutation("bahan_pembelian");
  const { mutateAsync: togglePinjam } = useToggleLunasMutation("bahan_pinjam");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggle(table: BahanTable, row: BahanItemRow, canUndo = true): Promise<boolean> {
    const isPaid = row.status_bayar === "lunas";
    setBusyId(row.id);
    try {
      await (table === "bahan_pinjam" ? togglePinjam : togglePembelian)(row);
    } catch (err) {
      toast.error(friendlyError("mengubah status bayar", err));
      return false;
    } finally {
      setBusyId(null);
    }
    const message = `${row.nama_bahan} ${isPaid ? "balik ke belum lunas" : "lunas"}.`;
    if (canUndo) {
      const changed = { ...row, status_bayar: isPaid ? ("belum" as const) : ("lunas" as const) };
      toast.undo(message, () => void toggle(table, changed, false));
    } else {
      toast.success(message);
    }
    return true;
  }

  return { busyId, toggle };
}

export function useBills() {
  const { data: pembelian, isLoading } = useBahanItemsQuery("bahan_pembelian");
  const { data: pinjam, isLoading: loadingPinjam } = useBahanItemsQuery("bahan_pinjam");
  const unpaid = collectBills(pembelian ?? [], pinjam ?? [], "belum");
  const paid = collectBills(pembelian ?? [], pinjam ?? [], "lunas").sort((a, b) =>
    (b.row.jatuh_tempo ?? "").localeCompare(a.row.jatuh_tempo ?? ""),
  );
  return {
    loading: isLoading || loadingPinjam,
    unpaid,
    groups: groupBills(unpaid, localDateStr()),
    total: sumBills(unpaid),
    paid,
    totalPaid: sumBills(paid),
  };
}

export type { Bill };
