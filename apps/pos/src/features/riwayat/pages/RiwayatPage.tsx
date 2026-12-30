import { EmptyState, ErrorState, GroupLabel, PageHeader } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import RiwayatCard from "../components/RiwayatCard";
import RiwayatFilters from "../components/RiwayatFilters";
import RiwayatTable from "../components/RiwayatTable";
import { useRiwayat } from "../hooks";
import type { RiwayatCategory, RiwayatPreset } from "../schema";
import { groupByDate } from "../utils";

export default function Riwayat() {
  const [preset, setPreset] = useState<RiwayatPreset>("week");
  const [category, setCategory] = useState<RiwayatCategory>("semua");

  const wide = useWideScreen(TABLE_WIDTH);
  const { items, loading, error, reload } = useRiwayat({ preset, category });
  const groups = groupByDate(items);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <PageHeader title="Riwayat Perubahan" onBack={() => window.history.back()} />
      <RiwayatFilters
        preset={preset}
        onPreset={setPreset}
        category={category}
        onCategory={setCategory}
      />

      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {loading && (
          <p className="py-10 text-center font-body text-base text-aurum-text-muted">Memuat...</p>
        )}

        {!loading && error && <ErrorState message={error} onRetry={reload} />}

        {!loading && !error && items.length === 0 && <EmptyState message="Belum ada aktivitas" />}

        {!loading && !error && wide && groups.length > 0 && <RiwayatTable groups={groups} />}

        {!loading &&
          !error &&
          !wide &&
          groups.map((group) => (
            <section key={group.key}>
              <GroupLabel aside={`${group.items.length} aktivitas`}>{group.label}</GroupLabel>
              <div className="space-y-1.5">
                {group.items.map((item) => (
                  <RiwayatCard key={item._id} item={item} />
                ))}
              </div>
            </section>
          ))}
      </div>
    </div>
  );
}
