import {
  PageHeader,
  type Period,
  PeriodPicker,
  periodRange,
  Tabs,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { useSalesReport } from "../../penjualan";
import LaporanBep from "../components/LaporanBep";
import LaporanKeuangan from "../components/LaporanKeuangan";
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
  const tab: LaporanTab = storedTab === "transaksi" ? "ringkasan" : storedTab;
  const navigate = (next: LaporanSubTab) => {
    if (next === "transaksi") onOpenPenjualan?.();
    else setStoredTab(next);
  };

  const { sales, loading } = useSalesReport(`${period.from}:${period.to}`) as {
    sales: LocalSale[];
    loading: boolean;
  };

  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-aurum-bg">
      <PageHeader title="Laporan" />
      <div className="overflow-x-auto flex-shrink-0">
        <div className="min-w-[480px]">
          <Tabs tabs={LAPORAN_TABS} value={tab} onChange={navigate} label="Jenis laporan" />
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {tab !== "bep" && (
          <div className="px-4 py-3 border-b border-aurum-border bg-aurum-surface">
            <PeriodPicker value={period} onChange={setPeriod} />
          </div>
        )}
        {tab === "bep" ? (
          <LaporanBep />
        ) : loading ? (
          <p className="text-center text-base text-aurum-text-muted py-16">Memuat laporan...</p>
        ) : (
          <>
            {tab === "ringkasan" && <LaporanRingkasan sales={sales} onNavigate={navigate} />}
            {tab === "pasar" && <LaporanPasar sales={sales} />}
            {tab === "stok" && <LaporanStok sales={sales} />}
            {tab === "pembeli" && <LaporanPembeli sales={sales} />}
            {tab === "keuangan" && <LaporanKeuangan sales={sales} />}
          </>
        )}
      </div>

      <BackToTop scrollEl={scrollRef} threshold={150} />
    </div>
  );
}
