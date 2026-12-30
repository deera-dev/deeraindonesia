import { layoutWeekBars, localDateStr, monthGrid, NAMA_BULAN, NAMA_HARI_SINGKAT } from "../hooks";
import type { Trip } from "../schema";

const BAR_STYLE: Record<string, string> = {
  rencana: "bg-aurum-accent/20 text-aurum-accent border border-aurum-accent/60",
  berjalan: "bg-aurum-accent text-aurum-on-accent border border-aurum-accent",
  selesai: "bg-aurum-success-soft text-aurum-success border border-aurum-success/40",
  batal: "bg-aurum-surface-raised text-aurum-text-muted line-through border border-aurum-border",
};

export default function JadwalKalender({
  year,
  month,
  trips,
  selectedDate,
  onSelectDate,
  onOpenTrip,
  onPrev,
  onNext,
  onToday,
}: {
  year: number;
  month: number;
  trips: Trip[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onOpenTrip: (id: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}) {
  const weeks = monthGrid(year, month);
  const today = localDateStr();

  return (
    <div className="rounded-[22px] overflow-hidden bg-aurum-surface">
      <div className="flex items-center justify-between px-2 py-1 border-b border-aurum-border">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Bulan sebelumnya"
          className="w-11 h-11 rounded-full text-aurum-text hover:text-aurum-accent text-lg"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={onToday}
          className="min-h-11 px-3 font-body text-base font-bold text-aurum-text"
        >
          {NAMA_BULAN[month]} {year}
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Bulan berikutnya"
          className="w-11 h-11 rounded-full text-aurum-text hover:text-aurum-accent text-lg"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 border-b border-aurum-border">
        {NAMA_HARI_SINGKAT.map((h) => (
          <div key={h} className="py-1.5 text-center text-sm font-body text-aurum-text-muted">
            {h}
          </div>
        ))}
      </div>

      {weeks.map((days) => {
        const { bars, rows } = layoutWeekBars(trips, days);
        return (
          <div
            key={days[0]}
            className="border-b border-aurum-border last:border-b-0 pb-1 xl:relative xl:min-h-[92px] xl:pt-10 xl:pb-2"
          >
            <div className="grid grid-cols-7 xl:absolute xl:inset-0">
              {days.map((d) => {
                const inMonth = Number(d.slice(5, 7)) - 1 === month;
                const isSelected = d === selectedDate;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSelectDate(d)}
                    className={`py-1.5 flex justify-center xl:items-start xl:hover:bg-aurum-surface-raised ${isSelected ? "bg-aurum-accent/10" : ""}`}
                  >
                    <span
                      className={`w-7 h-7 flex items-center justify-center text-sm rounded-full ${
                        d === today
                          ? "bg-aurum-accent text-aurum-on-accent font-bold"
                          : inMonth
                            ? "text-aurum-text"
                            : "text-aurum-text-muted/60"
                      }`}
                    >
                      {Number(d.slice(8))}
                    </span>
                  </button>
                );
              })}
            </div>
            {Array.from({ length: rows }, (_, r) => (
              <div
                key={r}
                className="grid grid-cols-7 mt-0.5 px-0.5 xl:relative xl:mt-1 xl:pointer-events-none xl:[&>*]:pointer-events-auto"
              >
                {bars
                  .filter((b) => b.row === r)
                  .map((b) => (
                    <button
                      key={b.trip.id}
                      type="button"
                      onClick={() => onOpenTrip(b.trip.id)}
                      style={{ gridColumn: `${b.start + 1} / span ${b.span}`, gridRow: 1 }}
                      className={`h-5 px-1.5 text-xs leading-5 xl:h-6 xl:px-2 xl:text-sm xl:leading-[22px] text-left truncate ${BAR_STYLE[b.trip.status] ?? BAR_STYLE.rencana} ${
                        b.contLeft ? "rounded-l-none" : "rounded-l"
                      } ${b.contRight ? "rounded-r-none" : "rounded-r"}`}
                    >
                      {b.trip.nama}
                    </button>
                  ))}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
