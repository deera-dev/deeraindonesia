import { ChipSelect } from "@deera/shared/components/aurum";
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
      <ChipSelect
        label="Karyawan"
        value={value || null}
        onChange={onChange}
        items={filtered.map((k) => ({ value: k.id, label: k.nama }))}
      />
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
