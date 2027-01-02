import { OverflowMenu, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { CircleCheck } from "lucide-react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import { useGajianLocked } from "../lock";
import RowLinks from "./RowLinks";

interface EntryCardProps {
  nama: string;
  sub?: string | null;
  amount: number | null | undefined;
  /** Shows a check mark: this person is in the payroll. */
  done?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  add?: { label: string; onClick: () => void };
}

export default function EntryCard({
  nama,
  sub,
  amount,
  done,
  onEdit,
  onDelete,
  add,
}: EntryCardProps) {
  const locked = useGajianLocked();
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
      onOpen={locked ? undefined : onEdit}
      openLabel={`Ubah ${nama}`}
      action={
        !locked && (
          <OverflowMenu
            label={`Menu ${nama}`}
            items={[{ key: "hapus", label: "Hapus", destructive: true, onClick: onDelete }]}
          />
        )
      }
      footer={
        !locked &&
        add && (
          <RowLinks>
            <button type="button" onClick={onEdit} aria-hidden="true" tabIndex={-1}>
              Ubah
            </button>
            <button type="button" onClick={add.onClick} aria-label={`${add.label} ${nama}`}>
              + {add.label}
            </button>
          </RowLinks>
        )
      }
    >
      {sub && <RowMeta>{sub}</RowMeta>}
      {!locked && !add && <span className={linkCls}>Ubah</span>}
    </PhotoRow>
  );
}
