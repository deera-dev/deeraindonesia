import BackToTop from "@deera/shared/components/BackToTop";
import { useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { localDateStr } from "../../../shared/lib/localDate";
import { useSalesReport } from "../../penjualan";
import FilterBar from "../components/FilterBar";
import LaporanBep from "../components/LaporanBep";
import LaporanKeuangan from "../components/LaporanKeuangan";
import LaporanPasar from "../components/LaporanPasar";
import LaporanPembeli from "../components/LaporanPembeli";
import LaporanRingkasan from "../components/LaporanRingkasan";
import LaporanStok from "../components/LaporanStok";
import SubTabDropdown from "../components/SubTabDropdown";
import { useLaporanSubTab } from "../hooks";
import type { LaporanSubTab } from "../subTabs";

export default function Laporan({
  onOpenPenjualan,
}: {
  location?: string;
  onOpenPenjualan?: () => void;
}) {
  const today = localDateStr();

  const [filter, setFilter] = useState("today");
  const [customDate, setCustomDate] = useState(today);
  const [rangeFrom, setRangeFrom] = useState(today);
  const [rangeTo, setRangeTo] = useState(today);
  const { subTab: storedTab, setSubTab: setStoredTab } = useLaporanSubTab();
  const subTab: LaporanSubTab = storedTab === "transaksi" ? "ringkasan" : storedTab;
  const setSubTab = (next: LaporanSubTab) => {
    if (next === "transaksi" && onOpenPenjualan) onOpenPenjualan();
    else setStoredTab(next);
  };

  const activeFilter = (() => {
    if (filter === "custom") return customDate;
    if (filter === "range") return `${rangeFrom}:${rangeTo}`;
    return filter;
  })();

  const { sales, loading } = useSalesReport(activeFilter) as {
    sales: LocalSale[];
    loading: boolean;
  };

  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-aurum-bg">
      <div className="flex items-start flex-shrink-0 bg-aurum-surface border-b border-aurum-border px-1.5">
        <div
          data-testid="laporan-filter-col"
          className="flex-1 min-w-0 [&>div]:!border-b-0 [&>div]:!px-1.5 [&>div]:!pt-3 [&>div]:!pb-3"
        >
          <FilterBar
            filter={filter}
            customDate={customDate}
            rangeFrom={rangeFrom}
            rangeTo={rangeTo}
            onFilter={setFilter}
            onDateChange={(date) => {
              setCustomDate(date);
              setFilter("custom");
            }}
            onRangeChange={(from, to) => {
              setRangeFrom(from);
              setRangeTo(to);
              setFilter("range");
            }}
          />
        </div>
        <div
          data-testid="laporan-subtab-col"
          className="flex-1 min-w-0 [&>div]:!border-b-0 [&>div]:!px-1.5 [&>div]:!pt-3 [&>div]:!pb-3"
        >
          <SubTabDropdown subTab={subTab} setSubTab={setSubTab} />
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {loading ? (
          <p className="text-center text-base text-aurum-text-muted py-16 tracking-[0.1em]">
            Memuat laporan...
          </p>
        ) : (
          <>
            {subTab === "ringkasan" && <LaporanRingkasan sales={sales} onNavigate={setSubTab} />}
            {subTab === "keuangan" && <LaporanKeuangan sales={sales} />}
            {subTab === "stok" && <LaporanStok sales={sales} />}
            {subTab === "pembeli" && <LaporanPembeli sales={sales} />}
            {subTab === "pasar" && <LaporanPasar sales={sales} />}
            {subTab === "bep" && <LaporanBep />}
          </>
        )}
      </div>

      <BackToTop scrollEl={scrollRef} threshold={150} />
    </div>
  );
}
