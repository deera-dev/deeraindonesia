import { type ReactNode, useState } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendSeries {
  dataKey: string;
  label: string;
  color: string;
  yAxisId?: "left" | "right";
  formatter?: (v: number) => ReactNode;
}

interface TooltipEntry {
  dataKey?: unknown;
  value?: unknown;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: readonly TooltipEntry[];
  label?: ReactNode;
  series: TrendSeries[];
  hidden: Set<string>;
}

function CustomTooltip({ active, payload, label, series, hidden }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const visibleSeries = series.filter((s) => !hidden.has(s.dataKey));
  return (
    <div className="bg-aurum-surface border border-aurum-border px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-aurum-text mb-1.5">{label}</p>
      <div className="space-y-1">
        {visibleSeries.map((s) => {
          const item = payload.find((p) => p.dataKey === s.dataKey);
          if (!item) return null;
          const text = s.formatter ? s.formatter(Number(item.value)) : String(item.value ?? "");
          return (
            <p
              key={s.dataKey}
              className="flex items-center gap-1.5 text-[11px] text-aurum-text-muted"
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}:</span>
              <span className="font-semibold text-aurum-text">{text}</span>
            </p>
          );
        })}
      </div>
    </div>
  );
}

export default function TrendChart({
  data = [],
  series = [],
  xKey = "label",
  height = 260,
}: {
  data?: readonly object[];
  series?: TrendSeries[];
  xKey?: string;
  height?: number;
}) {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());

  const hasData = data.length > 0 && series.length > 0;
  if (!hasData) {
    return (
      <p className="text-sm text-aurum-text-muted text-center py-8">
        Belum ada data untuk periode ini.
      </p>
    );
  }

  function toggle(dataKey: string) {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(dataKey)) next.delete(dataKey);
      else next.add(dataKey);
      return next;
    });
  }

  const hasLeft = series.some((s) => (s.yAxisId ?? "left") === "left");
  const hasRight = series.some((s) => s.yAxisId === "right");

  return (
    <div className="w-full text-aurum-text-muted" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data as object[]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="currentColor"
            strokeOpacity={0.15}
            vertical={false}
          />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 10, fill: "currentColor" }}
            stroke="currentColor"
            strokeOpacity={0.3}
            tickLine={false}
          />
          {hasLeft && (
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: "currentColor" }}
              stroke="currentColor"
              strokeOpacity={0.3}
              tickLine={false}
              width={48}
            />
          )}
          {hasRight && (
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 10, fill: "currentColor" }}
              stroke="currentColor"
              strokeOpacity={0.3}
              tickLine={false}
              width={40}
            />
          )}
          <Tooltip
            content={(props) => <CustomTooltip {...props} series={series} hidden={hidden} />}
            cursor={{ strokeOpacity: 0.2 }}
          />
          <Legend
            onClick={(e) => toggle(String(e.dataKey))}
            wrapperStyle={{ fontSize: 11, cursor: "pointer", paddingTop: 8 }}
            formatter={(value, entry) => (
              <span
                style={{
                  color: hidden.has(String(entry.dataKey))
                    ? "rgb(var(--text-muted) / 0.5)"
                    : "rgb(var(--text-muted))",
                  textDecoration: hidden.has(String(entry.dataKey)) ? "line-through" : "none",
                }}
              >
                {value}
              </span>
            )}
          />
          {series.map((s) => (
            <Line
              key={s.dataKey}
              yAxisId={s.yAxisId ?? "left"}
              type="monotone"
              dataKey={s.dataKey}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              hide={hidden.has(s.dataKey)}
              isAnimationActive
              animationDuration={400}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
