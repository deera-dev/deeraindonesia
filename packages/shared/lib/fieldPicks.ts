/** Choices a page offers on our text keyboard while one of its fields is in use. */
export interface FieldPick {
  label: string;
  /** Tells two equal labels apart, e.g. the end of a phone number. */
  note?: string;
  /** Fills more than this field; without it the label is typed. */
  onPick?: () => void;
}

const CHANGED = "fieldpicks";
const picksOf = new WeakMap<EventTarget, FieldPick[]>();

const names = (picks: FieldPick[]) => JSON.stringify(picks.map((p) => [p.label, p.note]));

export const fieldPicks = (field: EventTarget): FieldPick[] | null => picksOf.get(field) ?? null;

export function setFieldPicks(field: EventTarget, picks: FieldPick[]) {
  const before = picksOf.get(field);
  picksOf.set(field, picks);
  if (!before || names(before) !== names(picks)) field.dispatchEvent(new Event(CHANGED));
}

export function onFieldPicks(field: EventTarget, listener: () => void): () => void {
  field.addEventListener(CHANGED, listener);
  return () => field.removeEventListener(CHANGED, listener);
}

/** People as choices; the end of the phone number tells two equal names apart. */
export function personPicks<T extends { nama: string; no_hp?: string | null }>(
  people: T[],
  onPick: (person: T) => void,
): FieldPick[] {
  const name = (p: T) => p.nama.trim().toLowerCase();
  return people.map((p) => ({
    label: p.nama,
    note:
      people.filter((other) => name(other) === name(p)).length > 1
        ? p.no_hp?.slice(-4) || undefined
        : undefined,
    onPick: () => onPick(p),
  }));
}
