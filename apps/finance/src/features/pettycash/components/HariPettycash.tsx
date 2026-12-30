import { GroupLabel } from "@deera/shared/components/aurum";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import type { Pettycash } from "../schema";
import { type HariPettycash as Hari, labelHari } from "../utils";

export const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${fmtRp(Math.abs(n))}`;

interface HariPettycashProps {
  hari: Hari<Pettycash>;
  today: string;
  onOpen: (r: Pettycash) => void;
}

/** One day of entries with its total. */
export default function HariPettycash({ hari, today, onOpen }: HariPettycashProps) {
  return (
    <section>
      <GroupLabel aside={signed(hari.net)}>{labelHari(hari.tanggal, today)}</GroupLabel>
      <ul className="rounded-[22px] bg-aurum-surface px-4 divide-y divide-aurum-border">
        {hari.rows.map((r) => {
          const isIsi = r.jenis === "isi";
          const title = r.keterangan || r.kategori;
          return (
            <li key={r.id} data-record={r.id}>
              <button
                type="button"
                onClick={() => onOpen(r)}
                aria-label={`Ubah ${title}, ${fmtRp(r.jumlah)}`}
                className="w-full min-h-14 py-2 flex items-center gap-3 text-left font-body"
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-base font-bold leading-snug text-aurum-text break-words">
                    {title}
                  </span>
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-sm font-semibold text-aurum-text-muted">
                      {isIsi ? "Isi saldo" : r.kategori}
                    </span>
                    <span className={linkCls}>Ubah</span>
                  </span>
                </span>
                <span
                  className={`shrink-0 text-base font-extrabold tabular-nums ${isIsi ? "text-aurum-success" : "text-aurum-text"}`}
                >
                  {signed(isIsi ? r.jumlah : -r.jumlah)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
