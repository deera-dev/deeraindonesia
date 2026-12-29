import { linkCls } from "../../../shared/lib/format";
import { useGajianTimProgress } from "../hooks";
import type { TimKey } from "../utils";

interface TimKosongProps {
  gajianId: string;
  onOpen?: (tim: TimKey) => void;
}

/** One line for teams without any entry, so nobody is forgotten before the lock. */
export default function TimKosong({ gajianId, onOpen }: TimKosongProps) {
  const { tim, loading } = useGajianTimProgress(gajianId);
  const empty = tim.filter((t) => !t.filled);
  if (loading || empty.length === 0) return null;
  return (
    <div className="rounded-[22px] bg-aurum-peach px-4 py-1.5 flex flex-wrap items-center gap-x-3">
      <span className="font-body text-sm font-bold text-aurum-on-tile">Belum diisi:</span>
      {empty.map((t) => (
        <button
          key={t.key}
          type="button"
          aria-label={`Isi ${t.key}`}
          onClick={() => onOpen?.(t.key)}
          className={`${linkCls} min-h-11 !text-aurum-on-tile decoration-aurum-on-tile`}
        >
          {t.key}
        </button>
      ))}
    </div>
  );
}
