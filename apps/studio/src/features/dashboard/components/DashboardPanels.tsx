import { Badge } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  ImageIcon,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import {
  type ActivityItem,
  type AttentionItem,
  type DashboardStats,
  formatRp,
  timeAgo,
} from "../hooks";

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle>{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  );
}

const iconCls = "h-4 w-4 text-aurum-text-muted";

export function CostBreakdownPanel({ stats }: { stats: DashboardStats }) {
  return (
    <Panel title="Rincian biaya bulan ini" icon={<Wallet className={iconCls} />}>
      {stats.breakdown.length === 0 ? (
        <p className="text-sm text-aurum-text-muted">Belum ada biaya tercatat bulan ini.</p>
      ) : (
        <ul className="space-y-3">
          {stats.breakdown.map((row) => {
            const pct =
              stats.costThisMonth > 0 ? Math.round((row.rp / stats.costThisMonth) * 100) : 0;
            return (
              <li key={row.label}>
                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                  <span className="text-aurum-text-muted">{row.label}</span>
                  <span className="font-medium text-aurum-text">{formatRp(row.rp)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-aurum-surface-raised">
                  <div
                    className="h-full rounded-full bg-aurum-accent/70"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

const ATTENTION_ACTION: Record<AttentionItem["to"], string> = {
  "/hasil-foto/$setId": "Lihat",
  "/content": "Buka",
  "/generate": "Generate",
};

const attentionCls = "flex items-center gap-3 py-3 text-sm hover:opacity-90";

function AttentionRow({ item }: { item: AttentionItem }) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{item.label}</span>
        <span className="block text-xs text-white/60">{item.sub}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-aurum-lime">
        {ATTENTION_ACTION[item.to]}
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </>
  );
  if (item.to === "/hasil-foto/$setId") {
    return (
      <Link to={item.to} params={{ setId: item.setId }} className={attentionCls}>
        {body}
      </Link>
    );
  }
  return (
    <Link to={item.to} className={attentionCls}>
      {body}
    </Link>
  );
}

export function AttentionPanel({ items }: { items: AttentionItem[] }) {
  return (
    <section className="aurum-tile aurum-tile--ink" aria-label="Perlu tindakan">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold">Perlu tindakan</h2>
        {items.length > 0 && (
          <span className="rounded-full bg-aurum-lime px-2.5 py-0.5 text-xs font-extrabold text-aurum-on-tile">
            {items.length}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="flex items-center gap-2 py-2 text-sm text-white/70">
          <CheckCircle2 className="h-4 w-4 text-aurum-lime" aria-hidden="true" />
          Semua lancar.
        </p>
      ) : (
        <ul className="flex flex-col">
          {items.map((item) => (
            <li key={item.key} className="border-t border-white/10 first:border-t-0">
              <AttentionRow item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ActivityRow({ item, now }: { item: ActivityItem; now: Date }) {
  const body = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-aurum-bg">
        {item.kind === "generate" ? (
          <ImageIcon className="h-4 w-4 text-aurum-text-muted" />
        ) : (
          <Sparkles className="h-4 w-4 text-aurum-text-muted" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-aurum-text">{item.label}</span>
        <span className="mt-0.5 flex items-center gap-2">
          <Badge status={item.tone}>{item.sub}</Badge>
          <span className="text-xs text-aurum-text-muted">{timeAgo(item.createdAt, now)}</span>
        </span>
      </span>
    </>
  );
  return (
    <Link
      to={item.kind === "generate" ? "/hasil-foto" : "/content"}
      className="flex items-center gap-3 rounded-[var(--radius-sm)] px-2 py-2 text-sm transition-colors hover:bg-aurum-bg"
    >
      {body}
    </Link>
  );
}

export function RecentActivityPanel({ stats, now }: { stats: DashboardStats; now: Date }) {
  return (
    <Panel title="Aktivitas terbaru" icon={<Clapperboard className={iconCls} />}>
      {stats.recent.length === 0 ? (
        <p className="text-sm text-aurum-text-muted">Belum ada aktivitas.</p>
      ) : (
        <ul className="space-y-1">
          {stats.recent.map((item) => (
            <li key={item.key}>
              <ActivityRow item={item} now={now} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
