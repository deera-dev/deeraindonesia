import { ChevronRight } from "lucide-react";

export interface Angka {
  label: string;
  value: string;
  note?: string;
  minus?: boolean;
  onOpen?: () => void;
}

export default function AngkaList({ items }: { items: Angka[] }) {
  return (
    <ul className="rounded-[22px] bg-aurum-surface divide-y divide-aurum-border overflow-hidden">
      {items.map((a) => (
        <li key={a.label}>
          <button
            type="button"
            onClick={a.onOpen}
            disabled={!a.onOpen}
            className="w-full min-h-14 px-4 py-2.5 flex items-center gap-2 text-left font-body"
          >
            <span className="flex-1 min-w-0">
              <span className="block text-base font-bold text-aurum-text">{a.label}</span>
              {a.note && <span className="block text-sm text-aurum-text-muted">{a.note}</span>}
            </span>
            <span
              className={`text-base font-extrabold tabular-nums whitespace-nowrap ${
                a.minus ? "text-aurum-danger" : "text-aurum-text"
              }`}
            >
              {a.value}
            </span>
            {a.onOpen && (
              <ChevronRight size={18} aria-hidden="true" className="text-aurum-text-muted" />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
