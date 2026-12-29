import { Button } from "@deera/shared/components/aurum";
import { WhatsApp } from "../../../shared/components/WhatsApp";
import type { BlastTarget } from "../schema";

export default function NextTargetCard({
  target,
  position,
  total,
  busy,
  onKirim,
  onLewati,
}: {
  target: BlastTarget;
  position: number;
  total: number;
  busy: boolean;
  onKirim: (target: BlastTarget) => void;
  onLewati: (target: BlastTarget) => void;
}) {
  return (
    <section
      aria-label="Penerima berikutnya"
      className="rounded-[22px] bg-aurum-surface-raised p-4 space-y-3 font-body"
    >
      <div>
        <p className="text-sm font-bold text-aurum-text-muted">
          Berikutnya, {position} dari {total}
        </p>
        <p className="text-xl font-extrabold leading-snug text-aurum-text break-words">
          {target.nama}
        </p>
        <p
          className={`text-sm font-semibold ${target.no_hp ? "text-aurum-text-muted" : "text-aurum-warning"}`}
        >
          {target.no_hp || "Belum ada no HP, jadi cuma bisa dilewati."}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" disabled={busy} onClick={() => onLewati(target)}>
          Lewati
        </Button>
        <button
          type="button"
          onClick={() => onKirim(target)}
          disabled={!target.no_hp || busy}
          className="flex-1 min-h-12 inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] text-base font-extrabold text-black hover:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <WhatsApp className="w-5 h-5" />
          Kirim WA
        </button>
      </div>
    </section>
  );
}
