import { EmptyState, ErrorState, PageHeader, Tabs } from "@deera/shared/components/aurum";
import { useState } from "react";
import RiwayatCard from "../components/RiwayatCard";
import { useRiwayat } from "../hooks";
import type { RiwayatCategory, RiwayatPreset } from "../schema";
import { CATEGORY_FILTERS, DATE_PRESETS, groupByDate } from "../utils";

export default function Riwayat() {
  const [preset, setPreset] = useState<RiwayatPreset>("week");
  const [category, setCategory] = useState<RiwayatCategory>("semua");

  const { items, loading, error, reload } = useRiwayat({ preset, category });
  const groups = groupByDate(items);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <PageHeader title="Riwayat Perubahan" onBack={() => window.history.back()} />
      <div className="flex-shrink-0 px-4 pt-4 pb-3 space-y-3 border-b border-aurum-border bg-aurum-surface">
        <Tabs
          tabs={DATE_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
          value={preset}
          onChange={setPreset}
          label="Rentang waktu"
        />

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {CATEGORY_FILTERS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`flex-shrink-0 px-3 py-1.5 text-xs tracking-[0.08em] uppercase font-semibold border transition ${
                category === c.value
                  ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
                  : "border-aurum-border text-aurum-text-muted hover:text-aurum-text"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="flex items-center justify-center h-32">
            <p className="text-aurum-text-muted text-sm tracking-[0.15em]">Memuat...</p>
          </div>
        )}

        {!loading && error && <ErrorState message={error} onRetry={reload} />}

        {!loading && !error && items.length === 0 && <EmptyState message="Belum ada aktivitas" />}

        {!loading &&
          !error &&
          groups.map((group) => (
            <div key={group.key}>
              <div className="sticky top-0 z-10 px-4 py-2 bg-aurum-bg/90 backdrop-blur-sm border-b border-aurum-border">
                <p className="text-xs font-semibold tracking-[0.15em] uppercase text-aurum-text-muted">
                  {group.label}
                  <span className="ml-2 text-aurum-text-muted/70 normal-case tracking-normal font-normal">
                    ({group.items.length} aktivitas)
                  </span>
                </p>
              </div>

              <div className="divide-y divide-aurum-border/50">
                {group.items.map((item) => (
                  <RiwayatCard key={item._id} item={item} />
                ))}
              </div>
            </div>
          ))}

        <div className="h-4" />
      </div>
    </div>
  );
}
