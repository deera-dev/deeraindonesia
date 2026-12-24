import { useCycleCountDueList } from "../hooks";
import type { CycleCountKategori } from "../schema";
import { CYCLE_COUNT_FREQUENCY_DAYS } from "../utils";

const KATEGORI_BADGE: Record<CycleCountKategori, string> = {
  A: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/30 ",
  B: "text-aurum-warning bg-aurum-warning-soft border-aurum-warning/30 ",
  C: "text-aurum-text-muted bg-aurum-surface-raised border-aurum-border",
};

interface JadwalTabProps {
  products: Array<{ kode: string; nama?: string | null }>;
  loc: string;
  onPilihKode: (kode: string) => void;
}

export default function JadwalTab({ products, loc, onPilihKode }: JadwalTabProps) {
  const { dueList, loading } = useCycleCountDueList({ products, loc });

  if (loading)
    return <p className="text-center text-sm text-aurum-text-muted py-12">Memuat jadwal...</p>;

  if (dueList.length === 0) {
    return (
      <p className="text-center text-sm text-aurum-text-muted/70 py-12">
        Tidak ada kode yang jatuh tempo dihitung ulang di lokasi ini. 🎉
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-aurum-text-muted">
        Kode diurutkan dari yang paling lama belum dihitung. Kategori A (laris) jatuh tempo tiap{" "}
        {CYCLE_COUNT_FREQUENCY_DAYS.A} hari, B tiap {CYCLE_COUNT_FREQUENCY_DAYS.B} hari, C tiap{" "}
        {CYCLE_COUNT_FREQUENCY_DAYS.C} hari.
      </p>
      <ul className="space-y-2 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 lg:gap-3">
        {dueList.map((d) => (
          <li key={d.kode}>
            <button
              type="button"
              onClick={() => onPilihKode(d.kode)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-aurum-surface border border-aurum-border text-left hover:border-aurum-accent transition"
            >
              <div className="min-w-0">
                <p className="font-mono text-sm font-bold text-aurum-text">{d.kode}</p>
                <p className="text-xs text-aurum-text-muted truncate">{d.nama}</p>
                <p className="text-[11px] text-aurum-text-muted/70 mt-0.5">
                  {d.lastCheckedAt
                    ? `Terakhir dihitung ${d.umur} hari lalu`
                    : "Belum pernah dihitung (cycle count)"}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <span
                  className={`inline-block px-2 py-0.5 text-[11px] font-semibold border ${KATEGORI_BADGE[d.kategori]}`}
                >
                  Kategori {d.kategori}
                </span>
                <p className="text-[11px] text-aurum-danger font-bold mt-1">
                  {d.overdueBy === Infinity ? "belum pernah" : `telat ${d.overdueBy} hari`}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
