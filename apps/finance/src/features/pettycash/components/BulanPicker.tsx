import { ChevronLeft, ChevronRight } from "lucide-react";
import { linkCls } from "../../../shared/lib/format";
import { geserBulan, namaBulan } from "../utils";

interface BulanPickerProps {
  /** null means every month. */
  value: string | null;
  current: string;
  onChange: (bulan: string | null) => void;
}

const arrowCls =
  "w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-aurum-text hover:bg-aurum-surface-raised disabled:opacity-30";

/** Steps through the months, with a way to see all of them. */
export default function BulanPicker({ value, current, onChange }: BulanPickerProps) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-aurum-surface pl-1 pr-4">
      <button
        type="button"
        aria-label="Bulan sebelumnya"
        disabled={!value}
        onClick={() => value && onChange(geserBulan(value, -1))}
        className={arrowCls}
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <span className="flex-1 min-w-0 text-center font-body text-base font-bold text-aurum-text">
        {value ? namaBulan(value) : "Semua bulan"}
      </span>
      <button
        type="button"
        aria-label="Bulan berikutnya"
        disabled={!value || value >= current}
        onClick={() => value && onChange(geserBulan(value, 1))}
        className={arrowCls}
      >
        <ChevronRight size={20} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onChange(value ? null : current)}
        className={`${linkCls} min-h-11 shrink-0`}
      >
        {value ? "Semua" : "Per bulan"}
      </button>
    </div>
  );
}
