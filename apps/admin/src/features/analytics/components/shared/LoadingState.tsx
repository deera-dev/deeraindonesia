const pulseBase = "animate-pulse bg-aurum-border rounded-sm";

function KpiSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="bg-aurum-surface border border-aurum-border p-3 sm:p-4 flex flex-col gap-2"
        >
          <div className={`${pulseBase} h-2.5 w-2/3`} />
          <div className={`${pulseBase} h-6 w-1/2`} />
        </div>
      ))}
    </div>
  );
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="bg-aurum-surface border border-aurum-border divide-y divide-aurum-border">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-3 px-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className={`${pulseBase} w-5 h-5 rounded-full flex-shrink-0`} />
            <div className={`${pulseBase} h-3.5 w-1/3`} />
          </div>
          <div className={`${pulseBase} h-3.5 w-16 flex-shrink-0`} />
        </div>
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return <div className={`${pulseBase} w-full h-[220px] sm:h-[260px]`} />;
}

export default function LoadingState({
  variant = "list",
  rows = 4,
}: {
  variant?: "list" | "kpi" | "chart";
  rows?: number;
}) {
  if (variant === "kpi") return <KpiSkeleton />;
  if (variant === "chart") return <ChartSkeleton />;
  return <ListSkeleton rows={rows} />;
}
