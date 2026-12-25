import { ChevronRight, Circle, CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { fmtRp } from "../../../shared/lib/format";
import { useGajianTimProgress } from "../hooks";
import type { GajianSection } from "../utils";

function Row({
  onClick,
  icon,
  label,
  detail,
  amount,
}: {
  onClick: () => void;
  icon?: ReactNode;
  label: string;
  detail?: string;
  amount?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-14 flex items-center gap-3 px-4 py-3 text-left bg-aurum-surface hover:bg-aurum-surface-raised transition"
    >
      {icon}
      <span className="flex-1 min-w-0">
        <span className="block font-body text-base font-semibold text-aurum-text">{label}</span>
        {detail && <span className="block font-body text-sm text-aurum-text-muted">{detail}</span>}
      </span>
      {amount && (
        <span className="font-body text-sm tabular-nums text-aurum-text shrink-0">{amount}</span>
      )}
      <ChevronRight size={18} className="text-aurum-text-muted shrink-0" aria-hidden="true" />
    </button>
  );
}

function Step({ no, title, children }: { no: number; title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-body text-xs font-semibold uppercase tracking-wide text-aurum-text-muted">
        {no}. {title}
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
}: {
  gajianId: string;
  onOpen: (section: GajianSection) => void;
}) {
  const { tim, loading } = useGajianTimProgress(gajianId);
  const filledCount = tim.filter((t) => t.filled).length;

  return (
    <div className="space-y-5">
      <Step
        no={1}
        title={loading ? "Isi per tim" : `Isi per tim (${filledCount} dari 6 sudah diisi)`}
      >
        {tim.map((t) => (
          <Row
            key={t.key}
            onClick={() => onOpen(t.key)}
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
      <Step no={2} title="Tambahan & potongan kasbon">
        <Row
          onClick={() => onOpen("Tambahan")}
          label="Tambahan & potongan kasbon"
          detail="Petty cash, gas, ATK, lain-lain, potongan kasbon"
        />
      </Step>
      <Step no={3} title="Ringkasan & finalisasi">
        <Row
          onClick={() => onOpen("Ringkasan")}
          label="Ringkasan & finalisasi"
          detail="Cek total, finalisasi, lalu bagikan"
        />
      </Step>
    </div>
  );
}
