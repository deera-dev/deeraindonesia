import { Badge, type BadgeProps } from "./Badge";

export type StatusKey =
  | "menunggu"
  | "disetujui"
  | "selesai"
  | "lunas"
  | "ditolak"
  | "batal"
  | "draf";

const STATUS: Record<StatusKey, { label: string; tone: NonNullable<BadgeProps["status"]> }> = {
  menunggu: { label: "Menunggu", tone: "warning" },
  disetujui: { label: "Disetujui", tone: "success" },
  selesai: { label: "Selesai", tone: "success" },
  lunas: { label: "Lunas", tone: "success" },
  ditolak: { label: "Ditolak", tone: "danger" },
  batal: { label: "Batal", tone: "danger" },
  draf: { label: "Draf", tone: "neutral" },
};

export interface StatusBadgeProps {
  status: StatusKey;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const s = STATUS[status];
  return <Badge status={s.tone}>{label ?? s.label}</Badge>;
}
