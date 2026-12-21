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
      className={`bg-aurum-surface border border-aurum-border p-4 ${!k.aktif ? "opacity-50" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-body text-sm font-semibold text-aurum-text truncate">{k.nama}</p>
          <p className="font-body text-xs text-aurum-text-muted mt-0.5">{timLabel(k.tim)}</p>
          {(k.no_rekening || k.nama_bank) && (
            <p className="font-body text-xs text-aurum-text-muted mt-1">
              {[k.nama_bank, k.no_rekening].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!k.aktif && (
            <span className="font-body text-[10px] tracking-[0.12em] uppercase px-2 py-0.5 border border-aurum-border text-aurum-text-muted/70">
              non-aktif
            </span>
          )}
          <button
            onClick={() => onEdit(k)}
            className="text-aurum-text-muted hover:text-aurum-accent transition font-body text-xs tracking-[0.12em] uppercase px-2 py-1 border border-aurum-border hover:border-aurum-accent"
          >
            Edit
          </button>
          <button
            onClick={() => onToggleAktif(k)}
            className="text-aurum-text-muted hover:text-aurum-text transition font-body text-xs tracking-[0.12em] uppercase px-2 py-1 border border-aurum-border"
          >
            {k.aktif ? "Non-aktifkan" : "Aktifkan"}
          </button>
        </div>
      </div>
    </div>
  );
}
