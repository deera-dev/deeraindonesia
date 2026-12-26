import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { Link } from "@tanstack/react-router";
import { Banknote, ImageIcon, Sparkles, UsersRound, Wand2 } from "lucide-react";
import { AppShell } from "../../../shared/components/AppShell";
import { Card } from "../../../shared/components/ui/Card";
import { useUngeneratedProducts } from "../../history";
import { formatRp, greeting, ungeneratedItem, useDashboard } from "../hooks";
import { AttentionPanel, CostBreakdownPanel, RecentActivityPanel } from "./DashboardPanels";
import { FalCreditCard } from "./FalCreditCard";
import { StatCard } from "./StatCard";

export default function DashboardPage() {
  const { user } = useAuth();
  const { stats, loading, error } = useDashboard();
  const { products: ungenerated } = useUngeneratedProducts();
  const todo = ungeneratedItem(ungenerated.map((p) => p.kode));
  const now = new Date();
  const today = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-aurum-text-muted">{today}</p>
          <h1 className="font-display text-2xl text-aurum-text">
            {greeting(now)}, {displayName(user)}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-aurum-text-muted">
            Yang perlu ditindaklanjuti ada paling atas, lalu angka foto, konten, dan biaya bulan
            ini.
          </p>
        </div>
        <Link to="/generate" className="aurum-btn aurum-btn--primary aurum-btn--md">
          <Wand2 className="h-4 w-4" aria-hidden="true" />
          Generate Foto Produk
        </Link>
      </div>

      {error ? (
        <p className="text-sm text-aurum-danger">
          Gagal memuat ringkasan. Coba muat ulang halaman.
        </p>
      ) : loading || !stats ? (
        <p className="text-sm text-aurum-text-muted">Memuat...</p>
      ) : (
        <div className="flex flex-col gap-4">
          <AttentionPanel items={todo ? [todo, ...stats.attention] : stats.attention} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Produk difoto bulan ini"
              value={String(stats.skuThisMonth)}
              icon={ImageIcon}
            />
            <StatCard
              label="Konten dibuat bulan ini"
              value={String(stats.contentThisMonth)}
              icon={Sparkles}
            />
            <StatCard
              label="Biaya tercatat bulan ini"
              value={formatRp(stats.costThisMonth)}
              icon={Banknote}
            />
            <FalCreditCard />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RecentActivityPanel stats={stats} now={now} />
            <CostBreakdownPanel stats={stats} />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-aurum-text-muted">
                  <UsersRound className="h-4 w-4 text-aurum-text-muted" />
                  Model aktif
                </span>
                <span className="font-medium text-aurum-text">{stats.activeModels}</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-aurum-text-muted">
                Biaya tercatat dihitung dari harga per foto yang diketahui, jadi bisa lebih kecil
                dari tagihan asli. Angka pasti ada di kartu sisa kredit fal.ai.
              </p>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
