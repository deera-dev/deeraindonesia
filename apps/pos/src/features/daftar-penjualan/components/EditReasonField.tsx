import { ChoiceChips, fieldInputClass } from "@deera/shared/components/aurum";
import { EDIT_REASONS, pickedReasons, toggleReason } from "../utils";

export default function EditReasonField({
  note,
  onChange,
}: {
  note: string;
  onChange: (note: string) => void;
}) {
  return (
    <section className="space-y-2">
      <ChoiceChips
        label="Alasan perubahan (boleh kosong)"
        options={EDIT_REASONS.map((r) => ({ value: r, label: r }))}
        value={pickedReasons(note)}
        onToggle={(reason) => onChange(toggleReason(note, reason))}
      />
      <input
        type="text"
        aria-label="Alasan perubahan"
        value={note}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Contoh: harga salah ketik"
        className={fieldInputClass}
      />
    </section>
  );
}
