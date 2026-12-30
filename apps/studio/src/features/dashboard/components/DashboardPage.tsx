import { Fold } from "@deera/shared/components/aurum";
import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { Link } from "@tanstack/react-router";
import { Banknote, ImageIcon, Images, Megaphone, Sparkles, UsersRound, Wand2 } from "lucide-react";
import { InfoTip } from "../../../shared/components/ui/InfoTip";
import { UngeneratedRow, useUngeneratedProducts } from "../../history";
import { type DashboardStats, formatRpShort, greeting, useDashboard } from "../hooks";
import { AttentionPanel, CostBreakdownPanel, RecentActivityPanel } from "./DashboardPanels";
import { FalCreditCard } from "./FalCreditCard";
import { StatCard } from "./StatCard";

const QUICK = [
  { to: "/generate", label: "Generate Produk", icon: Sparkles, tone: "lime", wide: true },
  { to: "/hasil-foto", label: "Hasil Foto", icon: Images, tone: "peach", wide: false },
  { to: "/content", label: "Konten", icon: Megaphone, tone: "lilac", wide: false },
  { to: "/generate-bebas", label: "Generate Bebas", icon: Wand2, tone: "sky", wide: true },
] as const;

function QuickTiles() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {QUICK.map(({ to, label, icon: Icon, tone, wide }) => (
        <Link
          key={to}
          to={to}
          className={`aurum-tile aurum-tile--${tone} flex gap-3 whitespace-nowrap font-extrabold transition-transform active:scale-[0.98] ${
            wide
              ? "col-span-2 min-h-[72px] items-center lg:col-span-1 lg:min-h-[104px] lg:flex-col lg:items-start lg:justify-between"
              : "min-h-[104px] flex-col justify-between"
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/60">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          {label}
        </Link>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { stats, loading, error } = useDashboard();
  const { products: ungenerated } = useUngeneratedProducts();
  const wide = useWideScreen(TABLE_WIDTH);
  const now = new Date();
  const today = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const heading = (
    <div className="mb-1">
      <p className="text-sm font-semibold text-aurum-text-muted">{today}</p>
      <h1 className="font-display text-[26px] leading-tight text-aurum-text">
        {greeting(now)}, {displayName(user)}
      </h1>
    </div>
  );
  const attention = error ? (
    <p className="text-sm text-aurum-danger">Gagal memuat ringkasan. Coba muat ulang halaman.</p>
  ) : loading || !stats ? (
    <p className="text-sm text-aurum-text-muted">Memuat...</p>
  ) : (
    (stats.attention.length > 0 || ungenerated.length === 0) && (
      <AttentionPanel items={stats.attention} />
    )
  );
  const ready = stats && !error;

  if (wide) {
    return (
      <div className="flex flex-col gap-4">
        {heading}
        <QuickTiles />
        <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start gap-4 [&>:only-child]:col-span-2">
          {attention}
          <div className="flex min-w-0 flex-col gap-1">
            <UngeneratedRow limit={9} />
            {ready && (
              <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <RecentActivityPanel stats={stats} now={now} />
                <FalCreditCard />
              </div>
            )}
          </div>
        </div>
        {ready && <MonthNumbers stats={stats} open />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {heading}
      {attention}

      <UngeneratedRow />

      <QuickTiles />

      {ready && (
        <>
          <div className="grid grid-cols-1 gap-3">
            <RecentActivityPanel stats={stats} now={now} />
            <FalCreditCard />
          </div>
          <MonthNumbers stats={stats} />
        </>
      )}
    </div>
  );
}

function MonthNumbers({ stats, open }: { stats: DashboardStats; open?: boolean }) {
  return (
    <Fold
      title="Angka bulan ini"
      summary={`Biaya Rp ${formatRpShort(stats.costThisMonth)}`}
      defaultOpen={open}
    >
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          <StatCard label="Difoto" value={String(stats.skuThisMonth)} icon={ImageIcon} />
          <StatCard label="Konten" value={String(stats.contentThisMonth)} icon={Megaphone} />
          <StatCard label="Model aktif" value={String(stats.activeModels)} icon={UsersRound} />
          <StatCard label="Biaya (Rp)" value={formatRpShort(stats.costThisMonth)} icon={Banknote}>
            <InfoTip label="Tentang biaya tercatat">
              Biaya tercatat bisa lebih kecil dari tagihan asli. Angka pasti ada di kartu sisa
              kredit fal.ai.
            </InfoTip>
          </StatCard>
        </div>
        <CostBreakdownPanel stats={stats} />
      </div>
    </Fold>
  );
}
