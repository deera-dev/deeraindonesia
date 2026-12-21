import { fmtRp } from "../../../shared/lib/format";
import type { RingkasanValues } from "../hooks";
import type { GajianMinggu } from "../schema";

const TIM_LABELS = [
  ["potong", "Tim Potong"],
  ["jahit", "Tim Jahit"],
  ["finishing", "Tim Finishing"],
  ["qa", "Tim QC"],
  ["kreatif", "Tim Kreatif"],
  ["cmt", "CMT Luar"],
] as const;

export default function RingkasanTotals({
  gajian,
  v,
}: {
  gajian: GajianMinggu;
  v: RingkasanValues;
}) {
  const {
    isFinal,
    totals,
    loadingTotals,
    totalGaji,
    pettycash,
    fullTambahan,
    sKasbonDed,
    totalRequest,
  } = v;
  const pettyNominal = isFinal ? (gajian.pettycash ?? 0) : Number(pettycash) || 0;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
      <div className="bg-aurum-surface-raised p-3 rounded-xl">
        <p className="font-body text-[10px] tracking-[0.2em] uppercase text-aurum-text-muted mb-2">
          Total Per Tim
        </p>
        {loadingTotals ? (
          <p className="text-sm text-aurum-text-muted py-2">Memuat...</p>
        ) : (
          <>
            {TIM_LABELS.map(([key, label]) => {
              const val = isFinal ? gajian[`total_${key}` as const] : totals?.[key];
              if (!val) return null;
              return (
                <div key={key} className="flex justify-between text-sm py-0.5">
                  <span className="text-aurum-text-muted">{label}</span>
                  <span className="font-body tabular-nums text-aurum-text">{fmtRp(val)}</span>
                </div>
              );
            })}
            <div className="flex justify-between text-sm font-semibold pt-2 mt-1 border-t border-aurum-border">
              <span className="text-aurum-text">Total Gaji</span>
              <span className="font-body tabular-nums text-aurum-accent">{fmtRp(totalGaji)}</span>
            </div>
          </>
        )}
      </div>

      <div className="bg-aurum-accent-soft border border-aurum-accent p-3 space-y-1 rounded-xl">
        {pettyNominal > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-aurum-text-muted">+ Uang Denny &amp; Wulan Terpakai</span>
            <span className="font-body tabular-nums text-aurum-text">{fmtRp(pettyNominal)}</span>
          </div>
        )}
        {(isFinal ? (gajian.tambahan ?? []) : fullTambahan)
          .filter((t) => Number(t.jumlah) > 0)
          .map((t, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-aurum-text-muted">+ {t.label || "Tambahan"}</span>
              <span className="font-body tabular-nums text-aurum-text">{fmtRp(t.jumlah)}</span>
            </div>
          ))}
        {!isFinal && sKasbonDed > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-aurum-danger">− Potongan Kasbon</span>
            <span className="font-body tabular-nums text-aurum-danger">−{fmtRp(sKasbonDed)}</span>
          </div>
        )}
        {isFinal &&
          (gajian.kasbon_deductions ?? [])
            .filter((k) => Number(k.jumlah) > 0)
            .map((k, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-aurum-danger">− Kasbon {k.nama}</span>
                <span className="font-body tabular-nums text-aurum-danger">−{fmtRp(k.jumlah)}</span>
              </div>
            ))}
        <div className="flex justify-between text-base font-bold pt-1.5 mt-1 border-t border-aurum-accent/40">
          <span className="text-aurum-accent">Total Mingguan</span>
          <span className="font-body tabular-nums text-aurum-accent">{fmtRp(totalRequest)}</span>
        </div>
      </div>
    </div>
  );
}
