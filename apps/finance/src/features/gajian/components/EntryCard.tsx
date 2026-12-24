import { fmtRp } from "../../../shared/lib/format";

interface EntryCardProps {
  nama: string;
  sub?: string | null;
  amount: number | null | undefined;
  onEdit: () => void;
  onDelete: () => void;
}

export default function EntryCard({ nama, sub, amount, onEdit, onDelete }: EntryCardProps) {
  return (
    <div className="flex items-center justify-between gap-3 bg-aurum-surface border border-aurum-border px-4 py-3">
      <div className="min-w-0">
        <p className="font-body text-sm text-aurum-text truncate">{nama}</p>
        {sub && <p className="font-body text-xs text-aurum-text-muted truncate">{sub}</p>}
      </div>
      <div className="shrink-0 flex items-center gap-3">
        <span className="font-body tabular-nums text-sm text-aurum-text">{fmtRp(amount)}</span>
        <button
          onClick={onEdit}
          className="font-body text-xs tracking-[0.1em] uppercase text-aurum-text-muted hover:text-aurum-accent transition"
        >
          Edit
        </button>
        <button
          onClick={onDelete}
          className="font-body text-xs tracking-[0.1em] uppercase text-aurum-text-muted hover:text-aurum-danger transition"
        >
          Hapus
        </button>
      </div>
    </div>
  );
}
