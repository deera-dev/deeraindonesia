import { toast, useToastStore } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCheckStokSemua, useNewPieces, usePlanOpnameOverflow, useSaveStokOpname } from "./hooks";
import type { ChangedMap, CheckedVariant, LocKey, StokWarnaRow } from "./schema";
import {
  applyOverflowPlan,
  blockingOver,
  buildOverflowChanges,
  changedToFullRows,
  signed,
} from "./utils";

interface ConfirmAsk {
  take: number;
  resolve: (ok: boolean) => void;
}

const DIFFERENCE_TOAST_MS = 8000;

/** Saves counts. A count is what lies on the shelf: production figures warn, never block. */
export function useOpnameSubmit({
  loc,
  kode,
  stokRows,
  markCounted,
  onHistory,
}: {
  loc: string | null;
  kode: string | null;
  stokRows: StokWarnaRow[];
  markCounted: (loc: string, kode: string, selisih?: number | null) => Promise<unknown>;
  onHistory: (item: { kode: string; selisih: number }) => void;
}) {
  const saveStokOpname = useSaveStokOpname();
  const planOverflow = usePlanOpnameOverflow();
  const checkSemua = useCheckStokSemua();
  const { newPieces, refresh } = useNewPieces();
  const [confirmAsk, setConfirmAsk] = useState<ConfirmAsk | null>(null);
  const [matching, setMatching] = useState<string[]>([]);

  /** A batch saved on another phone since the page loaded would otherwise be counted as missing. */
  async function sameNewPieces(code: string): Promise<boolean> {
    if (loc !== "gudang" && loc !== "semua") return true;
    const seen = (list: typeof newPieces) =>
      JSON.stringify(
        list.filter((p) => p.kode === code).map((p) => [p.batch_id, p.size, p.warna, p.unchecked]),
      );
    if (seen(await refresh()) === seen(newPieces)) return true;
    toast.error(`Produksi ${code} baru saja berubah. Cek lagi angkanya, baru simpan.`);
    return false;
  }

  function previewOverflow(changed: ChangedMap) {
    const changes = buildOverflowChanges(changed, stokRows, loc as LocKey);
    // Gudang and Ngorder hold their own stock and never take from another place.
    if (loc === "gudang" || loc === "ngorder" || changes.length === 0) {
      return Promise.resolve({ overflow: false, sizes: [] });
    }
    return planOverflow({ kode: kode as string, loc: loc as string, changes });
  }

  async function warnAboveProduction(changed: ChangedMap) {
    const chk = await checkSemua({
      kode: kode as string,
      rows: changedToFullRows(changed, stokRows),
    });
    const o = blockingOver(chk?.over, changed, stokRows)[0];
    if (!o) return;
    toast.error(
      `Perhatian: ${o.size} stok ${o.total_after} + terjual ${o.sold} melebihi produksi ${o.produced} (lebih ${o.excess}). Tetap disimpan, cek data produksi atau buku potongan.`,
    );
  }

  /** Returns true once saved. */
  async function submitAllLocations(
    changed: ChangedMap,
    checked: CheckedVariant[] = [],
  ): Promise<boolean> {
    try {
      if (!(await sameNewPieces(kode as string))) return false;
      if (Object.keys(changed).length > 0) {
        await warnAboveProduction(changed);
        await saveStokOpname({ changed, stokRows, checked });
      }
      await markCounted("semua", kode as string, 0);
      toast.success(`${kode} tersimpan (semua lokasi)`);
      return true;
    } catch (err) {
      toast.error(friendlyError("menyimpan hitungan", err));
      return false;
    }
  }

  async function submitCount(
    changedInput: ChangedMap,
    selisih: number,
    checked: CheckedVariant[] = [],
  ): Promise<boolean> {
    try {
      if (!(await sameNewPieces(kode as string))) return false;
      let changed = changedInput;
      const plan = await previewOverflow(changed);
      if (plan.overflow) {
        const take = plan.sizes.reduce((s, z) => s + Number(z.take_total || 0), 0);
        const ok = await new Promise<boolean>((resolve) => setConfirmAsk({ take, resolve }));
        setConfirmAsk(null);
        if (!ok) return false;
        changed = applyOverflowPlan(changed, plan, stokRows, kode as string);
        toast.success(`Stok gudang ${kode} dikurangi ${take} pcs (melebihi produksi)`);
      }
      const hasChanges = Object.keys(changed).length > 0;
      if ((loc === "gudang" || loc === "ngorder") && hasChanges) await warnAboveProduction(changed);
      if (hasChanges || checked.length > 0) await saveStokOpname({ changed, stokRows, checked });
      await markCounted(loc as string, kode as string, selisih);
      if (selisih) {
        const item = { kode: kode as string, selisih };
        useToastStore.getState().push("success", `${kode} tersimpan (stok ${signed(selisih)})`, {
          action: { label: "Lihat riwayat", onClick: () => onHistory(item) },
          duration: DIFFERENCE_TOAST_MS,
        });
      } else {
        toast.success(`${kode} tersimpan`);
      }
      return true;
    } catch (err) {
      toast.error(friendlyError("menyimpan hitungan", err));
      return false;
    }
  }

  /** Same as opening the code and saving it without a change. */
  async function confirmMatch(matched: string, checked: CheckedVariant[] = []) {
    setMatching((prev) => [...prev, matched]);
    try {
      if (!(await sameNewPieces(matched))) return;
      if (checked.length > 0) await saveStokOpname({ changed: {}, stokRows, checked });
      await markCounted(loc as string, matched, 0);
      toast.success(`${matched} cocok`);
    } catch (err) {
      toast.error(friendlyError("menyimpan hitungan", err));
    } finally {
      setMatching((prev) => prev.filter((k) => k !== matched));
    }
  }

  return {
    confirmAsk,
    matching,
    checkSemua,
    previewOverflow,
    submitAllLocations,
    submitCount,
    confirmMatch,
  };
}
