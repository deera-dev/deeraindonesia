import { useNavigate } from "@tanstack/react-router";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { fmtRp, fmtTanggalPendek, getSabtu, getSenin } from "../../../shared/lib/format";
import GajianRecentCard from "../components/GajianRecentCard";
import SectionHeader from "../components/SectionHeader";
import StatCard from "../components/StatCard";
import { useDashboardStats } from "../hooks";

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    gajianRecent,
    pettycashSaldo,
    pettycashMasuk,
    pettycashKeluar,
    kasbonCount,
    totalSisaKasbon,
    loading,
  } = useDashboardStats();

  const sabtu = getSabtu();
  const senin = getSenin();
  const mingguIni = `${fmtTanggalPendek(senin)} – ${fmtTanggalPendek(sabtu)}`;

  return (
    <FinanceLayout title="Dashboard" subtitle={`Minggu ${fmtTanggalPendek(sabtu)}`}>
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-12">Memuat...</p>
      ) : (
        <div className="space-y-1">
          <p className="font-body text-xs text-aurum-text-muted mb-4">{mingguIni}</p>

          <div className="lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start">
            <div>
              <SectionHeader>Petty Cash Bulan Ini</SectionHeader>
              <div className="grid grid-cols-2 gap-2">
                <StatCard
                  label="Isi Ulang"
                  value={fmtRp(pettycashMasuk)}
                  color="text-aurum-success"
                  onClick={() => navigate({ to: "/pettycash" })}
                />
                <StatCard
                  label="Pengeluaran"
                  value={fmtRp(pettycashKeluar)}
                  color="text-aurum-danger"
                  onClick={() => navigate({ to: "/pettycash" })}
                />
              </div>
              <StatCard
                label="Saldo Petty Cash"
                value={fmtRp(pettycashSaldo)}
                color={pettycashSaldo >= 0 ? "text-aurum-accent" : "text-aurum-danger"}
                onClick={() => navigate({ to: "/pettycash" })}
              />
            </div>
            <div>
              <SectionHeader>Kasbon Aktif</SectionHeader>
              <StatCard
                label="Total Sisa Kasbon"
                value={fmtRp(totalSisaKasbon)}
                sub={`${kasbonCount} karyawan belum lunas`}
                color="text-aurum-warning"
                onClick={() => navigate({ to: "/kasbon" })}
              />
            </div>
          </div>

          <SectionHeader>Riwayat Gajian</SectionHeader>
          {gajianRecent.length === 0 ? (
            <p className="text-sm text-aurum-text-muted py-4 text-center">Belum ada data gajian.</p>
          ) : (
            <div className="space-y-2 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-3 md:space-y-0">
              {gajianRecent.map((g) => (
                <GajianRecentCard
                  key={g.id}
                  g={g}
                  onClick={() => navigate({ to: "/gajian/$id", params: { id: g.id } })}
                />
              ))}
            </div>
          )}

          <SectionHeader>Aksi Cepat</SectionHeader>
          <div className="grid grid-cols-2 gap-2 lg:max-w-xl">
            <button
              onClick={() => navigate({ to: "/gajian" })}
              className="py-3 font-body text-xs tracking-[0.18em] uppercase border-2 border-aurum-accent text-aurum-accent hover:bg-aurum-accent-soft transition"
            >
              + Gajian Baru
            </button>
            <button
              onClick={() => navigate({ to: "/pettycash" })}
              className="py-3 font-body text-xs tracking-[0.18em] uppercase border-2 border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition"
            >
              Petty Cash
            </button>
          </div>
        </div>
      )}
    </FinanceLayout>
  );
}
