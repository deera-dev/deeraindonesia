import { ChoiceChips } from "@deera/shared/components/aurum";
import { timLabel } from "../../karyawan";
import type { Karyawan } from "../../karyawan/schema";

interface KaryawanSelectProps {
  value: string;
  onChange: (id: string) => void;
  list: Karyawan[];
  timFilter: string;
}

export default function KaryawanSelect({ value, onChange, list, timFilter }: KaryawanSelectProps) {
  const team = list.filter((k) => k.tim === timFilter);
  const options = team.length > 0 ? team : list;

  if (options.length === 0) {
    return (
      <p className="font-body text-sm font-semibold text-aurum-text-muted">
        Belum ada karyawan {timLabel(timFilter)}.
      </p>
    );
  }
  return (
    <ChoiceChips
      label="Siapa?"
      options={options.map((k) => ({
        value: k.id,
        label: k.tim === timFilter ? k.nama : `${k.nama} (${timLabel(k.tim)})`,
      }))}
      value={[value]}
      onToggle={(id) => {
        if (id !== value) onChange(id);
      }}
    />
  );
}
