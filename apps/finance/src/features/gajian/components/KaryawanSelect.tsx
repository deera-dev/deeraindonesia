import { inputCls } from "../../../shared/lib/format";
import { timLabel } from "../../karyawan";
import type { Karyawan } from "../../karyawan/schema";

const MAX_CHIPS = 12;

interface KaryawanSelectProps {
  value: string;
  onChange: (id: string) => void;
  list: Karyawan[];
  timFilter: string;
}

export default function KaryawanSelect({ value, onChange, list, timFilter }: KaryawanSelectProps) {
  const filtered = list.filter((k) => k.tim === timFilter);
  const opts = filtered.length > 0 ? filtered : list;

  if (filtered.length > 0 && filtered.length <= MAX_CHIPS) {
    return (
      <div role="radiogroup" aria-label="Karyawan" className="flex flex-wrap gap-2">
        {filtered.map((k) => {
          const active = value === k.id;
          return (
            <button
              key={k.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(k.id)}
              className={`min-h-11 px-4 rounded-full border font-body text-sm font-semibold transition ${
                active
                  ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                  : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-accent"
              }`}
            >
              {k.nama}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      <option value="">Pilih karyawan...</option>
      {opts.map((k) => (
        <option key={k.id} value={k.id}>
          {k.nama}
          {k.tim !== timFilter ? ` (${timLabel(k.tim)})` : ""}
        </option>
      ))}
    </select>
  );
}
