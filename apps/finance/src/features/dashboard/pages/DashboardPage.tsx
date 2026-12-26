import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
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
    <FinanceLayout title="Beranda" subtitle={`Minggu ini: Sabtu ${fmtTanggalPendek(sabtuIni)}`}>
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
              color={pettycashSaldo >= 0 ? "text-aurum-accent" : "text-aurum-danger"}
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 lg:max-w-2xl">
            <Button onClick={gajianMingguIniClick} loading={creating}>
              {gajianMingguIni ? "Buka Gajian Minggu Ini" : "Buat Gajian Minggu Ini"}
            </Button>
            <Button variant="outline" onClick={() => navigate({ to: "/pettycash" })}>
              Catat Petty Cash
            </Button>
            <Button variant="outline" onClick={() => navigate({ to: "/kasbon" })}>
              Catat Kasbon
            </Button>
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
