import {
  Fold,
  fieldInputClass,
  fieldLabelClass,
  NumberField,
} from "@deera/shared/components/aurum";
import { useId } from "react";
import { fmtTanggal } from "../utils";

export const cardCls = "bg-aurum-surface rounded-[22px] p-4 space-y-5";

export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={fieldInputClass}
      />
    </div>
  );
}

export function NoteField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={fieldLabelClass}>
        Catatan
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={fieldInputClass}
      />
    </div>
  );
}

export function WageField({
  value,
  otomatis,
  onChange,
}: {
  value: string;
  /** Filled from the vendor's last wage. */
  otomatis: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={fieldLabelClass}>
        Upah per pcs, boleh nyusul
      </label>
      <NumberField
        kind="money"
        id={id}
        min={0}
        value={value}
        onChange={onChange}
        placeholder="Belum sepakat? Kosongin aja"
        className={fieldInputClass}
      />
      {otomatis && (
        <p className="mt-2 font-body text-sm text-aurum-text-muted">
          Dari upah terakhir vendor ini, bisa diubah.
        </p>
      )}
    </div>
  );
}

/** Date and note, closed because today and no note is the usual case. */
export function DateNoteFold({
  dateLabel,
  date,
  onDate,
  estimasi,
  onEstimasi,
  note,
  onNote,
}: {
  dateLabel: string;
  date: string;
  onDate: (value: string) => void;
  estimasi?: string;
  onEstimasi?: (value: string) => void;
  note: string;
  onNote: (value: string) => void;
}) {
  return (
    <Fold title="Tanggal dan catatan" summary={fmtTanggal(date)}>
      <div className="space-y-4">
        <DateField label={dateLabel} value={date} onChange={onDate} />
        {onEstimasi && (
          <DateField label="Perkiraan balik" value={estimasi ?? ""} onChange={onEstimasi} />
        )}
        <NoteField value={note} onChange={onNote} />
      </div>
    </Fold>
  );
}
