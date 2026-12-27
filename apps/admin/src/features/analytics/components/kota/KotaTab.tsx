import { Button } from "@deera/shared/components/aurum";
import { useNavigate } from "@tanstack/react-router";
import { type ComponentType, lazy, Suspense, useMemo, useState } from "react";
import { useKota3d, useKotaData } from "../../hooks";
import { fmtNumber, fmtRpShort } from "../../utils";
import ErrorState from "../shared/ErrorState";
import LoadingState from "../shared/LoadingState";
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
import KotaList from "./KotaList";
import { areaOf, kotaSpots } from "./spots";
import { hasWebGL } from "./webgl";

const KotaScene = lazy(() => import("./KotaScene"));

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

const TILES = ["bg-aurum-lime", "bg-aurum-sky", "bg-aurum-peach", "bg-aurum-lilac"];

export default function KotaTab() {
  const { data, insights, loading, error, refetch } = useKotaData();
  const { enabled, paused, setEnabled, setPaused } = useKota3d();
  const navigate = useNavigate();
  const spots = useMemo(() => kotaSpots(data), [data]);
  const [selected, setSelected] = useState<string | null>(null);
  const [panel, setPanel] = useState<string | null>(null);
  const [webgl] = useState(hasWebGL);
  const show3d = enabled && webgl;
  const spot = spots.find((s) => s.key === selected) ?? null;
  const tabActions = spot?.actions.filter((a) => a.tab) ?? [];
  const pageActions = spot?.actions.filter((a) => a.to) ?? [];
  const activeTab = tabActions.find((a) => a.tab === panel)?.tab ?? tabActions[0]?.tab ?? null;
  const Panel = activeTab ? TABS[activeTab] : null;

  const select = (key: string | null) => {
    setSelected(key);
    setPanel(null);
  };

  if (error) return <ErrorState message="Gagal memuat Kota Deera." onRetry={refetch} />;

  const kpis: [string, string][] = [
    [fmtRpShort(data.kpi.totalRevenue), "Omset"],
    [fmtRpShort(data.kpi.totalProfit), "Laba kotor"],
    [`${fmtNumber(data.kpi.totalQty)} pcs`, "Terjual"],
    [fmtNumber(data.kpi.totalCustomer), "Pembeli"],
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-aurum-text-muted min-w-0">
          Sentuh bangunan untuk membuka laporannya.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Tampilan 3D"
          onClick={() => setEnabled(!enabled)}
          className="flex-shrink-0 flex items-center gap-2 rounded-full bg-aurum-surface pl-3.5 pr-1.5 min-h-11 text-sm font-bold text-aurum-text"
        >
          3D
          <span
            className={`relative w-11 h-7 rounded-full transition-colors ${enabled ? "bg-aurum-accent" : "bg-aurum-surface-raised"}`}
          >
            <span
              className={`absolute top-[3px] left-[3px] w-[22px] h-[22px] rounded-full transition-transform ${
                enabled ? "translate-x-4 bg-aurum-surface" : "bg-aurum-text-muted"
              }`}
            />
          </span>
        </button>
      </div>

      {loading ? (
        <LoadingState variant="kpi" />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {kpis.map(([value, label], i) => (
            <div
              key={label}
              className={`${TILES[i]} text-aurum-on-tile rounded-[22px] p-3.5 min-w-0`}
            >
              <p className="text-xl sm:text-2xl font-extrabold leading-tight tabular-nums break-words">
                {value}
              </p>
              <p className="text-[13px] font-semibold opacity-80 mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="relative h-[400px] md:h-[540px] rounded-[28px] bg-aurum-surface overflow-hidden">
        {loading ? (
          <p className="p-4 text-sm text-aurum-text-muted">Memuat kota</p>
        ) : show3d ? (
          <>
            <Suspense
              fallback={<p className="p-4 text-sm text-aurum-text-muted">Memuat kota 3D</p>}
            >
              <KotaScene
                data={data}
                spots={spots}
                selected={selected ?? ""}
                onSelect={select}
                paused={paused}
                focus={selected ? areaOf(selected) : null}
              />
            </Suspense>
            {selected && (
              <button
                type="button"
                onClick={() => select(null)}
                className="absolute left-3 top-3 rounded-full bg-aurum-surface text-aurum-text text-sm font-bold px-4 min-h-10 shadow-md"
              >
                Kembali
              </button>
            )}
            <button
              type="button"
              onClick={() => setPaused(!paused)}
              className="absolute right-3 top-3 rounded-full bg-aurum-surface text-aurum-text text-sm font-bold px-4 min-h-10 shadow-md"
            >
              {paused ? "Jalankan" : "Jeda"}
            </button>
          </>
        ) : (
          <KotaList spots={spots} selected={selected} onSelect={select} />
        )}
      </div>
      {show3d && !loading && (
        <p className="text-xs text-aurum-text-muted px-1">
          Geser ke samping untuk memutar kota. Matikan 3D kalau HP terasa berat.
        </p>
      )}
      {!webgl && enabled && (
        <p className="text-xs text-aurum-text-muted px-1">
          HP ini tidak bisa menampilkan 3D, jadi dipakai versi ringan.
        </p>
      )}

      {spot ? (
        <section className="space-y-4" aria-live="polite">
          <div className="rounded-[22px] bg-aurum-surface p-4">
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
            <div key={activeTab} className="animate-fadeIn">
              <Panel />
            </div>
          )}
        </section>
      ) : (
        !loading && (
          <section className="rounded-[22px] bg-aurum-surface p-4">
            <h2 className="text-base font-extrabold text-aurum-text mb-2">
              Yang langsung kelihatan
            </h2>
            {insights.length > 0 ? (
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-aurum-text">
                {insights.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-aurum-text-muted">Belum ada penjualan di periode ini.</p>
            )}
          </section>
        )
      )}
    </div>
  );
}
