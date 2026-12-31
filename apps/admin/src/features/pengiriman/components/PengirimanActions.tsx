import { Button, OverflowMenu } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { Pengiriman } from "../schema";

export interface PengirimanActionProps {
  onSuratJalan: (pengiriman: Pengiriman) => Promise<void>;
  onOldSuratJalan: (pengiriman: Pengiriman) => void;
  onEdit: (pengiriman: Pengiriman) => void;
  onDelete: (pengiriman: Pengiriman) => void;
}

/** The two controls of a shipment, on the card and in the table. */
export default function PengirimanActions({
  pengiriman: p,
  size,
  onSuratJalan,
  onOldSuratJalan,
  onEdit,
  onDelete,
}: { pengiriman: Pengiriman; size?: "sm" } & PengirimanActionProps) {
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);
    await onSuratJalan(p);
    setDownloading(false);
  }

  return (
    <>
      <Button
        variant="outline"
        size={size}
        className={size && "whitespace-nowrap"}
        loading={downloading}
        onClick={download}
      >
        Surat Jalan
      </Button>
      <OverflowMenu
        label={`Menu ${p.pengiriman_no}`}
        items={[
          { key: "lama", label: "Surat jalan lama", onClick: () => onOldSuratJalan(p) },
          { key: "edit", label: "Edit", onClick: () => onEdit(p) },
          { key: "hapus", label: "Hapus", onClick: () => onDelete(p), destructive: true },
        ]}
      />
    </>
  );
}
