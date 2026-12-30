import {
  Button,
  OverflowMenu,
  type OverflowMenuItem,
  PhotoThumb,
  RowMeta,
} from "@deera/shared/components/aurum";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import {
  canDuplicate,
  creatorName,
  formatShort,
  locLabel,
  returnLabel,
  transferSummary,
} from "../utils";

const MAX_PHOTOS = 5;

export interface TransferActions {
  onOpen: (t: Transfer) => void;
  onReject: (t: Transfer) => void;
  onDelete: (t: Transfer) => void;
  onEdit: (t: Transfer) => void;
  onSuratJalan: (t: Transfer) => void;
  onDuplicate: (t: Transfer) => void;
}

const decidedBy = (email: string | null, at: string | null) =>
  email ? ` ${email.replace("@deera.id", "")}, ${formatShort(at)}` : "";

function menuItems(t: Transfer, isCreator: boolean, on: TransferActions): OverflowMenuItem[] {
  const isPending = t.status === "pending";
  return [
    { key: "surat", label: "Surat Jalan", onClick: () => on.onSuratJalan(t) },
    ...(isPending ? [{ key: "edit", label: "Edit", onClick: () => on.onEdit(t) }] : []),
    ...(canDuplicate(t)
      ? [{ key: "balik", label: returnLabel(t), onClick: () => on.onDuplicate(t) }]
      : []),
    ...(isPending && !isCreator
      ? [{ key: "tolak", label: "Tolak", onClick: () => on.onReject(t) }]
      : []),
    { key: "hapus", label: "Hapus", onClick: () => on.onDelete(t), destructive: true },
  ];
}

export default function TransferCard({
  transfer,
  photos,
  isCreator,
  selected,
  ...on
}: {
  transfer: Transfer;
  photos: Map<string, string | null>;
  isCreator: boolean;
  /** Its detail is open beside the list. */
  selected?: boolean;
} & TransferActions) {
  const { pcs, kodes } = transferSummary(transfer);
  const route = `${locLabel(transfer.from_location)} → ${locLabel(transfer.to_location)}`;
  const isPending = transfer.status === "pending";
  const shown = kodes.length > MAX_PHOTOS ? kodes.slice(0, MAX_PHOTOS - 1) : kodes;
  const rest = kodes.length - shown.length;

  return (
    <article
      data-record={transfer.id}
      className={`p-2.5 pl-3.5 rounded-[22px] bg-aurum-surface ${selected ? "ring-2 ring-aurum-accent" : ""}`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={() => on.onOpen(transfer)}
          aria-label={`Lihat isi ${transfer.transfer_no}`}
          className="flex-1 min-w-0 text-left"
        >
          <span className="block pt-1 font-body text-base font-extrabold leading-snug text-aurum-text">
            {route}
          </span>
          <RowMeta>
            <strong className="font-extrabold text-aurum-text">{pcs} pcs</strong>, {kodes.length}{" "}
            kode
          </RowMeta>
          <span className="mt-2 flex gap-1">
            {shown.map((kode) => (
              <PhotoThumb key={kode} compact photo={photos.get(kode)} />
            ))}
            {rest > 0 && (
              <span className="w-10 h-[52px] rounded-xl bg-aurum-surface-raised flex items-center justify-center font-body text-sm font-bold text-aurum-text">
                +{rest}
              </span>
            )}
          </span>
        </button>
        <OverflowMenu
          label={`Menu ${transfer.transfer_no}`}
          items={menuItems(transfer, isCreator, on)}
        />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <RowMeta>
            {creatorName(transfer)}, {formatShort(transfer.created_at)}
          </RowMeta>
          {transfer.notes && <RowMeta truncate>{transfer.notes}</RowMeta>}
          {isPending && <RowMeta tone="warning">Menunggu disetujui</RowMeta>}
          {transfer.status === "approved" && (
            <RowMeta tone="success">
              ✓ Disetujui{decidedBy(transfer.approved_by, transfer.approved_at)}
            </RowMeta>
          )}
          {transfer.status === "rejected" && (
            <RowMeta tone="danger">
              ✕ Ditolak{decidedBy(transfer.rejected_by, transfer.rejected_at)}
            </RowMeta>
          )}
        </div>
        <Button
          size="sm"
          variant={isPending ? "primary" : "outline"}
          onClick={() => on.onOpen(transfer)}
          aria-label={`${isPending ? "Setujui" : "Lihat isi transfer"} ${transfer.transfer_no}`}
        >
          {isPending ? "Setujui" : "Lihat isi"}
        </Button>
      </div>
    </article>
  );
}
