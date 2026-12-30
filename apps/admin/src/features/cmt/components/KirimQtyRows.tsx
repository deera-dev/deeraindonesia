import { NumberStepper, PhotoThumb } from "@deera/shared/components/aurum";
import type { CmtJahitKirimRow } from "../schema";
import { groupRowsByKode, namaWarna } from "../utils";

/** Quantities of one shipment, per code, with minus and plus on every color. */
export default function KirimQtyRows({
  rows,
  qty,
  photoOf,
  onChange,
}: {
  rows: CmtJahitKirimRow[];
  qty: Record<string, string>;
  photoOf: (kode: string) => string | null | undefined;
  onChange: (id: string, value: string) => void;
}) {
  return (
    <div className="space-y-4">
      {groupRowsByKode(rows).map((g) => (
        <section key={g.kode} aria-label={g.kode}>
          <div className="flex items-center gap-3 mb-1 font-body">
            <PhotoThumb photo={photoOf(g.kode)} compact />
            <h3 className="flex-1 text-base font-extrabold tabular-nums">{g.kode}</h3>
            <span className="text-sm font-semibold text-aurum-text-muted">
              dikirim {g.totalQty}
            </span>
          </div>
          <ul className="divide-y divide-aurum-border lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-x-8">
            {g.rows.map((r) => (
              <li key={r.id} className="flex items-center gap-2 py-1">
                <span className="flex-1 min-w-0 font-body">
                  <span className="block text-[15px] font-bold break-words">
                    {namaWarna(r.warna)}
                  </span>
                  <span className="block text-sm text-aurum-text-muted">{r.size}</span>
                </span>
                <NumberStepper
                  label={`${g.kode} ${namaWarna(r.warna)} ${r.size}`}
                  value={qty[r.id] === "" ? null : Number(qty[r.id])}
                  changed={Number(qty[r.id]) !== Number(r.qty)}
                  onChange={(n) => onChange(r.id, n === null ? "" : String(n))}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
