import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { useState } from "react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import type { Kasbon, KasbonRiwayat } from "../schema";
import { perubahanTerakhir, type RiwayatJenis } from "../utils";
import KasbonDetail from "./KasbonDetail";
import Terbayar from "./Terbayar";

interface KasbonCardProps {
  k: Kasbon;
  onEdit: (k: Kasbon) => void;
  onCicilan: (k: Kasbon) => void;
  onDelete: (id: string) => void;
  onEditRiwayat: (k: Kasbon, jenis: RiwayatJenis, index: number, entry: KasbonRiwayat) => void;
}

/** One person who owes: name, what is left, last change, and Bayar. */
export default function KasbonCard({
  k,
  onEdit,
  onCicilan,
  onDelete,
  onEditRiwayat,
}: KasbonCardProps) {
  const [open, setOpen] = useState(false);
  const nama = k.karyawan?.nama ?? "—";
  const isLunas = k.status === "lunas";

  function leave(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <div data-record={k.id}>
      <PhotoRow
        showPhoto={false}
        className="pl-4"
        title={nama}
        aside={isLunas ? <span className="text-aurum-success">Lunas</span> : fmtRp(k.sisa)}
        onOpen={() => setOpen(true)}
        openLabel={`Riwayat kasbon ${nama}`}
        action={
          !isLunas && (
            <Button size="sm" aria-label={`Bayar kasbon ${nama}`} onClick={() => onCicilan(k)}>
              Bayar
            </Button>
          )
        }
        footer={!isLunas && <Terbayar k={k} className="mt-2 mr-1.5" />}
      >
        <span className="flex flex-wrap items-baseline gap-x-3">
          <RowMeta>{perubahanTerakhir(k)}</RowMeta>
          <span className={linkCls}>Riwayat</span>
        </span>
      </PhotoRow>
      {open && (
        <KasbonDetail
          k={k}
          onClose={() => setOpen(false)}
          onEdit={() => leave(() => onEdit(k))}
          onCicilan={() => leave(() => onCicilan(k))}
          onDelete={() => leave(() => onDelete(k.id))}
          onEditRiwayat={(entry) => onEditRiwayat(k, entry.jenis, entry.index, entry)}
        />
      )}
    </div>
  );
}
