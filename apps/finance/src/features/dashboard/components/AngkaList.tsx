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
    <ul className="rounded-[22px] bg-aurum-surface divide-y divide-aurum-border overflow-hidden lg:col-span-2 lg:grid lg:grid-cols-3 lg:gap-4 lg:rounded-none lg:bg-transparent lg:divide-y-0">
      {items.map((a) => (
        <li key={a.label} className="lg:rounded-[22px] lg:bg-aurum-surface">
          <button
            type="button"
            onClick={a.onOpen}
            disabled={!a.onOpen}
            className="w-full min-h-14 px-4 py-2.5 flex items-center gap-2 text-left font-body lg:relative lg:h-full lg:min-h-[132px] lg:p-5 lg:flex-col lg:items-start lg:gap-1"
          >
            <span className="flex-1 min-w-0 lg:contents">
              <span className="block text-base font-bold text-aurum-text lg:pr-8">{a.label}</span>
              {a.note && (
                <span className="block text-sm text-aurum-text-muted lg:order-last">{a.note}</span>
              )}
            </span>
            <span
              className={`text-base lg:text-[28px] lg:leading-tight font-extrabold tabular-nums whitespace-nowrap ${
                a.minus ? "text-aurum-danger" : "text-aurum-text"
              }`}
            >
              {a.value}
            </span>
            {a.onOpen && (
              <ChevronRight
                size={18}
                aria-hidden="true"
                className="text-aurum-text-muted lg:absolute lg:right-4 lg:top-5"
              />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
