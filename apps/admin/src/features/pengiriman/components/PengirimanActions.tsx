import { Button, OverflowMenu } from "@deera/shared/components/aurum";
import type { Pengiriman } from "../schema";

export interface PengirimanActionProps {
  onSuratJalan: (pengiriman: Pengiriman) => void;
  onEdit: (pengiriman: Pengiriman) => void;
  onDelete: (pengiriman: Pengiriman) => void;
}

/** The two controls of a shipment, on the card and in the table. */
export default function PengirimanActions({
  pengiriman: p,
  size,
  onSuratJalan,
  onEdit,
  onDelete,
}: { pengiriman: Pengiriman; size?: "sm" } & PengirimanActionProps) {
  return (
    <>
      <Button
        variant="outline"
        size={size}
        className={size && "whitespace-nowrap"}
        onClick={() => onSuratJalan(p)}
      >
        Surat Jalan
      </Button>
      <OverflowMenu
        label={`Menu ${p.pengiriman_no}`}
        items={[
          { key: "edit", label: "Edit", onClick: () => onEdit(p) },
          { key: "hapus", label: "Hapus", onClick: () => onDelete(p), destructive: true },
        ]}
      />
    </>
  );
}
