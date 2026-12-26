import { ChevronRight, Circle, CircleCheck, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { fmtRp } from "../../../shared/lib/format";
import { useGajianTimProgress } from "../hooks";
import type { GajianSection, TimKey } from "../utils";

function Row({
  onClick,
  onAdd,
  addLabel,
  icon,
  label,
  detail,
  amount,
}: {
  onClick: () => void;
  onAdd?: () => void;
  addLabel?: string;
  icon?: ReactNode;
  label: string;
  detail?: string;
  amount?: string;
}) {
  return (
    <div className="flex items-stretch bg-aurum-surface">
      <button
        type="button"
        onClick={onClick}
        className="flex-1 min-w-0 min-h-14 flex items-center gap-3 px-4 py-3 text-left hover:bg-aurum-surface-raised transition"
      >
        {icon}
        <span className="flex-1 min-w-0">
          <span className="block font-body text-base font-semibold text-aurum-text">{label}</span>
          {detail && (
            <span className="block font-body text-sm text-aurum-text-muted">{detail}</span>
          )}
        </span>
        {amount && (
          <span className="font-body text-sm tabular-nums text-aurum-text shrink-0">{amount}</span>
        )}
        {!onAdd && (
          <ChevronRight size={18} className="text-aurum-text-muted shrink-0" aria-hidden="true" />
        )}
      </button>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          aria-label={addLabel}
          className="w-14 shrink-0 flex items-center justify-center border-l border-aurum-border text-aurum-accent hover:bg-aurum-surface-raised transition"
        >
          <Plus size={22} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-body text-xs font-semibold uppercase tracking-wide text-aurum-text-muted">
        {title}
      </h2>
      <div className="rounded-lg border border-aurum-border overflow-hidden divide-y divide-aurum-border">
        {children}
      </div>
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
        {tim.map((t) => (
          <Row
            key={t.key}
            onClick={() => onOpen(t.key)}
            onAdd={onAdd ? () => onAdd(t.key) : undefined}
            addLabel={`Tambah ${t.key}`}
            label={t.key}
            detail={loading ? "Memuat..." : t.filled ? t.detail : "Belum diisi"}
            amount={t.filled ? fmtRp(t.total) : undefined}
            icon={
              t.filled ? (
                <CircleCheck
                  size={22}
                  className="text-aurum-success shrink-0"
                  aria-label="Sudah diisi"
                />
              ) : (
                <Circle
                  size={22}
                  className="text-aurum-text-muted shrink-0"
                  aria-label="Belum diisi"
                />
              )
            }
          />
        ))}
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
