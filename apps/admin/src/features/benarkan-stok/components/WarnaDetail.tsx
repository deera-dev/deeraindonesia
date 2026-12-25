import { fmtTanggalPendek, LOC_LABEL, type WarnaDetailRow } from "../utils";

export default function WarnaDetail({ warna }: { warna: WarnaDetailRow[] | null | undefined }) {
  if (!warna?.length) {
    return (
      <p className="text-xs text-aurum-text-muted/70">
        Belum ada data stok per warna untuk ukuran ini.
      </p>
    );
  }
  return (
    <div
      className="divide-y divide-aurum-border border border-aurum-border"
      data-testid="warna-detail"
    >
      {warna.map((w) => (
        <div key={w.warna} className="px-3 py-2 space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <span className="text-sm font-semibold text-aurum-text">
              {w.belumDibagi ? "Belum dibagi warna" : w.warna}
            </span>
            <span className="text-sm text-aurum-text">
              {w.total !== w.totalBaru ? (
                <>
                  {w.total} → <strong className="text-aurum-text">{w.totalBaru}</strong> pcs
                </>
              ) : (
                <>{w.total} pcs</>
              )}
            </span>
          </div>
          {w.lokasi.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {w.lokasi.map((l) => (
                <span
                  key={l.loc}
                  className={
                    l.berubah ? "text-aurum-warning font-semibold" : "text-aurum-text-muted"
                  }
                >
                  {LOC_LABEL[l.loc]} {l.berubah ? `${l.from} → ${l.to}` : l.from}
                </span>
              ))}
            </div>
          )}
          <p className="text-[11px] text-aurum-text-muted/70">
            Terakhir di-opname/transfer: {fmtTanggalPendek(w.updatedAt)}
          </p>
        </div>
      ))}
    </div>
  );
}
