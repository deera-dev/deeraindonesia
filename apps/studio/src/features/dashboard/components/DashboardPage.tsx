import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { Banknote, ImageIcon, Sparkles, UsersRound, Wallet } from "lucide-react";
import { AppShell } from "../../../shared/components/AppShell";
import { Card } from "../../../shared/components/ui/Card";
import { formatRp, greeting, useDashboard } from "../hooks";
import { AttentionPanel, CostBreakdownPanel, RecentActivityPanel } from "./DashboardPanels";
import { StatCard } from "./StatCard";

export default function DashboardPage() {
  const { user } = useAuth();
  const { stats, loading, error } = useDashboard();
  const now = new Date();
  const today = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-wider text-gold-soft">{today}</p>
        <h1 className="font-display text-2xl text-text">
          {greeting(now)}, {displayName(user)}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-text-muted">
          Ringkasan generate foto AI dan Content Studio: yang sudah diproses, biaya terpakai, dan
          yang perlu ditindaklanjuti.
        </p>
      </div>

      {error ? (
        <p className="text-sm text-danger">Gagal memuat ringkasan. Coba muat ulang halaman.</p>
      ) : loading || !stats ? (
        <p className="text-sm text-text-faint">Memuat...</p>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="SKU diproses bulan ini"
              value={String(stats.skuThisMonth)}
              icon={ImageIcon}
            />
            <StatCard
              label="Konten dibuat bulan ini"
              value={String(stats.contentThisMonth)}
              icon={Sparkles}
            />
            <StatCard
              label="Biaya bulan ini"
              value={formatRp(stats.costThisMonth)}
              icon={Banknote}
            />
            <StatCard
              label="Biaya sepanjang waktu"
              value={formatRp(stats.costAllTime)}
              icon={Wallet}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CostBreakdownPanel stats={stats} />
            <AttentionPanel stats={stats} />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RecentActivityPanel stats={stats} now={now} />
            <Card className="p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-text-muted">
                  <UsersRound className="h-4 w-4 text-text-faint" />
                  Model aktif
                </span>
                <span className="font-medium text-text">{stats.activeModels}</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-text-faint">
                Biaya di atas adalah perkiraan dari harga fal.ai yang diketahui. Angka tagihan yang
                pasti ada di halaman billing fal.ai.
              </p>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
