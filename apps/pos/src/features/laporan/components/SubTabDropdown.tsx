import { useEffect, useRef, useState } from "react";
import { type LaporanSubTab, SUB_TABS, type SubTabMeta } from "../subTabs";

function TabIcon({ paths, className = "w-4 h-4" }: { paths: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths.split("|").map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export default function SubTabDropdown({
  subTab,
  setSubTab,
}: {
  subTab: LaporanSubTab;
  setSubTab: (subTab: LaporanSubTab) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const active = SUB_TABS.find((t) => t.key === subTab) ?? (SUB_TABS[0] as SubTabMeta);

  return (
    <div
      className="flex-shrink-0 bg-aurum-surface border-b border-aurum-border px-3 py-2"
      ref={ref}
    >
      <div className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          className={`w-full flex items-center justify-between gap-2 px-4 h-11 border transition text-sm font-semibold ${
            open
              ? "bg-aurum-accent text-aurum-on-accent border-aurum-accent"
              : "bg-aurum-surface-raised text-aurum-text border-aurum-border hover:border-aurum-accent hover:text-aurum-accent"
          }`}
        >
          <span className="flex items-center gap-2">
            <TabIcon paths={active.paths} />
            <span className="uppercase tracking-[0.08em] text-xs">{active.label}</span>
          </span>
          <span
            className={`flex-shrink-0 text-xs transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          >
            ▾
          </span>
        </button>

        {open && (
          <div className="absolute top-full left-0 right-0 z-20 mt-1 bg-aurum-surface border border-aurum-border shadow-xl overflow-hidden">
            {SUB_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setSubTab(t.key);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition border-b border-aurum-border last:border-0 ${
                  subTab === t.key
                    ? "bg-aurum-accent-soft text-aurum-accent font-semibold"
                    : "text-aurum-text hover:bg-aurum-surface-raised hover:text-aurum-text"
                }`}
              >
                <TabIcon paths={t.paths} />
                <span className="uppercase tracking-[0.06em] text-xs">{t.label}</span>
                {subTab === t.key && <span className="ml-auto text-aurum-accent font-bold">✓</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
