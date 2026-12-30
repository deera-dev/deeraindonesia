import { Button } from "@deera/shared/components/aurum";
import { useMemo } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import { useBahanDraft, useBahanItems } from "../hooks";
import type { BahanItemRow } from "../schema";
import { fmtRp, knownBahan } from "../utils";
import DraftRowCard from "./DraftRowCard";
import { DueFold } from "./fields";

export default function PembelianScreen({
  onSave,
  onClose,
}: {
  onSave: (payload: Partial<BahanItemRow>[]) => Promise<unknown>;
  onClose: () => void;
}) {
  const { items } = useBahanItems("bahan_pembelian");
  const known = useMemo(() => knownBahan(items), [items]);
  const draft = useBahanDraft({ satuan: "yard", action: "menyimpan pembelian bahan", onSave });

  return (
    <TaskScreen
      title="Beli bahan"
      onBack={onClose}
      error={draft.error}
      summary={`${draft.count} bahan`}
      total={fmtRp(draft.total)}
      footer={
        <Button variant="highlight" loading={draft.saving} onClick={() => void draft.save({})}>
          Simpan
        </Button>
      }
    >
      <div className="max-w-5xl lg:max-w-none space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_420px] lg:gap-4 lg:items-start">
        <div
          className={`space-y-3 ${
            draft.rows.length > 1
              ? "xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-4 xl:items-start"
              : ""
          }`}
        >
          {draft.rows.map((row, i) => (
            <DraftRowCard key={row.id} row={row} index={i} draft={draft} known={known} />
          ))}
          <Button variant="outline" className="w-full" onClick={draft.addRow}>
            + Bahan lain
          </Button>
        </div>
        <DueFold draft={draft} />
      </div>
    </TaskScreen>
  );
}
