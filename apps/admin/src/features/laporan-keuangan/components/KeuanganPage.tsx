import {
  ErrorState,
  PageHeader,
  type Period,
  PeriodPicker,
  periodRange,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import { useKeuanganSales } from "../hooks";
import KeuanganExport from "./KeuanganExport";
import KeuanganReport from "./KeuanganReport";

export default function KeuanganPage() {
  const [period, setPeriod] = useState<Period>(() => periodRange("bulan-ini"));
  const { sales, loading, error, refetch } = useKeuanganSales(period.from, period.to);

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <PageHeader
          title="Keuangan"
          action={<KeuanganExport sales={loading || error ? [] : sales} />}
        />
        <GroupChips />
      </header>
      <div className="max-w-3xl lg:max-w-none md:px-4 xl:px-6">
        <div className="px-4 pt-4">
          <PeriodPicker value={period} onChange={setPeriod} />
        </div>
        {loading ? (
          <p className="text-center text-base text-aurum-text-muted py-16">
            Memuat data keuangan...
          </p>
        ) : error ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={() => refetch()} />
          </div>
        ) : (
          <KeuanganReport sales={sales} />
        )}
      </div>
      <BackToTop />
    </main>
  );
}
