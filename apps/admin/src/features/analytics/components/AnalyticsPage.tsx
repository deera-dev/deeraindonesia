import { PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import { ANALYTICS_SECTION_GROUPS, DEFAULT_ANALYTICS_SECTION } from "../constants";
import type { QuickActionTarget, SectionTarget } from "../schema";
import GlobalFilterBar from "./GlobalFilterBar";
import { SectionChips, SectionTabs } from "./shared/SectionNav";
import AdvancedTab from "./tabs/AdvancedTab";
import CustomersTab from "./tabs/CustomersTab";
import ExecutiveTab from "./tabs/ExecutiveTab";
import ForecastTab from "./tabs/ForecastTab";
import InventoryTab from "./tabs/InventoryTab";
import MarketsTab from "./tabs/MarketsTab";
import OverviewTab from "./tabs/OverviewTab";
import ProductionTab from "./tabs/ProductionTab";
import ProductsTab from "./tabs/ProductsTab";
import TrendsTab from "./tabs/TrendsTab";

export default function AnalyticsPage() {
  const [target, setTarget] = useState<SectionTarget>({ section: DEFAULT_ANALYTICS_SECTION });
  const [jumps, setJumps] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { setTarget: setPageTarget } = useSearchDialog();
  const activeTab = target.section;
  const nav = {
    groups: ANALYTICS_SECTION_GROUPS,
    activeKey: activeTab,
    onSelect: (section: string) => setTarget({ section }),
  };

  function openTarget(next: QuickActionTarget) {
    if ("page" in next) {
      setPageTarget(next);
      void navigate({ to: next.page });
      return;
    }
    setTarget(next);
    setJumps((n) => n + 1);
  }

  useEffect(() => {
    if (jumps === 0) return;
    const el = (target.focus && document.getElementById(target.focus)) || contentRef.current;
    el?.scrollIntoView?.({ block: "start" });
  }, [jumps, target.focus]);

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <div className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader title="Dasbor" action={<GlobalFilterBar />} />
      </div>
      <GroupChips />
      <div className="sticky top-14 z-20 flow-root bg-aurum-bg">
        <SectionTabs {...nav} />
      </div>

      <div ref={contentRef} className="px-4 pt-1 pb-6 md:px-8 xl:px-10 2xl:px-12 scroll-mt-32">
        <SectionChips {...nav} />
        <div key={activeTab} className="pt-4 animate-fadeIn">
          {activeTab === "executive" && <ExecutiveTab onOpen={openTarget} />}
          {activeTab === "overview" && <OverviewTab />}
          {activeTab === "trends" && <TrendsTab />}
          {activeTab === "products" && <ProductsTab />}
          {activeTab === "inventory" && <InventoryTab focus={target.focus} onOpen={openTarget} />}
          {activeTab === "markets" && <MarketsTab />}
          {activeTab === "customers" && <CustomersTab />}
          {activeTab === "forecast" && <ForecastTab />}
          {activeTab === "advanced" && <AdvancedTab focus={target.focus} />}
          {activeTab === "production" && <ProductionTab />}
        </div>
      </div>

      <BackToTop />
    </main>
  );
}
