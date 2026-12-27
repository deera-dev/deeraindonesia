import { Button } from "@deera/shared/components/aurum";
import { useNavigate } from "@tanstack/react-router";
import { type ComponentType, useState } from "react";
import AdvancedTab from "../tabs/AdvancedTab";
import CustomersTab from "../tabs/CustomersTab";
import ExecutiveTab from "../tabs/ExecutiveTab";
import ForecastTab from "../tabs/ForecastTab";
import InventoryTab from "../tabs/InventoryTab";
import MarketsTab from "../tabs/MarketsTab";
import OverviewTab from "../tabs/OverviewTab";
import ProductionTab from "../tabs/ProductionTab";
import ProductsTab from "../tabs/ProductsTab";
import TrendsTab from "../tabs/TrendsTab";
import type { KotaSpot } from "./spots";

const TABS: Record<string, ComponentType> = {
  executive: ExecutiveTab,
  advanced: AdvancedTab,
  overview: OverviewTab,
  trends: TrendsTab,
  markets: MarketsTab,
  customers: CustomersTab,
  products: ProductsTab,
  inventory: InventoryTab,
  production: ProductionTab,
  forecast: ForecastTab,
};

export default function KotaDetail({ spot, card }: { spot: KotaSpot; card?: string }) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<string | null>(null);
  const tabActions = spot.actions.filter((a) => a.tab);
  const pageActions = spot.actions.filter((a) => a.to);
  const activeTab = tabActions.find((a) => a.tab === panel)?.tab ?? tabActions[0]?.tab ?? null;
  const Panel = activeTab ? TABS[activeTab] : null;

  return (
    <section className="space-y-4" aria-live="polite">
      <div className={`rounded-[22px] p-4 ${card ?? "bg-aurum-surface"}`}>
        <h2 className="text-lg font-extrabold text-aurum-text break-words">{spot.title}</h2>
        <p className="text-[13px] text-aurum-text-muted mb-3">{spot.meta}</p>
        {spot.fields.length > 0 && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
            {spot.fields.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="text-[13px] text-aurum-text-muted break-words">{label}</p>
                <p className="text-lg font-extrabold text-aurum-text tabular-nums break-words">
                  {value}
                </p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 rounded-[14px] bg-aurum-surface-raised px-3 py-2.5 text-sm font-semibold text-aurum-text">
          {spot.say}
        </p>
        {(pageActions.length > 0 || tabActions.length > 1) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {tabActions.length > 1 &&
              tabActions.map((a) => (
                <Button
                  key={a.label}
                  size="sm"
                  variant={a.tab === activeTab ? "primary" : "outline"}
                  aria-pressed={a.tab === activeTab}
                  onClick={() => setPanel(a.tab ?? null)}
                >
                  {a.label}
                </Button>
              ))}
            {pageActions.map((a) => (
              <Button
                key={a.label}
                size="sm"
                variant="outline"
                onClick={() => navigate({ to: a.to! })}
              >
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </div>
      {Panel && (
        <div key={activeTab} className="animate-fadeIn min-w-0">
          <Panel />
        </div>
      )}
    </section>
  );
}
