import { OverflowMenu, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { CircleCheck } from "lucide-react";
import { fmtRp, linkCls } from "../../../shared/lib/format";

interface EntryCardProps {
  nama: string;
  sub?: string | null;
  amount: number | null | undefined;
  /** Shows a check mark: this person is in the payroll. */
  done?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export default function EntryCard({ nama, sub, amount, done, onEdit, onDelete }: EntryCardProps) {
  return (
    <PhotoRow
      showPhoto={false}
      className="pl-4"
      title={
        <span className="flex items-center gap-2">
          {done && (
            <CircleCheck size={18} className="shrink-0 text-aurum-success" aria-hidden="true" />
          )}
          <span className="min-w-0 break-words">{nama}</span>
        </span>
      }
      aside={fmtRp(amount)}
      onOpen={onEdit}
      openLabel={`Ubah ${nama}`}
      action={
        <OverflowMenu
          label={`Menu ${nama}`}
          items={[{ key: "hapus", label: "Hapus", destructive: true, onClick: onDelete }]}
        />
      }
    >
      {sub && <RowMeta>{sub}</RowMeta>}
      <span className={linkCls}>Ubah</span>
    </PhotoRow>
  );
}
