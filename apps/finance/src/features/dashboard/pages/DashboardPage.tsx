import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { Banknote, HandCoins, type LucideIcon, Wallet } from "lucide-react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import GajianRecentCard from "../components/GajianRecentCard";
import SectionHeader from "../components/SectionHeader";
import StatCard from "../components/StatCard";
import TindakanList from "../components/TindakanList";
import { useBuatGajian, useDashboardStats } from "../hooks";

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    sabtuIni,
    gajianMingguIni,
    gajianLalu,
    perluTindakan,
    gajianRecent,
    pettycashSaldo,
    kasbonCount,
    totalSisaKasbon,
    loading,
  } = useDashboardStats();

  const { buatGajian, creating } = useBuatGajian();

  const bukaGajian = (id: string) => navigate({ to: "/gajian/$id", params: { id } });
  async function buatGajianMingguIni() {
    if (creating) return;
    try {
      bukaGajian(await buatGajian(sabtuIni));
    } catch (err) {
      toast.error(errorText("Gajian belum dibuat.", err));
    }
  }
  const gajianMingguIniClick = () =>
    gajianMingguIni ? bukaGajian(gajianMingguIni.id) : buatGajianMingguIni();

  return (
    <FinanceLayout title="Beranda">
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-12">Memuat...</p>
      ) : (
        <div className="space-y-1">
          <SectionHeader>Perlu Tindakan</SectionHeader>
          <TindakanList
            items={perluTindakan}
            onBuatGajian={buatGajianMingguIni}
            onBukaGajian={bukaGajian}
            onPettycash={() => navigate({ to: "/pettycash" })}
          />

          <SectionHeader>Ringkasan</SectionHeader>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <StatCard
              label="Saldo Petty Cash"
              value={fmtRp(pettycashSaldo)}
              color={pettycashSaldo >= 0 ? "text-aurum-text" : "text-aurum-danger"}
              onClick={() => navigate({ to: "/pettycash" })}
            />
            <StatCard
              label="Total Sisa Kasbon"
              value={fmtRp(totalSisaKasbon)}
              sub={`${kasbonCount} kasbon belum lunas`}
              color="text-aurum-warning"
              onClick={() => navigate({ to: "/kasbon" })}
            />
            <StatCard
              label="Gaji Minggu Lalu"
              value={gajianLalu ? fmtRp(gajianLalu.total_gaji) : "—"}
              sub={
                gajianLalu
                  ? `Sabtu ${fmtTanggalPendek(gajianLalu.tanggal_sabtu)}`
                  : "Belum ada gajian"
              }
              onClick={gajianLalu ? () => bukaGajian(gajianLalu.id) : undefined}
            />
          </div>

          <SectionHeader>Tombol Cepat</SectionHeader>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:max-w-2xl">
            <QuickTile
              tone="lime"
              Icon={Wallet}
              onClick={gajianMingguIniClick}
              busy={creating}
              className="col-span-2 sm:col-span-1"
            >
              {gajianMingguIni ? "Buka Gajian Minggu Ini" : "Buat Gajian Minggu Ini"}
            </QuickTile>
            <QuickTile tone="sky" Icon={Banknote} onClick={() => navigate({ to: "/pettycash" })}>
              Catat Petty Cash
            </QuickTile>
            <QuickTile tone="peach" Icon={HandCoins} onClick={() => navigate({ to: "/kasbon" })}>
              Catat Kasbon
            </QuickTile>
          </div>

          <SectionHeader>Gajian Terakhir</SectionHeader>
          {gajianRecent.length === 0 ? (
            <p className="text-sm text-aurum-text-muted py-4 text-center">Belum ada data gajian.</p>
          ) : (
            <div className="space-y-2 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-3 md:space-y-0">
              {gajianRecent.map((g) => (
                <GajianRecentCard key={g.id} g={g} onClick={() => bukaGajian(g.id)} />
              ))}
            </div>
          )}
        </div>
      )}
    </FinanceLayout>
  );
}

function QuickTile({
  tone,
  Icon,
  onClick,
  busy = false,
  className = "",
  children,
}: {
  tone: "lime" | "sky" | "peach";
  Icon: LucideIcon;
  onClick: () => void;
  busy?: boolean;
  className?: string;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-busy={busy || undefined}
      className={`aurum-tile aurum-tile--${tone} min-h-[96px] flex flex-col justify-between gap-3 text-left font-body text-base font-extrabold leading-tight hover:brightness-95 disabled:opacity-60 ${className}`}
    >
      <span
        aria-hidden="true"
        className="w-10 h-10 rounded-full bg-white/60 flex items-center justify-center"
      >
        {busy ? <span className="aurum-spinner" /> : <Icon size={20} />}
      </span>
      {children}
    </button>
  );
}
