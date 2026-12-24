import { Button } from "@deera/shared/components/aurum";
import { useNavigate, useParams } from "@tanstack/react-router";
import { type ComponentType, useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { fmtTanggalPendek } from "../../../shared/lib/format";
import { useKaryawanAktif } from "../../karyawan";
import type { Karyawan } from "../../karyawan/schema";
import { FinanceConfigError } from "../../pengaturan";
import TabCmt from "../components/TabCmt";
import TabFinishing from "../components/TabFinishing";
import TabJahit from "../components/TabJahit";
import TabKreatif from "../components/TabKreatif";
import TabPotong from "../components/TabPotong";
import TabQC from "../components/TabQC";
import TabRingkasan from "../components/TabRingkasan";
import TabTambahan from "../components/TabTambahan";
import { useGajianDetail } from "../hooks";
import type { GajianMinggu } from "../schema";
import { TABS } from "../utils";

interface TabProps {
  gajianId: string;
  karyawanList: Karyawan[];
  gajian: GajianMinggu;
}

const TAB_COMPONENTS: Record<string, ComponentType<TabProps>> = {
  Potong: TabPotong,
  Jahit: TabJahit,
  Finishing: TabFinishing,
  QC: TabQC,
  Kreatif: TabKreatif,
  CMT: TabCmt,
  Tambahan: TabTambahan,
  Ringkasan: TabRingkasan,
};

export default function GajianDetailPage() {
  const { id } = useParams({ from: "/gajian/$id" });
  const navigate = useNavigate();
  const { gajian, loading } = useGajianDetail(id);
  const { karyawan: karyawanList } = useKaryawanAktif();
  const [activeTab, setActiveTab] = useState("Potong");

  if (loading || !gajian) {
    return (
      <FinanceLayout title="Detail Gajian">
        <p className="text-sm text-aurum-text-muted text-center py-8">
          {loading ? "Memuat..." : "Periode tidak ditemukan."}
        </p>
      </FinanceLayout>
    );
  }

  const isFinal = gajian.status === "final";
  const headerAction = (
    <div className="flex items-center gap-2">
      <span
        className={`text-[10px] font-body tracking-[0.12em] uppercase px-2 py-0.5 border rounded-full ${
          isFinal
            ? "border-aurum-success text-aurum-success"
            : "border-aurum-warning text-aurum-warning"
        }`}
      >
        {gajian.status}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="whitespace-nowrap"
        onClick={() => navigate({ to: "/gajian" })}
      >
        ← Kembali
      </Button>
    </div>
  );

  const TabComponent = TAB_COMPONENTS[activeTab]!;
  const showRingkasanPanel = activeTab !== "Ringkasan" && activeTab !== "Tambahan";

  return (
    <FinanceLayout
      title={`Sabtu ${fmtTanggalPendek(gajian.tanggal_sabtu)}`}
      headerAction={headerAction}
    >
      <FinanceConfigError />
      <div
        className={`md:grid md:gap-6 xl:gap-8 md:items-start ${
          showRingkasanPanel ? "md:grid-cols-[minmax(0,1fr)_320px]" : ""
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5 pb-3 mb-3 border-b border-aurum-border">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 font-body text-[11px] tracking-[0.1em] uppercase border transition ${
                  activeTab === tab
                    ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
                    : "border-aurum-border text-aurum-text-muted hover:border-aurum-text"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div>
            <TabComponent gajianId={id} karyawanList={karyawanList} gajian={gajian} />
          </div>
        </div>

        {showRingkasanPanel && (
          <div className="hidden md:block md:sticky md:top-20">
            <TabRingkasan gajianId={id} gajian={gajian} compact />
          </div>
        )}
      </div>
    </FinanceLayout>
  );
}
