import { GroupLabel, PhotoRow, RowList, RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { usePasarHistory } from "../hooks";
import { longDate, pasarSummary } from "../utils";
import PasarDayTable from "./PasarDayTable";
import PasarFigures from "./PasarFigures";

export default function PasarHistory({ today }: { today: string }) {
  const { days, loading, failed } = usePasarHistory(today);
  const wide = useWideScreen(TABLE_WIDTH);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section>
      <GroupLabel>Hari pasar sebelumnya</GroupLabel>
      {loading || failed || days.length === 0 ? (
        <p className="py-6 text-center font-body text-sm text-aurum-text-muted">
          {loading
            ? "Memuat hari pasar..."
            : failed
              ? "Hari pasar sebelumnya belum bisa dimuat. Cek internet, lalu buka lagi."
              : "Belum ada hari pasar sebelumnya."}
        </p>
      ) : wide ? (
        <PasarDayTable days={days} openKey={open} onOpen={setOpen} />
      ) : (
        <RowList className="!gap-1.5">
          {days.map((day) => {
            const summary = pasarSummary(day.rows, day.location);
            const isOpen = open === day.key;
            return (
              <PhotoRow
                key={day.key}
                showPhoto={false}
                className="!py-2 !px-4"
                title={getMarketLabel(day.location)}
                aside={`Rp ${formatHarga(summary.omset) || "0"}`}
                pressed={isOpen}
                onOpen={() => setOpen(isOpen ? null : day.key)}
                footer={
                  isOpen && (
                    <div className="py-2 [&_article]:bg-transparent [&_.grid]:!grid-cols-1">
                      <PasarFigures summary={summary} />
                    </div>
                  )
                }
              >
                <RowMeta>
                  {longDate(new Date(`${day.date}T00:00:00`))}, {summary.transaksi} transaksi
                </RowMeta>
              </PhotoRow>
            );
          })}
        </RowList>
      )}
    </section>
  );
}
