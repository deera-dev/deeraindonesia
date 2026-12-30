import type { OverflowMenuItem } from "@deera/shared/components/aurum";
import type { HppTemplate } from "../schema";

export interface HppRowHandlers {
  onEdit: (tpl: HppTemplate) => void;
  onShare: (tpl: HppTemplate) => void;
  onDelete: (tpl: HppTemplate) => void;
}

export const bahanNames = (tpl: HppTemplate): string =>
  (tpl.bahan_items ?? []).map((b) => b.nama_bahan).join(", ");

export const hppMenu = (tpl: HppTemplate, h: HppRowHandlers): OverflowMenuItem[] => [
  { key: "ubah", label: "Ubah", onClick: () => h.onEdit(tpl) },
  { key: "bagikan", label: "Bagikan", onClick: () => h.onShare(tpl) },
  { key: "hapus", label: "Hapus", destructive: true, onClick: () => h.onDelete(tpl) },
];
