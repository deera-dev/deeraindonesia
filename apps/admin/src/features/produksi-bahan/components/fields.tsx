import {
  choiceChipClass,
  FilterBar,
  Fold,
  fieldInputClass,
  fieldLabelClass,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { type ReactNode, useId, useState } from "react";
import type { BahanDraft } from "../hooks";
import { fmtDateShort, type KnownBahan } from "../utils";

export const cardCls = "bg-aurum-surface rounded-[22px] p-4 space-y-4";

/** Who and when at the side, the fabrics in the middle. Wide enough for three columns from 2xl. */
export const formGridCls =
  "max-w-5xl lg:max-w-none space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:grid-rows-[auto_1fr] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-4 lg:items-start";
export const formMainCls = "lg:col-start-2 lg:row-start-1 lg:row-span-2";

export const SATUAN = ["meter", "yard", "cm", "kg", "lembar", "roll"];
const SHOWN = 8;

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 font-body text-sm text-aurum-text-muted">{hint}</p>}
    </div>
  );
}

/** Fabrics used before as chips; the rest behind "Bahan lain". */
export function KnownBahanChips({
  known,
  value,
  onPick,
  onOther,
}: {
  known: KnownBahan[];
  /** Key of the chosen fabric. */
  value: string;
  onPick: (b: KnownBahan) => void;
  onOther: () => void;
}) {
  const [isAll, setIsAll] = useState(false);
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const list = isAll ? known.filter((b) => b.key.includes(q)) : known.slice(0, SHOWN);
  const chosen = known.find((b) => b.key === value);
  const shown = chosen && !list.includes(chosen) ? [chosen, ...list] : list;

  if (known.length === 0) return null;
  return (
    <div role="group" aria-label="Bahan apa?">
      <span aria-hidden="true" className={fieldLabelClass}>
        Bahan apa?
      </span>
      {isAll && (
        <div className="mb-2 [&_input]:!bg-aurum-surface-raised">
          <FilterBar search={search} onSearch={setSearch} placeholder="Cari bahan" />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {shown.map((b) => (
          <button
            key={b.key}
            type="button"
            aria-pressed={b.key === value}
            onClick={() => onPick(b)}
            className={choiceChipClass(b.key === value)}
          >
            {b.kode_bahan ? `${b.nama_bahan} ` : b.nama_bahan}
            {b.kode_bahan && <span className="font-semibold opacity-75">{b.kode_bahan}</span>}
          </button>
        ))}
        {!isAll && known.length > SHOWN && (
          <button type="button" onClick={() => setIsAll(true)} className={choiceChipClass(false)}>
            Lihat semua, {known.length}
          </button>
        )}
        <button type="button" onClick={onOther} className={choiceChipClass(false)}>
          + Bahan baru
        </button>
      </div>
    </div>
  );
}

/** Closed because today, four months and no note is the usual case. */
export function DueFold({ draft }: { draft: BahanDraft }) {
  const isWide = useWideScreen(TABLE_WIDTH);
  const isToday = draft.tanggal === localDateStr();
  return (
    <Fold
      title="Tanggal dan catatan"
      summary={`${isToday ? "Hari ini" : fmtDateShort(draft.tanggal)}, tempo ${fmtDateShort(draft.jatuhTempo)}`}
      defaultOpen={isWide}
    >
      <div className="space-y-4">
        <Field label="Tanggal terima">
          {(id) => (
            <input
              id={id}
              type="date"
              value={draft.tanggal}
              onChange={(e) => draft.setTanggal(e.target.value)}
              className={fieldInputClass}
            />
          )}
        </Field>
        <Field label="Jatuh tempo" hint="Otomatis 4 bulan dari tanggal terima">
          {(id) => (
            <input
              id={id}
              type="date"
              value={draft.jatuhTempo}
              onChange={(e) => draft.setJatuhTempo(e.target.value)}
              className={fieldInputClass}
            />
          )}
        </Field>
        <Field label="Catatan buat semua bahan ini">
          {(id) => (
            <textarea
              id={id}
              rows={2}
              value={draft.catatan}
              onChange={(e) => draft.setCatatan(e.target.value)}
              className={`${fieldInputClass} py-3`}
            />
          )}
        </Field>
      </div>
    </Fold>
  );
}
