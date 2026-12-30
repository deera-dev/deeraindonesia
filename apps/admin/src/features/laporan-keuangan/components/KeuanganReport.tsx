import { EmptyState } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import type { KeuanganSale } from "../schema";
import { buildDailyData, buildWeeklyData, fmtSigned, summarize, weekStats } from "../utils";
import KeuanganTables from "./KeuanganTables";
import KeuCard from "./KeuCard";

export default function KeuanganReport({ sales }: { sales: KeuanganSale[] }) {
  const { omset, modal, keuntungan, totalDiskon, totalRetur, marginPct, transaksi, returCount } =
    summarize(sales);
  const days = buildDailyData(sales);
  const weeks = buildWeeklyData(sales);
  const showWeekly = weeks.length >= 2;
  const { rataMingguan, bestWeek } = weekStats(weeks);
  const showTables = useWideScreen(TABLE_WIDTH);

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-4 bg-white p-1 rounded lg:bg-transparent lg:p-0">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KeuCard
            label="Omset"
            value={`Rp ${formatHarga(omset)}`}
            sub={`${transaksi} transaksi`}
            color="gold"
          />
          <KeuCard
            label="Keuntungan"
            value={keuntungan !== 0 ? `Rp ${fmtSigned(keuntungan)}` : "—"}
            sub={`Margin ${marginPct}%`}
            color={keuntungan < 0 ? "red" : "green"}
          />
          <KeuCard
            label="Modal (HPP)"
            value={modal > 0 ? `Rp ${formatHarga(modal)}` : "—"}
            sub="total biaya produk"
            color="neutral"
          />
          <KeuCard
            label="Total Diskon"
            value={totalDiskon > 0 ? `Rp ${formatHarga(totalDiskon)}` : "—"}
            sub="udah kepotong dari untung"
            color="neutral"
          />
        </div>

        {totalRetur > 0 && (
          <div className="bg-orange-50 border-2 border-orange-200 px-4 py-3">
            <p className="text-sm text-orange-800 font-semibold">
              ↩ Total Retur: Rp {formatHarga(totalRetur)} ({returCount} transaksi)
            </p>
          </div>
        )}

        {showTables && (
          <KeuanganTables
            days={days}
            weeks={showWeekly ? weeks : null}
            rataMingguan={rataMingguan}
            bestWeek={bestWeek}
          />
        )}
        {showWeekly && !showTables && (
          <div className="bg-aurum-surface border-2 border-aurum-accent/40">
            <div className="px-4 py-3 border-b border-aurum-border bg-aurum-accent-soft">
              <p className="text-sm text-aurum-accent font-semibold">Ringkasan Mingguan</p>
            </div>
            <div className="grid grid-cols-2 divide-x divide-aurum-border border-b border-aurum-border">
              <div className="px-4 py-3 text-center">
                <p className="text-xs text-aurum-text-muted mb-1">Rata-rata/Minggu</p>
                <p className="font-body text-lg text-aurum-accent">{fmtSigned(rataMingguan)}</p>
              </div>
              <div className="px-4 py-3 text-center">
                <p className="text-xs text-aurum-text-muted mb-1">Minggu Terbaik</p>
                <p
                  className={`font-body text-lg ${
                    bestWeek && bestWeek.omset < 0 ? "text-aurum-danger" : "text-aurum-success"
                  }`}
                >
                  {bestWeek ? fmtSigned(bestWeek.omset) : "—"}
                </p>
              </div>
            </div>
            <div className="divide-y divide-aurum-border">
              {weeks.map((w) => {
                const omsetNeg = w.omset < 0;
                const untungNeg = w.keuntungan < 0;
                return (
                  <div key={w.key} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-aurum-text">{w.label}</p>
                      <p className="text-xs text-aurum-text-muted">{w.count} transaksi</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-base font-bold font-body ${
                          omsetNeg ? "text-aurum-danger" : "text-aurum-accent"
                        }`}
                      >
                        {fmtSigned(w.omset)}
                      </p>
                      {w.keuntungan !== 0 && (
                        <p
                          className={`text-xs ${untungNeg ? "text-aurum-danger" : "text-aurum-success"}`}
                        >
                          {untungNeg ? "" : "+"}
                          {fmtSigned(w.keuntungan)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {days.length > 0 && !showTables && (
          <div className="bg-aurum-surface border border-transparent">
            <div className="px-4 py-3 border-b border-aurum-border">
              <p className="text-sm text-aurum-text-muted font-semibold">Omset per Hari</p>
            </div>
            <div className="divide-y divide-aurum-border">
              {days.map(([date, data]) => {
                const label = new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                });
                const omsetNeg = data.omset < 0;
                const untungNeg = data.keuntungan < 0;
                return (
                  <div key={date} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-base font-semibold text-aurum-text">{label}</p>
                      <p className="text-sm text-aurum-text-muted">{data.count} transaksi</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-lg font-bold font-body ${
                          omsetNeg ? "text-aurum-danger" : "text-aurum-accent"
                        }`}
                      >
                        {fmtSigned(data.omset)}
                      </p>
                      {data.keuntungan !== 0 && (
                        <p
                          className={`text-sm font-medium ${
                            untungNeg ? "text-aurum-danger" : "text-aurum-success"
                          }`}
                        >
                          {untungNeg ? "" : "+"}
                          {fmtSigned(data.keuntungan)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {days.length === 0 && (
        <EmptyState message="Belum ada penjualan di periode ini. Coba pilih periode lain." />
      )}
    </div>
  );
}
