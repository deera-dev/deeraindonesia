import { Button, GroupLabel } from "@deera/shared/components/aurum";
import { Circle, CircleCheck, Plus } from "lucide-react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp, labelCls, linkCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import {
  useGajianTimProgress,
  useJahitTeam,
  usePendingCmtSetoran,
  useRingkasanValues,
} from "../hooks";
import type { GajianMinggu } from "../schema";
import type { GajianSection, TimKey } from "../utils";
import RingkasanTotals from "./RingkasanTotals";
import WeekExtras from "./WeekExtras";

function TimTile({
  label,
  filled,
  detail,
  amount,
  onClick,
  onAdd,
}: {
  label: string;
  filled: boolean;
  detail: string;
  amount?: string;
  onClick: () => void;
  onAdd?: () => void;
}) {
  return (
    <div
      className={`relative rounded-[22px] ${filled ? "bg-aurum-surface text-aurum-text" : "bg-aurum-peach text-aurum-on-tile"}`}
    >
      <button
        type="button"
        onClick={onClick}
        className="w-full min-h-[132px] lg:min-h-[168px] lg:p-5 flex flex-col items-start gap-1 p-4 pr-3 text-left rounded-[22px] hover:brightness-[0.98] transition"
      >
        {filled ? (
          <CircleCheck size={24} className="text-aurum-success shrink-0" aria-label="Sudah diisi" />
        ) : (
          <Circle size={24} className="opacity-60 shrink-0" aria-label="Belum diisi" />
        )}
        <span className="mt-1 lg:mt-auto font-body text-[17px] font-extrabold leading-tight">
          {label}
        </span>
        <span className="font-body text-sm opacity-75 leading-snug">{detail}</span>
        {amount && (
          <span className="font-body text-lg xl:text-[22px] font-extrabold tabular-nums leading-tight">
            {amount}
          </span>
        )}
      </button>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Tambah ${label}`}
          className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full bg-aurum-dock text-white flex items-center justify-center hover:opacity-90 transition"
        >
          <Plus size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default function GajianLangkah({
  gajianId,
  gajian,
  karyawanList,
  onOpen,
  onAdd,
}: {
  gajianId: string;
  gajian: GajianMinggu;
  karyawanList: Karyawan[];
  onOpen: (section: GajianSection) => void;
  onAdd?: (tim: TimKey) => void;
}) {
  const { tim, loading } = useGajianTimProgress(gajianId);
  const { groups: waitingCmt } = usePendingCmtSetoran();
  const v = useRingkasanValues(gajianId, gajian);
  const { totalRequest, isFinal } = v;
  const waitingJahit = useJahitTeam(gajianId, karyawanList, !isFinal).groups.length;
  const filledCount = tim.filter((t) => t.filled).length;

  const kas = Number(isFinal ? gajian.pettycash : v.pettycash) || 0;
  const included = [kas > 0 && "kas", v.sTambahan > 0 && "tambahan"].filter(Boolean).join(" dan ");

  function detail(t: (typeof tim)[number]) {
    if (loading) return "Memuat...";
    if (t.key === "CMT" && waitingCmt.length > 0 && !isFinal) {
      return `${waitingCmt.length} setoran menunggu`;
    }
    if (t.key === "Jahit" && waitingJahit > 0) {
      return t.filled
        ? `${t.detail}, ${waitingJahit} belum masuk`
        : `${waitingJahit} orang belum masuk`;
    }
    return t.filled ? t.detail : "Belum diisi";
  }

  return (
    <BarPage
      summary={included ? `Total, termasuk ${included}` : "Total mingguan"}
      total={fmtRp(totalRequest)}
      bar={
        <Button variant="highlight" onClick={() => onOpen("Cek")}>
          {isFinal ? "Lihat & bagikan" : "Lanjut cek"}
        </Button>
      }
    >
      <h2 className={`${labelCls} px-1 pb-2`}>
        {loading ? "Isi per tim" : `Isi per tim, ${filledCount} dari 6 sudah`}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3 gap-2.5 lg:gap-3">
        {tim.map((t) => (
          <TimTile
            key={t.key}
            label={t.key}
            filled={t.filled}
            detail={detail(t)}
            amount={t.filled ? fmtRp(t.total) : undefined}
            onClick={() => onOpen(t.key)}
            onAdd={onAdd ? () => onAdd(t.key) : undefined}
          />
        ))}
      </div>
      <div className="mt-4 space-y-2">
        {!isFinal && <WeekExtras gajianId={gajianId} v={v} />}
        {/* From a tablet up the same sums stand beside the teams. */}
        <section className="md:hidden">
          <GroupLabel>Ringkasan minggu ini</GroupLabel>
          <div className="rounded-[22px] bg-aurum-surface px-4 pt-3 pb-1">
            <RingkasanTotals gajian={gajian} v={v} />
            <button
              type="button"
              onClick={() => onOpen("Cek")}
              className={`${linkCls} min-h-11 text-left`}
            >
              Lihat dibayar ke siapa saja
            </button>
          </div>
        </section>
      </div>
    </BarPage>
  );
}
