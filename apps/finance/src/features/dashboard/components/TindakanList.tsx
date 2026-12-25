import { Button } from "@deera/shared/components/aurum";
import { CircleAlert, CircleCheck } from "lucide-react";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import type { Tindakan } from "../hooks";

interface TindakanListProps {
  items: Tindakan[];
  onBuatGajian: () => void;
  onBukaGajian: (id: string) => void;
  onPettycash: () => void;
}

function teks(t: Tindakan): string {
  if (t.kind === "gajian-baru") return `Gajian Sabtu ${fmtTanggalPendek(t.tanggal)} belum dibuat.`;
  if (t.kind === "gajian-draft")
    return `Gajian Sabtu ${fmtTanggalPendek(t.tanggal)} belum dikunci.`;
  return t.saldo < 0 ? `Saldo Petty Cash minus ${fmtRp(-t.saldo)}.` : "Saldo Petty Cash habis.";
}

export default function TindakanList({
  items,
  onBuatGajian,
  onBukaGajian,
  onPettycash,
}: TindakanListProps) {
  if (items.length === 0) {
    return (
      <div className="flex items-center gap-2 bg-aurum-surface border border-aurum-border p-4">
        <CircleCheck className="w-5 h-5 text-aurum-success shrink-0" aria-hidden="true" />
        <p className="font-body text-sm text-aurum-text">
          Tidak ada yang perlu dikerjakan sekarang.
        </p>
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((t) => (
        <li
          key={t.key}
          className="flex items-center justify-between gap-3 bg-aurum-surface border border-aurum-warning/40 p-4"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CircleAlert className="w-5 h-5 text-aurum-warning shrink-0" aria-hidden="true" />
            <p className="font-body text-sm text-aurum-text">{teks(t)}</p>
          </div>
          {t.kind === "gajian-baru" && (
            <Button size="sm" className="whitespace-nowrap" onClick={onBuatGajian}>
              Buat
            </Button>
          )}
          {t.kind === "gajian-draft" && (
            <Button
              size="sm"
              variant="outline"
              className="whitespace-nowrap"
              onClick={() => onBukaGajian(t.gajianId)}
            >
              Buka
            </Button>
          )}
          {t.kind === "pettycash-habis" && (
            <Button size="sm" variant="outline" className="whitespace-nowrap" onClick={onPettycash}>
              Isi Ulang
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
