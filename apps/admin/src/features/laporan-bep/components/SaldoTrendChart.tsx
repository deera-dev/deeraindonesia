import { useMemo } from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CHART_COLORS,
  type ChartPoint,
  fmtPcs,
  fmtRp,
  fmtRpCompact,
  fmtTanggalLong,
  fmtTanggalShort,
  type LedgerPoint,
  LOC_LABEL,
} from "../utils";

function BepChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ChartPoint }[];
}) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0]!.payload;
  return (
    <div className="bg-aurum-surface border border-transparent px-3 py-2 rounded-2xl shadow-lg text-sm space-y-1 max-w-[230px]">
      <p className="font-semibold text-aurum-text">{fmtTanggalLong(d.tanggal)}</p>
      <p className="text-aurum-text-muted">
        {d.isMarketDay ? LOC_LABEL[d.lokasi as string] : "Bukan hari pasar"}
      </p>
      <div className="border-t border-aurum-border my-1" />
      <p className="text-aurum-text">
        Pcs laku: <span className="font-semibold text-aurum-text">{fmtPcs(d.pcsLakuAktual)}</span>
      </p>
      <p className="text-aurum-text">
        Margin terkumpul:{" "}
        <span className="font-semibold text-aurum-text">{fmtRp(d.marginTerkumpul)}</span>
      </p>
      <p className="text-aurum-text">
        HPP Pasar hari ini:{" "}
        <span className="font-semibold text-aurum-text">{fmtRp(d.hppPasarHariIni)}</span>
      </p>
      <p className={`font-semibold ${d.dailyNet < 0 ? "text-aurum-danger" : "text-aurum-success"}`}>
        Posisi hari ini: {fmtRp(d.dailyNet)}
      </p>
      <div className="border-t border-aurum-border my-1" />
      <p className={`font-bold ${d.saldoBaru < 0 ? "text-aurum-danger" : "text-aurum-accent"}`}>
        Saldo: {fmtRp(d.saldoBaru)} · {d.status === "DEFISIT" ? "Defisit" : "Tabungan"}
      </p>
    </div>
  );
}

const CHART_MUTED = CHART_COLORS.muted;

export default function SaldoTrendChart({ ledger }: { ledger: LedgerPoint[] }) {
  const points = useMemo<ChartPoint[]>(
    () =>
      ledger.slice(-45).map((p) => ({
        ...p,
        dailyNet: p.marginTerkumpul - p.hppPasarHariIni,
        tanggalLabel: fmtTanggalShort(p.tanggal),
      })),
    [ledger],
  );
  if (points.length < 2) return null;

  return (
    <div>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={points} margin={{ top: 8, right: 4, left: 0, bottom: 22 }}>
          <CartesianGrid
            stroke={CHART_MUTED}
            strokeOpacity={0.2}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="tanggalLabel"
            tick={{ fontSize: 11, fill: CHART_MUTED }}
            axisLine={{ stroke: CHART_MUTED, opacity: 0.3 }}
            tickLine={false}
            tickMargin={8}
            height={28}
            interval={points.length > 18 ? Math.ceil(points.length / 9) : 0}
          />
          <YAxis
            yAxisId="net"
            tick={{ fontSize: 11, fill: CHART_MUTED }}
            tickFormatter={fmtRpCompact}
            width="auto"
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="saldo"
            orientation="right"
            tick={{ fontSize: 11, fill: CHART_MUTED }}
            tickFormatter={fmtRpCompact}
            width="auto"
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<BepChartTooltip />} />
          <ReferenceLine
            yAxisId="net"
            y={0}
            stroke={CHART_MUTED}
            strokeOpacity={0.4}
            strokeDasharray="3 3"
          />
          <Bar yAxisId="net" dataKey="dailyNet" radius={[2, 2, 0, 0]} maxBarSize={18}>
            {points.map((p, i) => (
              <Cell key={i} fill={p.dailyNet < 0 ? CHART_COLORS.danger : CHART_COLORS.success} />
            ))}
          </Bar>
          <Line
            yAxisId="saldo"
            type="monotone"
            dataKey="saldoBaru"
            stroke={CHART_COLORS.accent}
            strokeWidth={2}
            dot={{ r: 2, fill: CHART_COLORS.accent, strokeWidth: 0 }}
            activeDot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="flex items-center flex-wrap gap-3 mt-1 text-sm text-aurum-text-muted">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 inline-block bg-aurum-success rounded-sm" /> Posisi harian
          (surplus)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 inline-block bg-aurum-danger rounded-sm" /> Posisi harian
          (defisit)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-0.5 inline-block bg-aurum-accent" /> Saldo kumulatif
        </span>
      </div>
    </div>
  );
}
