import { useState } from "react";
import Columns from "../../../shared/components/charts/Columns";
import PressDetail from "../../../shared/components/charts/PressDetail";
import Tile from "../../../shared/components/charts/Tile";
import { fmtDay } from "../hooks";
import type { VisitStats } from "../schema";

/** Visits in the period, day by day. */
export default function VisitsTile({ stats }: { stats: VisitStats }) {
  const [selected, setSelected] = useState<string | null>(null);
  const days = stats.daily ?? [];
  const day = days.find((d) => d.date === selected);
  return (
    <Tile
      look="sky"
      label="Kunjungan"
      value={stats.sessions.toLocaleString("id-ID")}
      note={`${stats.visitors.toLocaleString("id-ID")} pengunjung, ${stats.views.toLocaleString("id-ID")} kali dibuka`}
    >
      {days.length > 0 && (
        <div data-testid="daily-bars">
          <Columns
            rows={days.map((d) => {
              const [tick, under] = fmtDay(d.date).split(" ");
              return {
                key: d.date,
                tick: tick ?? "",
                under,
                title: `${fmtDay(d.date)}, ${d.sessions} kunjungan`,
                total: d.sessions,
                text: d.sessions.toLocaleString("id-ID"),
              };
            })}
            label="Kunjungan per hari"
            height={130}
            onTile
            selected={day ? day.date : null}
            onSelect={setSelected}
          />
          <PressDetail
            keys={days.map((d) => d.date)}
            selected={day ? day.date : null}
            onSelect={setSelected}
            hint="Pencet harinya buat lihat rincian"
            look="tile"
            title={day && fmtDay(day.date)}
            facts={day && [{ label: "Kunjungan", value: day.sessions.toLocaleString("id-ID") }]}
          />
        </div>
      )}
    </Tile>
  );
}
