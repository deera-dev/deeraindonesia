import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import type { OverflowMenuItem } from "../../../shared/components/OverflowMenu";
import { type PlanActions, shareForApproval } from "../hooks";
import type { Sampel } from "../schema";
import { stageOf } from "../utils";

export interface MenuTargets {
  onEdit: (sampel: Sampel) => void;
  onHistory: (sampel: Sampel) => void;
  onDelete: (sampel: Sampel) => void;
}

export function buildPlanMenu(
  s: Sampel,
  actions: Pick<PlanActions, "markCut" | "pin" | "goBack">,
  { onEdit, onHistory, onDelete }: MenuTargets,
): OverflowMenuItem[] {
  const stage = stageOf(s);
  const items: OverflowMenuItem[] = [];
  const add = (key: string, label: string, onClick: () => void) =>
    items.push({ key, label, onClick });

  if (s.status === "planning") add("edit", "Ubah rencana", () => onEdit(s));
  if (s.status === "draft") add("edit", "Ubah foto sampel", () => onEdit(s));
  if (s.status === "draft" || s.status === "ditahan") {
    add("share", "Minta persetujuan", () => {
      void shareForApproval(s).catch((err: Error) => {
        if (err.name !== "AbortError") toast.error(friendlyError("membagikan", err));
      });
    });
  }
  if (stage === "siap") add("selesai", "Tandai sudah dipotong", () => void actions.markCut(s));
  if (stage && stage !== "potong") {
    add("pin", s.pinned ? "Lepas dari atas" : "Taruh paling atas", () => void actions.pin(s));
  }
  if (stage && stage !== "rencana" && s.status !== "ditahan") {
    add("mundur", "Balik ke tahap sebelumnya", () => void actions.goBack(s));
  }
  add("riwayat", "Riwayat", () => onHistory(s));
  items.push({ key: "hapus", label: "Hapus", destructive: true, onClick: () => onDelete(s) });
  return items;
}
