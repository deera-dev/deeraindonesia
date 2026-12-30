import type { Kasbon } from "../schema";
import { persenTerbayar } from "../utils";

/** How much of a kasbon is paid back, as a bar. */
export default function Terbayar({ k, className }: { k: Kasbon; className?: string }) {
  const persen = persenTerbayar(k);
  return (
    <div
      role="progressbar"
      aria-label="Sudah dibayar"
      aria-valuenow={persen}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`${className} h-1.5 rounded-full bg-aurum-surface-raised overflow-hidden`}
    >
      <div className="h-full rounded-full bg-aurum-accent" style={{ width: `${persen}%` }} />
    </div>
  );
}
