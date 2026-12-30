import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { useAnalyticsMarkets, useBepHarianPasar } from "../../hooks";
import { fmtNumber, fmtRpShort } from "../../utils";
import { sectionTitleCls, statLabelCls, statValueCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import LoadingState from "../shared/LoadingState";
import MarketDetailPanel from "./MarketDetailPanel";

const marketLabel = (location: string) =>
  (LOCATION_LABELS as Record<string, string>)[location] ?? location;

export default function MarketsTab() {
  const { markets, loading, error, refetch } = useAnalyticsMarkets();
  const bep = useBepHarianPasar();
  const isWide = useWideScreen(TABLE_WIDTH);
  const bepBawaan = Object.values(bep).some((b) => b.pakaiBawaan);
  const [expandedLocation, setExpandedLocation] = useState<string | null>(null);

  if (error) {
    return <ErrorState message="Gagal memuat Pasar." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        <section>
          <h2 className={sectionTitleCls}>Ringkasan per Cabang</h2>
          <LoadingState variant="list" rows={3} />
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Ringkasan per Cabang</h2>
        <p className="text-sm text-aurum-text-muted -mt-1.5 mb-1">
          Perbandingan penjualan tiap cabang/lokasi penjualan Anda.
        </p>
        <p className="text-sm text-aurum-text-muted mb-3">
          Filter Pasar pada Global Filter tidak berlaku di halaman ini — seluruh cabang selalu
          ditampilkan.
        </p>

        {markets.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-6">Belum ada data cabang.</p>
        ) : (
          <div className="space-y-2.5 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-3">
            {markets.map((m) => {
              const isExpanded = expandedLocation === m.location;
              const b = bep[m.location];
              return (
                <div
                  key={m.location}
                  className={`bg-aurum-surface border p-3 sm:p-4 lg:rounded-[22px] ${isWide && isExpanded ? "border-aurum-accent" : "border-transparent"}`}
                >
                  <p className="font-semibold text-aurum-text text-sm sm:text-base mb-2 break-words">
                    {marketLabel(m.location)}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="min-w-0">
                      <p className={statLabelCls}>Penjualan</p>
                      <p className={statValueCls}>{fmtRpShort(m.revenue)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className={statLabelCls}>Keuntungan</p>
                      <p className="text-sm sm:text-base font-bold text-aurum-accent mt-1 break-words">
                        {fmtRpShort(m.profit)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className={statLabelCls}>Jumlah Terjual</p>
                      <p className={statValueCls}>{fmtNumber(m.qty)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className={statLabelCls}>Jumlah Pelanggan</p>
                      <p className={statValueCls}>{fmtNumber(m.customer)}</p>
                    </div>
                  </div>

                  {b && b.hariJualan > 0 && (
                    <div className="grid grid-cols-2 gap-2 text-center mt-3 pt-3 border-t border-aurum-border">
                      <div className="min-w-0">
                        <p className={statLabelCls}>BEP per Hari</p>
                        <p className={statValueCls}>{fmtRpShort(b.omsetBep)}</p>
                      </div>
                      <div className="min-w-0">
                        <p className={statLabelCls}>Hari Rugi</p>
                        <p
                          className={`text-sm sm:text-base font-bold mt-1 break-words ${b.hariRugi > 0 ? "text-aurum-danger" : "text-aurum-text"}`}
                        >
                          {fmtNumber(b.hariRugi)} dari {fmtNumber(b.hariJualan)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className={statLabelCls}>Biaya Pasar per Hari</p>
                        <p className={statValueCls}>{fmtRpShort(b.biayaPerHari)}</p>
                      </div>
                      <div className="min-w-0">
                        <p className={statLabelCls}>Laba setelah Biaya</p>
                        <p className={statValueCls}>{fmtRpShort(b.labaBersih)}</p>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => setExpandedLocation(isExpanded ? null : m.location)}
                    aria-expanded={isExpanded}
                    className="w-full mt-3 py-2 lg:rounded-full text-sm border border-aurum-border text-aurum-text-muted hover:text-aurum-text hover:border-aurum-accent transition"
                  >
                    {isExpanded ? "Tutup Detail" : "Lihat Detail"}
                  </button>

                  {isExpanded && !isWide && (
                    <div className="mt-3 pt-3 border-t border-aurum-border">
                      <MarketDetailPanel market={m.location} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {isWide && expandedLocation && (
          <section className="mt-3 rounded-[22px] border border-aurum-accent bg-aurum-surface p-4">
            <h2 className={sectionTitleCls}>{marketLabel(expandedLocation)}</h2>
            <MarketDetailPanel market={expandedLocation} />
          </section>
        )}
        {bepBawaan && (
          <p className="text-sm text-aurum-text-muted mt-3">
            BEP per hari memakai biaya pasar bawaan, karena biaya lapak dan transport belum diatur.
            Atur di halaman BEP supaya angkanya pas.
          </p>
        )}
      </section>
    </div>
  );
}
