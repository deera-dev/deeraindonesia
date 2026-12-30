import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import {
  useAnalyticsFilter,
  useAnalyticsMarkets,
  useBepHarianPasar,
  useMarketsBefore,
  usePiecesWithoutCost,
} from "../../hooks";
import { sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import LoadingState from "../shared/LoadingState";
import MarketTiles from "../shared/MarketTiles";
import MarketBreakEven from "./MarketBreakEven";
import MarketDetailPanel from "./MarketDetailPanel";

export default function MarketsTab() {
  const { markets, loading, error, refetch } = useAnalyticsMarkets();
  const before = useMarketsBefore();
  const bep = useBepHarianPasar();
  const { filter } = useAnalyticsFilter();
  const countWithoutCost = usePiecesWithoutCost();
  const unknownAt = (location: string) => countWithoutCost(filter, location);
  const [openMarket, setOpenMarket] = useState<string | null>(null);

  if (error) {
    return <ErrorState message="Gagal memuat Pasar." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <section>
        <h2 className={sectionTitleCls}>Laku di Mana</h2>
        <LoadingState variant="list" rows={3} />
      </section>
    );
  }

  const withDays = Object.entries(bep).filter(([, b]) => b.hariJualan > 0);
  const usesDefaultCosts = withDays.some(([, b]) => b.pakaiBawaan);

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Laku di Mana</h2>
        <p className="text-sm text-aurum-text-muted -mt-1.5 mb-3">
          Semua tempat selalu kelihatan di sini, filter Pasar di atas nggak dipakai.
          {Object.keys(before).length > 0 &&
            " Naik turunnya dibanding hari sebanyak ini tepat sebelumnya."}
        </p>
        <MarketTiles
          markets={markets}
          before={before}
          unknownAt={unknownAt}
          openMarket={openMarket}
          onOpen={setOpenMarket}
        />
        {openMarket && (
          <section className="mt-4">
            <h2 className={sectionTitleCls}>{getMarketLabel(openMarket)}</h2>
            <MarketDetailPanel key={openMarket} market={openMarket} />
          </section>
        )}
      </section>

      {withDays.length > 0 && (
        <section>
          <h2 className={sectionTitleCls}>Balik Modal per Hari Pasar</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
            {withDays.map(([location, b]) => (
              <MarketBreakEven
                key={location}
                location={location}
                bep={b}
                unknown={unknownAt(location)}
              />
            ))}
          </div>
          {usesDefaultCosts && (
            <p className="text-sm text-aurum-text-muted mt-3">
              Ongkos pasarnya masih pakai angka bawaan, karena biaya lapak dan transport belum
              diatur. Atur di halaman BEP biar angkanya pas.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
