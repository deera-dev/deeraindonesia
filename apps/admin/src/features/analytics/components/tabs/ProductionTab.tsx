import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { PRODUCTION_LOW_SELL_THROUGH_PCT } from "../../constants";
import { useAnalyticsProduction, useTagihanJatuhTempo } from "../../hooks";
import type { TagihanItem } from "../../schema";
import { daysUntil, fmtDate, fmtDecimal, fmtRp, fmtRpShort } from "../../utils";
import { sectionPair, sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import LoadingState from "../shared/LoadingState";
import ProductionBatches from "./ProductionBatches";

const JENIS_LABELS: Record<string, string> = { motif: "Bahan Motif", tambahan: "Bahan Tambahan" };

function JatuhTempoBadge({
  jatuh_tempo,
  status_bayar,
}: Pick<TagihanItem, "jatuh_tempo" | "status_bayar">) {
  if (status_bayar === "lunas") {
    return (
      <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Lunas</span>
    );
  }
  const d = daysUntil(jatuh_tempo);
  if (d < 0) {
    return <span className="text-sm font-semibold text-red-600">Lewat {Math.abs(d)}h</span>;
  }
  if (d <= 30) {
    return <span className="text-sm font-semibold text-amber-600">{d}h lagi</span>;
  }
  return <span className="text-sm text-aurum-text-muted">{d}h lagi</span>;
}

export default function ProductionTab() {
  const isWide = useWideScreen(TABLE_WIDTH);

  const {
    batches,
    ringkasan,
    totalAllTime,
    bahanUsage,
    bahanUsageByJenis,
    dataQuality,
    loading: loadingProduction,
    error: errorProduction,
    refetch: refetchProduction,
  } = useAnalyticsProduction();
  const {
    tagihan,
    loading: loadingTagihan,
    error: errorTagihan,
    refetch: refetchTagihan,
  } = useTagihanJatuhTempo();

  const error = errorProduction || errorTagihan;
  const loading = loadingProduction || loadingTagihan;

  if (error) {
    return (
      <ErrorState
        message="Gagal memuat Ringkasan Produksi."
        onRetry={() => {
          refetchProduction();
          refetchTagihan();
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        {["Ringkasan Produksi", "Batch Produksi", "Pemakaian Bahan", "Tagihan Jatuh Tempo"].map(
          (title) => (
            <section key={title}>
              <h2 className={sectionTitleCls}>{title}</h2>
              <LoadingState variant="list" rows={3} />
            </section>
          ),
        )}
      </div>
    );
  }

  const totalTagihan = tagihan.reduce((s, t) => s + (t.total_harga ?? 0), 0);
  const sellThroughWarn =
    ringkasan.avgSellThroughPct > 0 &&
    ringkasan.avgSellThroughPct < PRODUCTION_LOW_SELL_THROUGH_PCT;

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Ringkasan Produksi</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 xl:[html[data-dock]_&]:grid-cols-3 gap-2 sm:gap-3">
          <KpiCard label="Total Batch" value={ringkasan.totalBatch} sub="batch produksi" />
          <KpiCard label="Total Baju" value={ringkasan.totalBaju} sub="potong diproduksi" accent />
          <KpiCard
            label="Total Modal"
            value={ringkasan.totalModal > 0 ? fmtRpShort(ringkasan.totalModal) : "—"}
            sub={ringkasan.totalModal > 0 ? "seluruh batch periode ini" : "belum ada HPP"}
          />
          <KpiCard
            label="Modal Rata-rata"
            value={ringkasan.hppAvg > 0 ? fmtRp(ringkasan.hppAvg) : "—"}
            sub={ringkasan.hppAvg > 0 ? "per baju" : "belum ada template HPP"}
          />
          <KpiCard
            label="Harga Jual Rata-rata"
            value={ringkasan.hargaJualAvg > 0 ? fmtRp(ringkasan.hargaJualAvg) : "—"}
            sub="harga katalog, per baju"
            accent
          />
          <KpiCard
            label="Rata-rata Terjual"
            value={`${fmtDecimal(ringkasan.avgSellThroughPct, 1)}%`}
            sub="terjual sejak diproduksi"
            hint="Persentase hasil produksi periode ini yang sudah laku terjual."
            warn={sellThroughWarn}
          />
        </div>
        {dataQuality.batchesMissingHpp > 0 && (
          <div className="mt-2 sm:mt-3 border border-amber-500/40 bg-amber-500/10 px-3 py-2.5">
            <p className="text-sm text-amber-600 dark:text-amber-400">
              {dataQuality.batchesMissingHpp} dari {dataQuality.batchesTotal} batch pada periode ini
              belum punya Template HPP maupun modal manual — modal batch tsb tercatat Rp 0 dan TIDAK
              ikut menghitung Modal Rata-rata di atas.
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className={sectionTitleCls}>Batch Produksi</h2>
        {batches.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-5">
            Tidak ada batch produksi pada periode ini.
          </p>
        ) : (
          <>
            <ProductionBatches batches={batches} />
            {ringkasan.totalModal > 0 && (
              <div className="flex justify-between items-center px-3 py-2.5 border border-aurum-accent mt-2">
                <span className="text-sm text-aurum-text-muted">Total Modal Periode Ini</span>
                <span className="font-bold text-aurum-accent">{fmtRp(ringkasan.totalModal)}</span>
              </div>
            )}
          </>
        )}
      </section>

      <div className={`${sectionPair} xl:[html[data-dock]_&]:grid-cols-1`}>
        <details className="group" open={bahanUsage.length > 0}>
          <summary className="cursor-pointer select-none list-none">
            <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
              <span className="inline-block transition-transform group-open:rotate-90">›</span>
              Pemakaian Bahan
            </h2>
          </summary>
          {bahanUsage.length === 0 ? (
            <p className="text-sm text-aurum-text-muted text-center py-5">
              Tidak ada pemakaian bahan pada periode ini.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-2 gap-2 sm:gap-3">
                {bahanUsageByJenis.map((row) => (
                  <KpiCard
                    key={`${row.jenis}-${row.satuan}`}
                    label={JENIS_LABELS[row.jenis] ?? row.jenis}
                    value={`${fmtDecimal(row.jumlah, 2)} ${row.satuan}`}
                    accent={row.jenis === "motif"}
                  />
                ))}
              </div>
              <div className="bg-aurum-surface border border-transparent divide-y divide-aurum-border">
                {bahanUsage.map((r, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-2.5 gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className="text-sm text-aurum-text truncate">{r.nama}</p>
                      <span
                        className={`shrink-0 text-sm px-1.5 py-0.5 border font-bold ${
                          r.jenis === "motif"
                            ? "border-aurum-accent/40 text-aurum-accent bg-aurum-accent/10"
                            : "border-aurum-border text-aurum-text-muted"
                        }`}
                      >
                        {JENIS_LABELS[r.jenis] ?? r.jenis}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-aurum-text shrink-0">
                      {fmtDecimal(r.jumlah, 2)}{" "}
                      <span className="text-aurum-text-muted font-normal">{r.satuan}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </details>

        <div className="space-y-7 sm:space-y-8">
          <details className="group" open={isWide}>
            <summary className="cursor-pointer select-none list-none">
              <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
                <span className="inline-block transition-transform group-open:rotate-90">›</span>
                Total Produksi (Semua Waktu)
              </h2>
            </summary>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <KpiCard label="Total Batch" value={totalAllTime.totalBatch} sub="batch" />
              <KpiCard label="Total Baju" value={totalAllTime.totalBaju} sub="potong" accent />
              <KpiCard
                label="Total Modal"
                value={totalAllTime.totalModal > 0 ? fmtRpShort(totalAllTime.totalModal) : "—"}
                sub={totalAllTime.totalModal > 0 ? "semua batch" : "belum ada HPP"}
              />
            </div>
          </details>

          <section>
            <h2 className={`${sectionTitleCls} flex items-center justify-between`}>
              <span>Tagihan Jatuh Tempo</span>
              {totalTagihan > 0 && (
                <span className="text-amber-600 font-bold text-sm normal-case tracking-normal">
                  {fmtRp(totalTagihan)}
                </span>
              )}
            </h2>
            {tagihan.length === 0 ? (
              <p className="text-sm text-aurum-text-muted text-center py-5">
                Tidak ada tagihan jatuh tempo pada periode ini.
              </p>
            ) : (
              <div className="space-y-2">
                {tagihan.map((t) => (
                  <div
                    key={t.id}
                    className="bg-aurum-surface border border-transparent p-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm text-aurum-text">{t.nama_bahan}</p>
                        <span className="text-sm px-1.5 py-0.5 border border-aurum-border text-aurum-text-muted">
                          {t._type === "pinjam" ? "Pinjam" : "Beli"}
                        </span>
                      </div>
                      {(t.dari_siapa || t.nama_pemberi) && (
                        <p className="text-sm text-aurum-text-muted">
                          dari: {t.dari_siapa ?? t.nama_pemberi}
                        </p>
                      )}
                      <p className="text-sm text-aurum-text-muted mt-0.5">
                        JT: <span className="text-aurum-text">{fmtDate(t.jatuh_tempo)}</span>
                        <span className="ml-2">
                          {Number(t.jumlah)} {t.satuan}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="font-bold text-aurum-accent">{fmtRp(t.total_harga)}</p>
                      <JatuhTempoBadge jatuh_tempo={t.jatuh_tempo} status_bayar={t.status_bayar} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
