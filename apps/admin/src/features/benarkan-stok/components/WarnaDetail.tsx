import { warnaName } from "../../../shared/warna";
import { fmtTanggalPendek, LOC_LABEL, type WarnaDetailRow } from "../utils";

export default function WarnaDetail({ warna }: { warna: WarnaDetailRow[] | null | undefined }) {
  if (!warna?.length) {
    return (
      <p className="font-body text-sm text-aurum-text-muted">
        Belum ada data stok per warna untuk ukuran ini.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-aurum-border font-body" data-testid="warna-detail">
      {warna.map((w) => (
        <li key={w.warna} className="py-2 flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="block text-[15px] font-bold text-aurum-text">
              {w.belumDibagi ? "Belum dibagi warna" : warnaName(w.warna)}
            </span>
            <span className="flex flex-wrap gap-x-3 text-sm font-semibold tabular-nums">
              {w.lokasi.map((l) => (
                <span
                  key={l.loc}
                  className={l.berubah ? "text-aurum-warning" : "text-aurum-text-muted"}
                >
                  {LOC_LABEL[l.loc]} {l.berubah ? `${l.from} → ${l.to}` : l.from}
                </span>
              ))}
            </span>
            <span className="block text-sm text-aurum-text-muted">
              Terakhir dihitung atau ditransfer: {fmtTanggalPendek(w.updatedAt)}
            </span>
          </span>
          <span className="shrink-0 text-[15px] font-bold tabular-nums text-aurum-text">
            {w.total !== w.totalBaru ? `${w.total} → ${w.totalBaru}` : w.total}
          </span>
        </li>
      ))}
    </ul>
  );
}
