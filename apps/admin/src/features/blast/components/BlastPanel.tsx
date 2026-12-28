import { Tabs } from "@deera/shared/components/aurum";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { useState } from "react";
import BlastCreateForm from "./BlastCreateForm";
import BlastHistoryList from "./BlastHistoryList";

type Mode = "create" | "history";

export default function BlastPanel() {
  const [mode, setMode] = useState<Mode>("create");
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);

  useSearchTarget("/penjualan/wa-massal", ({ tab, open }) => {
    if (tab !== "history") return;
    setJustCreatedId(open ?? null);
    setMode("history");
  });

  return (
    <div className="mx-4 mt-4 md:mx-8 rounded-lg overflow-hidden bg-aurum-surface border border-aurum-border flex flex-col h-[calc(100dvh-16rem)] min-h-[420px]">
      <div className="flex-shrink-0">
        <Tabs<Mode>
          label="WA Massal"
          value={mode}
          onChange={setMode}
          tabs={[
            { value: "create", label: "Buat Baru" },
            { value: "history", label: "Riwayat" },
          ]}
        />
      </div>

      {mode === "create" ? (
        <BlastCreateForm
          onCreated={(campaign) => {
            setJustCreatedId(campaign.id);
            setMode("history");
          }}
        />
      ) : (
        <BlastHistoryList autoOpenId={justCreatedId} onCreateNew={() => setMode("create")} />
      )}
    </div>
  );
}
