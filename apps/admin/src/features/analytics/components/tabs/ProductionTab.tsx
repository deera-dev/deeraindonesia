import { type ReactNode, useState } from "react";
import { PRODUCTION_LOW_SELL_THROUGH_PCT } from "../../constants";
import { useAnalyticsProduction, useTagihanJatuhTempo } from "../../hooks";
import type { TagihanItem } from "../../schema";
import { daysUntil, fmtDate, fmtDecimal, fmtRp, fmtRpShort } from "../../utils";
import { sectionTitleCls, subTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import LoadingState from "../shared/LoadingState";

const JENIS_LABELS: Record<string, string> = { motif: "Bahan Motif", tambahan: "Bahan Tambahan" };

function SectionDescription({ children }: { children: ReactNode }) {
  return <p className="text-xs text-aurum-text-muted -mt-1.5 mb-3">{children}</p>;
}

function JatuhTempoBadge({
  jatuh_tempo,
  status_bayar,
}: Pick<TagihanItem, "jatuh_tempo" | "status_bayar">) {
  if (status_bayar === "lunas") {
    return (
      <span className="text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">
        Lunas
      </span>
    );
  }
  const d = daysUntil(jatuh_tempo);
  if (d < 0) {
    return (
      <span className="text-[10px] font-semibold uppercase text-red-600">Lewat {Math.abs(d)}h</span>
    );
  }
  if (d <= 30) {
    return <span className="text-[10px] font-semibold uppercase text-amber-600">{d}h lagi</span>;
  }
  return <span className="text-[10px] text-aurum-text-muted">{d}h lagi</span>;
}

export default function ProductionTab() {
  const [expandedBatch, setExpandedBatch] = useState<string | null>(null);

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
        <SectionDescription>
          Biaya dan hasil produksi pada periode yang dipilih di filter atas.
        </SectionDescription>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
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
            label="Sell-Through Rata-rata"
            value={`${fmtDecimal(ringkasan.avgSellThroughPct, 1)}%`}
            sub="terjual sejak diproduksi"
            hint="Persentase hasil produksi periode ini yang sudah laku terjual."
            warn={sellThroughWarn}
          />
        </div>
        {dataQuality.batchesMissingHpp > 0 && (
          <div className="mt-2 sm:mt-3 border border-amber-500/40 bg-amber-500/10 px-3 py-2.5">
            <p className="text-xs text-amber-600 dark:text-amber-400">
              {dataQuality.batchesMissingHpp} dari {dataQuality.batchesTotal} batch pada periode ini
              belum punya Template HPP maupun modal manual — modal batch tsb tercatat Rp 0 dan TIDAK
              ikut menghitung Modal Rata-rata di atas.
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className={sectionTitleCls}>Batch Produksi</h2>
        <SectionDescription>
          Rincian per batch — ketuk untuk lihat komponen biaya dan performa penjualan.
        </SectionDescription>
        {batches.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-5">
            Tidak ada batch produksi pada periode ini.
          </p>
        ) : (
          <>
            <div className="space-y-2">
              {batches.map((b) => {
                const isOpen = expandedBatch === b.id;
                const lowSellThrough =
                  b.sellThroughPct > 0 && b.sellThroughPct < PRODUCTION_LOW_SELL_THROUGH_PCT;
                return (
                  <div key={b.id} className="bg-aurum-surface border border-aurum-border">
                    <div
                      className="p-3 flex items-center justify-between gap-3 cursor-pointer"
                      onClick={() => setExpandedBatch(isOpen ? null : b.id)}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-aurum-text">{b.kodeProduk}</p>
                        <p className="text-xs text-aurum-text-muted">
                          {b.batchNo} · {fmtDate(b.tanggalProduksi)} · {b.totalKain} baju
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {b.hppPerItem > 0 ? (
                          <>
                            <p className="text-sm font-semibold text-aurum-accent">
                              {fmtRp(b.hppPerItem)}
                              <span className="text-[10px] font-normal text-aurum-text-muted">
                                /baju
                              </span>
                            </p>
                            <p
                              className={`text-[10px] ${lowSellThrough ? "text-amber-600" : "text-aurum-text-muted"}`}
                            >
                              {fmtDecimal(b.sellThroughPct, 1)}% terjual
                            </p>
                          </>
                        ) : (
                          <p className="text-xs text-aurum-text-muted">belum ada HPP</p>
                        )}
                      </div>
                      <span className="text-aurum-text-muted text-xs ml-1">
                        {isOpen ? "▴" : "▾"}
                      </span>
                    </div>
                    {isOpen && (
                      <div className="border-t border-aurum-border px-3 py-3 space-y-3">
                        <div>
                          <h3 className={subTitleCls}>Komponen Biaya</h3>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                            <div className="bg-aurum-bg px-2 py-1.5">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Bahan
                              </p>
                              <p className="font-semibold text-aurum-text">
                                {fmtRp(b.costBreakdown.bahan)}
                              </p>
                            </div>
                            <div className="bg-aurum-bg px-2 py-1.5">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Jahit
                              </p>
                              <p className="font-semibold text-aurum-text">
                                {fmtRp(b.costBreakdown.jahit)}
                              </p>
                            </div>
                            <div className="bg-aurum-bg px-2 py-1.5">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Bordir
                              </p>
                              <p className="font-semibold text-aurum-text">
                                {fmtRp(b.costBreakdown.bordir)}
                              </p>
                            </div>
                            <div className="bg-aurum-bg px-2 py-1.5">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Studio
                              </p>
                              <p className="font-semibold text-aurum-text">
                                {fmtRp(b.costBreakdown.studio)}
                              </p>
                            </div>
                            <div className="bg-aurum-bg px-2 py-1.5">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Lainnya
                              </p>
                              <p className="font-semibold text-aurum-text">
                                {fmtRp(b.costBreakdown.lainnya)}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h3 className={subTitleCls}>Performa Penjualan</h3>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-aurum-bg px-2 py-1.5">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Terjual Sejak Produksi
                              </p>
                              <p className="font-semibold text-aurum-text">
                                {b.unitsSoldSinceProduksi} pcs
                              </p>
                            </div>
                            <div className="bg-aurum-bg px-2 py-1.5">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Harga Jual Realisasi
                              </p>
                              <p className="font-semibold text-aurum-text">
                                {b.avgHargaJualRealized > 0 ? fmtRp(b.avgHargaJualRealized) : "—"}
                              </p>
                            </div>
                            <div className="bg-aurum-bg px-2 py-1.5 col-span-2">
                              <p className="text-aurum-text-muted uppercase text-[10px] tracking-wide">
                                Keuntungan Realisasi / Baju
                              </p>
                              <p
                                className={`font-semibold ${b.marginRealizedPerItem < 0 ? "text-red-500" : "text-aurum-accent"}`}
                              >
                                {b.unitsSoldSinceProduksi > 0
                                  ? fmtRp(b.marginRealizedPerItem)
                                  : "Belum ada penjualan"}
                              </p>
                            </div>
                          </div>
                        </div>
                        {b.modal > 0 && (
                          <div className="flex justify-between items-center px-3 py-2 border border-aurum-accent">
                            <span className="text-[10px] font-editorial tracking-[0.15em] uppercase text-aurum-text-muted">
                              Modal Batch Ini
                            </span>
                            <span className="font-bold text-sm text-aurum-accent">
                              {fmtRp(b.modal)}
                            </span>
                          </div>
                        )}
                        {b.catatan && (
                          <p className="text-xs text-aurum-text-muted italic">{b.catatan}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {ringkasan.totalModal > 0 && (
              <div className="flex justify-between items-center px-3 py-2.5 border border-aurum-accent mt-2">
                <span className="text-xs font-editorial tracking-[0.15em] uppercase text-aurum-text-muted">
                  Total Modal Periode Ini
                </span>
                <span className="font-bold text-aurum-accent">{fmtRp(ringkasan.totalModal)}</span>
              </div>
            )}
          </>
        )}
      </section>

      <details className="group" open={bahanUsage.length > 0}>
        <summary className="cursor-pointer select-none list-none">
          <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
            <span className="inline-block transition-transform group-open:rotate-90">›</span>
            Pemakaian Bahan
          </h2>
        </summary>
        <SectionDescription>
          Total kain yang dipakai pada periode ini, dipecah bahan motif (kain utama bercorak) dan
          bahan tambahan (pelapis/kombinasi).
        </SectionDescription>
        {bahanUsage.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-5">
            Tidak ada pemakaian bahan pada periode ini.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
              {bahanUsageByJenis.map((row) => (
                <KpiCard
                  key={`${row.jenis}-${row.satuan}`}
                  label={JENIS_LABELS[row.jenis] ?? row.jenis}
                  value={`${fmtDecimal(row.jumlah, 2)} ${row.satuan}`}
                  accent={row.jenis === "motif"}
                />
              ))}
            </div>
            <div className="bg-aurum-surface border border-aurum-border divide-y divide-aurum-border">
              {bahanUsage.map((r, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-2.5 gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <p className="text-sm text-aurum-text truncate">{r.nama}</p>
                    <span
                      className={`shrink-0 text-[10px] px-1.5 py-0.5 border uppercase font-bold tracking-wide ${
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

      <details className="group">
        <summary className="cursor-pointer select-none list-none">
          <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
            <span className="inline-block transition-transform group-open:rotate-90">›</span>
            Total Produksi (Semua Waktu)
          </h2>
        </summary>
        <SectionDescription>
          Akumulasi seluruh batch produksi sejak awal — TIDAK mengikuti filter tanggal di atas.
        </SectionDescription>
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
        <SectionDescription>
          Utang bahan (beli/pinjam) yang jatuh tempo pada periode filter di atas.
        </SectionDescription>
        {tagihan.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-5">
            Tidak ada tagihan jatuh tempo pada periode ini.
          </p>
        ) : (
          <div className="space-y-2">
            {tagihan.map((t) => (
              <div
                key={t.id}
                className="bg-aurum-surface border border-aurum-border p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm text-aurum-text">{t.nama_bahan}</p>
                    <span className="text-[10px] px-1.5 py-0.5 border border-aurum-border text-aurum-text-muted uppercase">
                      {t._type === "pinjam" ? "Pinjam" : "Beli"}
                    </span>
                  </div>
                  {(t.dari_siapa || t.nama_pemberi) && (
                    <p className="text-xs text-aurum-text-muted">
                      dari: {t.dari_siapa ?? t.nama_pemberi}
                    </p>
                  )}
                  <p className="text-xs text-aurum-text-muted mt-0.5">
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
  );
}
