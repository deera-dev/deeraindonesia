import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  ImageIcon,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "../../../shared/components/ui/Badge";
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

const iconCls = "h-4 w-4 text-text-faint";

export function CostBreakdownPanel({ stats }: { stats: DashboardStats }) {
  return (
    <Panel title="Rincian biaya bulan ini" icon={<Wallet className={iconCls} />}>
      {stats.breakdown.length === 0 ? (
        <p className="text-sm text-text-faint">Belum ada biaya tercatat bulan ini.</p>
      ) : (
        <ul className="space-y-3">
          {stats.breakdown.map((row) => {
            const pct =
              stats.costThisMonth > 0 ? Math.round((row.rp / stats.costThisMonth) * 100) : 0;
            return (
              <li key={row.label}>
                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                  <span className="text-text-muted">{row.label}</span>
                  <span className="font-medium text-text">{formatRp(row.rp)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-gold/70" style={{ width: `${pct}%` }} />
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
  "/content": "Buka Konten",
  "/generate": "Generate",
};

const attentionCls =
  "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-aurum-border px-3 py-2 text-sm transition-colors hover:bg-surface-2";

function AttentionRow({ item }: { item: AttentionItem }) {
  const body = (
    <>
      <span className="min-w-0">
        <span className="block text-text">{item.label}</span>
        <span className="block text-xs text-text-muted">{item.sub}</span>
      </span>
      <span className="flex items-center gap-1 text-xs font-medium text-aurum-accent">
        {ATTENTION_ACTION[item.to]}
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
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
    <Panel title="Perlu tindakan" icon={<AlertTriangle className={iconCls} aria-hidden="true" />}>
      {items.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-text-muted">
          <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
          Semua lancar, tidak ada yang perlu ditindaklanjuti.
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.key}>
              <AttentionRow item={item} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function ActivityRow({ item, now }: { item: ActivityItem; now: Date }) {
  const body = (
    <>
      <div className="flex min-w-0 items-center gap-2">
        {item.kind === "generate" ? (
          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-text-faint" />
        ) : (
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-text-faint" />
        )}
        <span className="truncate text-text">{item.label}</span>
        <Badge tone={item.tone}>{item.sub}</Badge>
      </div>
      <span className="shrink-0 text-xs text-text-faint">{timeAgo(item.createdAt, now)}</span>
    </>
  );
  return (
    <Link
      to={item.kind === "generate" ? "/hasil-foto" : "/content"}
      className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-surface-2"
    >
      {body}
    </Link>
  );
}

export function RecentActivityPanel({ stats, now }: { stats: DashboardStats; now: Date }) {
  return (
    <Panel title="Aktivitas terbaru" icon={<Clapperboard className={iconCls} />}>
      {stats.recent.length === 0 ? (
        <p className="text-sm text-text-faint">Belum ada aktivitas.</p>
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
