import {
  PageHeader,
  type Period,
  PeriodPicker,
  periodRange,
  Tabs,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { useSalesReport } from "../../penjualan";
import LaporanPasar from "../components/LaporanPasar";
import LaporanPembeli from "../components/LaporanPembeli";
import LaporanRingkasan from "../components/LaporanRingkasan";
import LaporanStok from "../components/LaporanStok";
import { useLaporanSubTab } from "../hooks";
import { LAPORAN_TABS, type LaporanSubTab, type LaporanTab } from "../subTabs";

export default function Laporan({
  onOpenPenjualan,
}: {
  location?: string;
  onOpenPenjualan?: () => void;
}) {
  const [period, setPeriod] = useState<Period>(() => periodRange("hari-ini"));
  const { subTab: storedTab, setSubTab: setStoredTab } = useLaporanSubTab();
  const tab: LaporanTab = LAPORAN_TABS.some((t) => t.value === storedTab)
    ? (storedTab as LaporanTab)
    : "ringkasan";
  const navigate = (next: LaporanSubTab) => {
    if (next === "transaksi") onOpenPenjualan?.();
    else setStoredTab(next);
  };

  useSearchTarget("/laporan", ({ tab: nextTab }) => {
    if (nextTab) setStoredTab(nextTab as LaporanTab);
  });

  // The market report is always about today, whatever period the other tabs show.
  const shown = tab === "pasar" ? periodRange("hari-ini") : period;
  const { sales, loading } = useSalesReport(`${shown.from}:${shown.to}`) as {
    sales: LocalSale[];
    loading: boolean;
  };

  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-aurum-bg">
      <PageHeader title="Laporan" />
      <div className="flex-shrink-0">
        <Tabs tabs={LAPORAN_TABS} value={tab} onChange={navigate} label="Jenis laporan" />
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {tab !== "pasar" && (
          <div className="px-4 pb-3">
            <PeriodPicker value={period} onChange={setPeriod} />
          </div>
        )}
        {loading ? (
          <p className="text-center text-base text-aurum-text-muted py-16">Memuat laporan...</p>
        ) : (
          <>
            {tab === "ringkasan" && <LaporanRingkasan sales={sales} onNavigate={navigate} />}
            {tab === "pasar" && <LaporanPasar sales={sales} />}
            {tab === "stok" && <LaporanStok sales={sales} />}
            {tab === "pembeli" && <LaporanPembeli sales={sales} />}
          </>
        )}
      </div>

      <BackToTop scrollEl={scrollRef} threshold={150} />
    </div>
  );
}
