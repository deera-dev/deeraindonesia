import { ChevronRight, Circle, CircleCheck, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { fmtRp } from "../../../shared/lib/format";
import { useGajianTimProgress } from "../hooks";
import type { GajianSection, TimKey } from "../utils";

function Row({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-14 flex items-center gap-3 rounded-[22px] bg-aurum-surface px-4 py-3 text-left hover:bg-aurum-surface-raised transition"
    >
      <span className="flex-1 min-w-0 font-body text-base font-bold text-aurum-text">{label}</span>
      <ChevronRight size={18} className="text-aurum-text-muted shrink-0" aria-hidden="true" />
    </button>
  );
}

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
        className="w-full min-h-[132px] flex flex-col items-start gap-1 p-4 pr-3 text-left rounded-[22px] hover:brightness-[0.98] transition"
      >
        {filled ? (
          <CircleCheck size={24} className="text-aurum-success shrink-0" aria-label="Sudah diisi" />
        ) : (
          <Circle size={24} className="opacity-60 shrink-0" aria-label="Belum diisi" />
        )}
        <span className="mt-1 font-body text-[17px] font-extrabold leading-tight">{label}</span>
        <span className="font-body text-sm opacity-75 leading-snug">{detail}</span>
        {amount && (
          <span className="font-body text-lg font-extrabold tabular-nums leading-tight">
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

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h2 className="font-body text-sm font-bold text-aurum-text-muted">{title}</h2>
      {children}
    </section>
  );
}

export default function GajianLangkah({
  gajianId,
  onOpen,
  onAdd,
}: {
  gajianId: string;
  onOpen: (section: GajianSection) => void;
  onAdd?: (tim: TimKey) => void;
}) {
  const { tim, loading } = useGajianTimProgress(gajianId);
  const filledCount = tim.filter((t) => t.filled).length;

  return (
    <div className="space-y-5">
      <Step title={loading ? "1. Isi per tim" : `1. Isi per tim (${filledCount}/6)`}>
        <div className="grid grid-cols-2 gap-3">
          {tim.map((t) => (
            <TimTile
              key={t.key}
              label={t.key}
              filled={t.filled}
              detail={loading ? "Memuat..." : t.filled ? t.detail : "Belum diisi"}
              amount={t.filled ? fmtRp(t.total) : undefined}
              onClick={() => onOpen(t.key)}
              onAdd={onAdd ? () => onAdd(t.key) : undefined}
            />
          ))}
        </div>
      </Step>
      <Step title="2. Tambahan">
        <Row onClick={() => onOpen("Tambahan")} label="Tambahan & potongan kasbon" />
      </Step>
      <Step title="3. Kunci">
        <Row onClick={() => onOpen("Ringkasan")} label="Ringkasan & kunci gajian" />
      </Step>
    </div>
  );
}
