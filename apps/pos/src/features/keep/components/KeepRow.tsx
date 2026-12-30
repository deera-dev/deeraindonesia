import {
  Button,
  OverflowMenu,
  type OverflowMenuItem,
  PhotoRow,
  RowMeta,
} from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { fmtKeepTanggal, keepPcs } from "../hooks";
import type { KeepOrder } from "../schema";

export interface KeepRowProps {
  keep: KeepOrder;
  photo: string | null;
  busy: boolean;
  /** Opens the menu upwards, for the last rows of the list. */
  menuUp?: boolean;
  onShip: () => void;
  onPay: () => void;
  onStruk: () => void;
  onEdit?: () => void;
  onCancel: () => void;
}

export const keepCodes = (keep: KeepOrder) => [
  ...new Set((keep.items ?? []).map((i) => i.kode).filter(Boolean)),
];

export function keepMenu({ keep, busy, onStruk, onEdit, onCancel }: KeepRowProps) {
  const menu: OverflowMenuItem[] = [{ key: "struk", label: "Struk", onClick: onStruk }];
  if (onEdit && keep.status === "aktif") {
    menu.unshift({ key: "edit", label: "Edit", onClick: onEdit });
  }
  if (!busy) {
    menu.push({ key: "batal", label: "Batalkan", onClick: onCancel, destructive: true });
  }
  return menu;
}

export default function KeepRow(props: KeepRowProps) {
  const { keep, photo, busy, menuUp, onShip, onPay, onStruk } = props;
  const sent = keep.status === "terkirim";
  const codes = keepCodes(keep);

  return (
    <PhotoRow
      className="!p-2"
      photo={photo}
      badge={codes.length > 1 && `+${codes.length - 1}`}
      title={keep.buyer_name || "Tanpa nama"}
      onOpen={onStruk}
      action={
        <div className="flex flex-col items-end">
          <div
            className={`flex items-center ${menuUp ? "[&_[role=menu]]:top-auto [&_[role=menu]]:bottom-full" : ""}`}
          >
            <span className="font-body text-base font-extrabold tabular-nums text-aurum-text">
              Rp {formatHarga(keep.total) || "0"}
            </span>
            <OverflowMenu
              items={keepMenu(props)}
              label={`Menu lainnya ${keep.buyer_name || "tanpa nama"}`}
            />
          </div>
          <Button
            size="sm"
            className="!text-sm"
            variant={sent ? "primary" : "outline"}
            loading={busy}
            onClick={sent ? onPay : onShip}
          >
            {sent ? "Terima Bayar" : "Tandai Dikirim"}
          </Button>
        </div>
      }
    >
      <RowMeta tone="strong" truncate>
        {codes.join(", ") || "Tanpa kode"}
      </RowMeta>
      <RowMeta truncate>
        {fmtKeepTanggal(keep.date)} · {keepPcs(keep.items)} pcs
      </RowMeta>
      {keep.location && <RowMeta truncate>{getMarketLabel(keep.location)}</RowMeta>}
    </PhotoRow>
  );
}
