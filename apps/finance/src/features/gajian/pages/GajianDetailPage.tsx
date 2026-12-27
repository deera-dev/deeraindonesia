import { StatusBadge } from "@deera/shared/components/aurum";
import { useNavigate, useParams, useRouter, useSearch } from "@tanstack/react-router";
import { type ComponentType, useRef, useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { fmtTanggalPendek } from "../../../shared/lib/format";
import { useKaryawanAktif } from "../../karyawan";
import type { Karyawan } from "../../karyawan/schema";
import { FinanceConfigError } from "../../pengaturan";
import GajianLangkah from "../components/GajianLangkah";
import TabCmt from "../components/TabCmt";
import TabFinishing from "../components/TabFinishing";
import TabJahit from "../components/TabJahit";
import TabKreatif from "../components/TabKreatif";
import TabPotong from "../components/TabPotong";
import TabQC from "../components/TabQC";
import TabRingkasan from "../components/TabRingkasan";
import TabTambahan from "../components/TabTambahan";
import TimQuickForm from "../components/TimQuickForm";
import { useGajianDetail } from "../hooks";
import type { GajianMinggu } from "../schema";
import type { GajianSection, TimKey } from "../utils";

interface TabProps {
  gajianId: string;
  karyawanList: Karyawan[];
  gajian: GajianMinggu;
}

const SECTION_COMPONENTS: Record<GajianSection, ComponentType<TabProps>> = {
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
  const { id } = useParams({ from: "/app/gajian/$id" });
  const navigate = useNavigate();
  const { gajian, loading } = useGajianDetail(id);
  const { karyawan: karyawanList } = useKaryawanAktif();
  const router = useRouter();
  const { bagian } = useSearch({ strict: false }) as { bagian?: string };
  const section = bagian && bagian in SECTION_COMPONENTS ? (bagian as GajianSection) : null;
  const openedHere = useRef(false);
  const [quickTim, setQuickTim] = useState<TimKey | null>(null);
  const openSection = (next: GajianSection) => {
    openedHere.current = true;
    navigate({ to: "/gajian/$id", params: { id }, search: { bagian: next } });
  };
  const closeSection = () => {
    if (openedHere.current) {
      openedHere.current = false;
      router.history.back();
    } else {
      navigate({ to: "/gajian/$id", params: { id }, search: {}, replace: true });
    }
  };

  if (loading || !gajian) {
    return (
      <FinanceLayout title="Detail Gajian" onBack={() => navigate({ to: "/gajian" })}>
        <p className="text-sm text-aurum-text-muted text-center py-8">
          {loading ? "Memuat..." : "Periode tidak ditemukan."}
        </p>
      </FinanceLayout>
    );
  }

  const isFinal = gajian.status === "final";
  const headerAction = isFinal ? (
    <StatusBadge status="selesai" label="Final" />
  ) : (
    <StatusBadge status="draf" />
  );
  const periode = `Sabtu ${fmtTanggalPendek(gajian.tanggal_sabtu)}`;
  const SectionComponent = section ? SECTION_COMPONENTS[section] : null;
  const showRingkasanPanel = section !== "Ringkasan" && section !== "Tambahan";

  return (
    <FinanceLayout
      onBack={() => (section ? closeSection() : navigate({ to: "/gajian" }))}
      title={
        section
          ? section === "Tambahan" || section === "Ringkasan"
            ? section
            : `Tim ${section}`
          : `Gajian ${fmtTanggalPendek(gajian.tanggal_sabtu)}`
      }
      subtitle={section ? `Gajian ${periode}` : undefined}
      headerAction={headerAction}
    >
      <FinanceConfigError />
      <div
        className={`md:grid md:gap-6 xl:gap-8 md:items-start ${
          showRingkasanPanel ? "md:grid-cols-[minmax(0,1fr)_320px]" : ""
        }`}
      >
        <div className="min-w-0">
          {SectionComponent ? (
            <SectionComponent gajianId={id} karyawanList={karyawanList} gajian={gajian} />
          ) : (
            <GajianLangkah
              gajianId={id}
              onOpen={openSection}
              onAdd={isFinal ? undefined : setQuickTim}
            />
          )}
        </div>

        {showRingkasanPanel && (
          <div className="hidden md:block md:sticky md:top-20">
            <TabRingkasan gajianId={id} gajian={gajian} compact />
          </div>
        )}
      </div>

      {quickTim && (
        <TimQuickForm
          tim={quickTim}
          gajianId={id}
          karyawanList={karyawanList}
          onClose={() => setQuickTim(null)}
        />
      )}
    </FinanceLayout>
  );
}
