import { Button } from "@deera/shared/components/aurum";
import { CircleAlert } from "lucide-react";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import type { Tindakan } from "../hooks";

interface TindakanListProps {
  items: Tindakan[];
  onBukaGajian: (id: string) => void;
  onPettycash: () => void;
}

function teks(t: Tindakan): string {
  if (t.kind === "gajian-draft")
    return `Gajian Sabtu ${fmtTanggalPendek(t.tanggal)} belum dikunci.`;
  return t.saldo < 0 ? `Saldo kas minus ${fmtRp(-t.saldo)}.` : "Saldo kas habis.";
}

export default function TindakanList({ items, onBukaGajian, onPettycash }: TindakanListProps) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-2 lg:col-span-2 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:[&>:only-child]:col-span-2">
      {items.map((t) => (
        <li
          key={t.key}
          className="flex items-center justify-between gap-3 rounded-[22px] bg-aurum-peach text-aurum-on-tile p-4 lg:justify-start lg:gap-5"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CircleAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
            <p className="font-body text-sm font-semibold">{teks(t)}</p>
          </div>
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
              Isi ulang
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
