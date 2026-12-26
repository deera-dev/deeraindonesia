import { memo, type ReactNode } from "react";

interface InsightCardProps {
  label: ReactNode;
  primary: ReactNode;
  metric?: ReactNode;
  accent?: boolean;
}

function InsightCard({ label, primary, metric, accent }: InsightCardProps) {
  return (
    <div className="bg-aurum-surface border border-aurum-border p-3 sm:p-4 min-w-0 flex flex-col gap-1.5">
      <p className="text-[10px] sm:text-xs font-editorial tracking-[0.12em] sm:tracking-[0.15em] uppercase text-aurum-text-muted leading-[1.15] break-words">
        {label}
      </p>
      <p className="text-base sm:text-lg font-semibold text-aurum-text leading-snug break-words">
        {primary}
      </p>
      {metric && (
        <p
          className={`text-sm sm:text-base font-bold leading-snug break-words ${
            accent ? "text-aurum-accent" : "text-aurum-text"
          }`}
        >
          {metric}
        </p>
      )}
    </div>
  );
}

export default memo(InsightCard);
