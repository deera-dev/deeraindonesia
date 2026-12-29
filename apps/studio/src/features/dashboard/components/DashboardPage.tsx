import { Fold } from "@deera/shared/components/aurum";
import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { Link } from "@tanstack/react-router";
import { Banknote, ImageIcon, Images, Megaphone, Sparkles, UsersRound, Wand2 } from "lucide-react";
import { InfoTip } from "../../../shared/components/ui/InfoTip";
import { UngeneratedRow, useUngeneratedProducts } from "../../history";
import { formatRpShort, greeting, useDashboard } from "../hooks";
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
  const now = new Date();
  const today = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="mb-1">
        <p className="text-sm font-semibold text-aurum-text-muted">{today}</p>
        <h1 className="font-display text-[26px] leading-tight text-aurum-text">
          {greeting(now)}, {displayName(user)}
        </h1>
      </div>

      {error ? (
        <p className="text-sm text-aurum-danger">
          Gagal memuat ringkasan. Coba muat ulang halaman.
        </p>
      ) : loading || !stats ? (
        <p className="text-sm text-aurum-text-muted">Memuat...</p>
      ) : (
        (stats.attention.length > 0 || ungenerated.length === 0) && (
          <AttentionPanel items={stats.attention} />
        )
      )}

      <UngeneratedRow />

      <QuickTiles />

      {stats && !error && (
        <>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
            <RecentActivityPanel stats={stats} now={now} />
            <FalCreditCard />
          </div>
          <Fold title="Angka bulan ini" summary={`Biaya Rp ${formatRpShort(stats.costThisMonth)}`}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 lg:grid-cols-4">
              <StatCard label="Difoto" value={String(stats.skuThisMonth)} icon={ImageIcon} />
              <StatCard label="Konten" value={String(stats.contentThisMonth)} icon={Megaphone} />
              <StatCard label="Model aktif" value={String(stats.activeModels)} icon={UsersRound} />
              <StatCard
                label="Biaya (Rp)"
                value={formatRpShort(stats.costThisMonth)}
                icon={Banknote}
              >
                <InfoTip label="Tentang biaya tercatat">
                  Biaya tercatat bisa lebih kecil dari tagihan asli. Angka pasti ada di kartu sisa
                  kredit fal.ai.
                </InfoTip>
              </StatCard>
            </div>
            <CostBreakdownPanel stats={stats} />
          </Fold>
        </>
      )}
    </div>
  );
}
