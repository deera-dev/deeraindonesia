import type { BepFigures } from "../hooks";
import { fmtPcs, fmtRp, LOC_LABEL, MARKET_LOCS } from "../utils";

export default function BepPerLokasi({ bepByLokasi }: Pick<BepFigures, "bepByLokasi">) {
  return (
    <div className="space-y-4 font-body">
      {MARKET_LOCS.map((loc) => {
        const b = bepByLokasi[loc]!;
        const cells: [string, number | null | undefined][] = [
          ["Hari", b.pcsPerHari],
          ["Minggu", b.pcsPerMinggu],
          ["Bulan", b.pcsPerBulan],
          ["Tahun", b.pcsPerTahun],
        ];
        return (
          <div key={loc} data-testid={`bep-${loc}`} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <h3 className="text-base font-bold text-aurum-text">{LOC_LABEL[loc]}</h3>
              <p className="text-aurum-text-muted tabular-nums">
                Ongkos {fmtRp(b.hppPasar.perHari)} per hari
              </p>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {cells.map(([label, val]) => (
                <div key={label} className="rounded-2xl bg-aurum-surface-raised py-1.5">
                  <p className="text-sm text-aurum-text-muted">{label}</p>
                  <p className="text-sm font-bold tabular-nums text-aurum-text">{fmtPcs(val)}</p>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <p className="text-sm text-aurum-text-muted">
        Jumlah pcs yang harus laku supaya balik modal.
      </p>
    </div>
  );
}
