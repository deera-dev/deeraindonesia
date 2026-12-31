import { Modal } from "@deera/shared/components/aurum";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { changeText, money } from "../../../../shared/components/charts/format";
import { useCodeReport } from "../../hooks";
import { rangeText } from "../../periods";
import { fmtNumber, fmtRp } from "../../utils";
import ErrorState from "./ErrorState";
import LoadingState from "./LoadingState";
import MarketTiles from "./MarketTiles";
import SheetFacts from "./SheetFacts";

/** What one code did in the period on screen, opened from any list of codes. */
export default function CodeDetail({
  kode,
  market,
  onClose,
}: {
  kode: string | null;
  market?: string | null;
  onClose: () => void;
}) {
  const report = useCodeReport(kode, market);
  const { kpi, range, location, piecesWithoutCost } = report;
  const change = kpi ? changeText(kpi.totalRevenue, report.revenueBefore) : null;
  const isProfitKnown = !!kpi && piecesWithoutCost < Math.max(1, kpi.totalQty);
  const isLoss = !!kpi && kpi.totalProfit < 0;

  return (
    <Modal
      open={kode !== null}
      dock
      closeOnBack
      title={kode ?? ""}
      subtitle={
        range &&
        `${rangeText(range)}${location ? `, ${getMarketLabel(location)}` : ", semua tempat"}`
      }
      onClose={onClose}
    >
      {report.error ? (
        <ErrorState message="Gagal memuat rincian kode ini." onRetry={report.refetch} />
      ) : report.loading || !kpi ? (
        <LoadingState variant="kpi" />
      ) : (
        <div className="space-y-4">
          <SheetFacts
            facts={[
              { label: "Laku", value: money(kpi.totalRevenue), sub: change },
              {
                label: isLoss ? "Rugi" : "Untung",
                value: isProfitKnown ? money(Math.abs(kpi.totalProfit)) : "Belum ketahuan",
              },
              { label: "Jumlah", value: `${fmtNumber(kpi.totalQty)} pcs` },
              {
                label: "Harga rata-rata",
                value: kpi.totalQty > 0 ? fmtRp(kpi.totalRevenue / kpi.totalQty) : "-",
              },
            ]}
          />
          {change && (
            <p className="text-sm text-aurum-text-muted">
              Naik turunnya dibanding hari sebanyak ini tepat sebelumnya.
            </p>
          )}
          {piecesWithoutCost > 0 && (
            <p className="text-sm text-aurum-text-muted">
              {fmtNumber(piecesWithoutCost)} pcs belum ada HPP-nya, jadi untungnya belum pas.
            </p>
          )}
          {!location && report.markets.length > 0 && (
            <section>
              <h3 className="mb-2 text-base font-bold text-aurum-text">Lakunya di mana</h3>
              <MarketTiles markets={report.markets} onSurface />
            </section>
          )}
        </div>
      )}
    </Modal>
  );
}
