export interface SheetFact {
  label: string;
  value: string;
  sub?: string | null;
}

/** The figures of a detail sheet, two beside each other. */
export default function SheetFacts({ facts }: { facts: SheetFact[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 font-body">
      {facts.map((f) => (
        <div
          key={f.label}
          className="min-w-0 rounded-[18px] bg-aurum-surface-raised p-3.5 text-aurum-text"
        >
          <dt className="text-sm font-bold text-aurum-text-muted">{f.label}</dt>
          <dd className="text-2xl font-extrabold leading-tight tabular-nums break-words">
            {f.value}
          </dd>
          {f.sub && <dd className="mt-0.5 text-sm text-aurum-text-muted">{f.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}
