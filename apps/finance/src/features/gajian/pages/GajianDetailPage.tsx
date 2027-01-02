import { StatusBadge } from "@deera/shared/components/aurum";
import { useNavigate, useParams, useRouter, useSearch } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import { type ComponentType, useRef, useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { fmtTanggalPendek } from "../../../shared/lib/format";
import { useKaryawanAktif } from "../../karyawan";
import type { Karyawan } from "../../karyawan/schema";
import { FinanceConfigError } from "../../pengaturan";
import CekKunci from "../components/CekKunci";
import GajianLangkah from "../components/GajianLangkah";
import { RingkasanPanel } from "../components/RingkasanTotals";
import TabCmt from "../components/TabCmt";
import TabFinishing from "../components/TabFinishing";
import TabJahit from "../components/TabJahit";
import TabKreatif from "../components/TabKreatif";
import TabPotong from "../components/TabPotong";
import TabQC from "../components/TabQC";
import TimQuickForm from "../components/TimQuickForm";
import { useGajianDetail } from "../hooks";
import { GajianLockProvider } from "../lock";
import type { GajianMinggu } from "../schema";
import type { GajianSection, TimKey } from "../utils";

interface TabProps {
  gajianId: string;
  karyawanList: Karyawan[];
  gajian: GajianMinggu;
  onOpen: (section: GajianSection) => void;
}

const SECTION_COMPONENTS: Record<GajianSection, ComponentType<TabProps>> = {
  Potong: TabPotong,
  Jahit: TabJahit,
  Finishing: TabFinishing,
  QC: TabQC,
  Kreatif: TabKreatif,
  CMT: TabCmt,
  Cek: CekKunci,
};

/** Old addresses, from before both pages became one. */
const OLD_SECTIONS: Record<string, GajianSection> = { Tambahan: "Cek", Ringkasan: "Cek" };

/** These teams start from cards or deposits, so + opens their list and not an empty form. */
type ListFirst = "Jahit" | "CMT";
const isListFirst = (tim: TimKey): tim is ListFirst => tim === "Jahit" || tim === "CMT";

export default function GajianDetailPage() {
  const { id } = useParams({ from: "/app/gajian/$id" });
  const navigate = useNavigate();
  const { gajian, loading } = useGajianDetail(id);
  const { karyawan: karyawanList } = useKaryawanAktif();
  const router = useRouter();
  const { bagian } = useSearch({ strict: false }) as { bagian?: string };
  const wanted = bagian ? (OLD_SECTIONS[bagian] ?? bagian) : null;
  const section = wanted && wanted in SECTION_COMPONENTS ? (wanted as GajianSection) : null;
  const openedHere = useRef(false);
  const [quickTim, setQuickTim] = useState<Exclude<TimKey, ListFirst> | null>(null);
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
  const showRingkasanPanel = section !== "Cek";

  return (
    <FinanceLayout
      onBack={() => (section ? closeSection() : navigate({ to: "/gajian" }))}
      title={
        section
          ? section === "Cek"
            ? "Cek dan kunci"
            : `Tim ${section}`
          : `Gajian ${fmtTanggalPendek(gajian.tanggal_sabtu)}`
      }
      subtitle={section ? `Gajian ${periode}` : undefined}
      headerAction={headerAction}
    >
      <FinanceConfigError />
      <div
        className={`md:grid md:gap-6 md:items-start ${
          showRingkasanPanel
            ? `md:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_300px] [[data-dock]_&]:grid-cols-1 ${
                section
                  ? "2xl:grid-cols-[minmax(0,1fr)_340px]"
                  : "2xl:grid-cols-[minmax(0,1fr)_420px]"
              }`
            : ""
        }`}
      >
        <div className="min-w-0">
          {isFinal && section && section !== "Cek" && (
            <p className="flex items-center gap-2 px-1 pb-3 font-body text-sm font-bold text-aurum-success">
              <CircleCheck size={18} className="shrink-0" aria-hidden="true" />
              Gajian ini sudah dikunci, jadi isinya tidak bisa diubah.
            </p>
          )}
          {SectionComponent ? (
            <GajianLockProvider status={gajian.status}>
              <SectionComponent
                gajianId={id}
                karyawanList={karyawanList}
                gajian={gajian}
                onOpen={openSection}
              />
            </GajianLockProvider>
          ) : (
            <GajianLangkah
              gajianId={id}
              gajian={gajian}
              karyawanList={karyawanList}
              onOpen={openSection}
              onAdd={
                isFinal
                  ? undefined
                  : (tim) => (isListFirst(tim) ? openSection(tim) : setQuickTim(tim))
              }
            />
          )}
        </div>

        {showRingkasanPanel && (
          <div className="hidden md:block md:sticky md:top-20 [[data-dock]_&]:hidden">
            <RingkasanPanel gajianId={id} gajian={gajian} />
          </div>
        )}
      </div>

      {quickTim && !isFinal && (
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
