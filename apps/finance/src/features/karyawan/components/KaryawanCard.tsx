import { OverflowMenu, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { linkCls } from "../../../shared/lib/format";
import type { Karyawan } from "../schema";

interface KaryawanCardProps {
  k: Karyawan;
  onEdit: (k: Karyawan) => void;
  onToggleAktif: (k: Karyawan) => void;
}

/** One person in one row. The team is in the heading above. */
export default function KaryawanCard({ k, onEdit, onToggleAktif }: KaryawanCardProps) {
  const bank = [k.nama_bank, k.no_rekening].filter(Boolean).join(" ");
  return (
    <div data-record={k.id}>
      <PhotoRow
        showPhoto={false}
        className="pl-4"
        title={k.nama}
        note={k.aktif ? undefined : "Non-aktif"}
        dimmed={!k.aktif}
        onOpen={() => onEdit(k)}
        openLabel={`Ubah ${k.nama}`}
        action={
          <OverflowMenu
            label={`Menu ${k.nama}`}
            items={[
              {
                key: "aktif",
                label: k.aktif ? "Non-aktifkan" : "Aktifkan",
                destructive: k.aktif,
                onClick: () => onToggleAktif(k),
              },
            ]}
          />
        }
      >
        <span className="flex flex-wrap items-baseline gap-x-3">
          <RowMeta>{bank || "Belum ada rekening"}</RowMeta>
          <span className={linkCls}>Ubah</span>
        </span>
      </PhotoRow>
    </div>
  );
}
