import { Button } from "@deera/shared/components/aurum";
import type { Karyawan } from "../schema";
import { timLabel } from "../utils";

interface KaryawanCardProps {
  k: Karyawan;
  onEdit: (k: Karyawan) => void;
  onToggleAktif: (k: Karyawan) => void;
}

export default function KaryawanCard({ k, onEdit, onToggleAktif }: KaryawanCardProps) {
  return (
    <div
      data-record={k.id}
      className={`bg-aurum-surface border border-aurum-border p-4 ${!k.aktif ? "opacity-50" : ""}`}
    >
      <div className="flex flex-col gap-3">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-body text-sm font-semibold text-aurum-text break-words min-w-0">
              {k.nama}
            </p>
            {!k.aktif && (
              <span className="shrink-0 font-body text-[10px] tracking-[0.12em] uppercase px-2 py-0.5 border border-aurum-border text-aurum-text-muted/70">
                non-aktif
              </span>
            )}
          </div>
          <p className="font-body text-xs text-aurum-text-muted mt-0.5">{timLabel(k.tim)}</p>
          {(k.no_rekening || k.nama_bank) && (
            <p className="font-body text-xs text-aurum-text-muted mt-1 break-words">
              {[k.nama_bank, k.no_rekening].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onEdit(k)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onToggleAktif(k)}>
            {k.aktif ? "Non-aktifkan" : "Aktifkan"}
          </Button>
        </div>
      </div>
    </div>
  );
}
