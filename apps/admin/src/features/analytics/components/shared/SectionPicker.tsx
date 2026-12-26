import { useState } from "react";
import BottomSheet from "../../../../shared/components/BottomSheet";
import type { AnalyticsSectionGroup, AnalyticsTabItem } from "../../constants";

function ChevronIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 flex-shrink-0" aria-hidden="true">
      <path
        d="M5 7.5L10 12.5L15 7.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className="w-4 h-4 flex-shrink-0 text-aurum-accent"
      aria-hidden="true"
    >
      <path
        d="M4 10.5L8 14.5L16 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SectionRow({
  item,
  active,
  onClick,
  pinned,
}: {
  item: AnalyticsTabItem;
  active: boolean;
  onClick: () => void;
  pinned?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`w-full text-left flex items-start gap-3 px-3.5 py-3 border transition ${
        active
          ? "border-aurum-accent bg-aurum-accent/10"
          : "border-aurum-border hover:border-aurum-border bg-aurum-surface"
      } ${pinned ? "mb-4" : ""}`}
    >
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm sm:text-base font-semibold break-words ${active ? "text-aurum-accent" : "text-aurum-text"}`}
        >
          {item.label}
        </p>
        {item.description && (
          <p className="text-xs text-aurum-text-muted leading-snug break-words mt-0.5">
            {item.description}
          </p>
        )}
      </div>
      {active && <CheckIcon />}
    </button>
  );
}

export default function SectionPicker({
  groups,
  activeKey,
  onSelect,
}: {
  groups: AnalyticsSectionGroup[];
  activeKey: string;
  onSelect: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const pinnedGroup = groups.find((g) => g.groupLabel == null);
  const labeledGroups = groups.filter((g) => g.groupLabel != null);
  const allItems = groups.flatMap((g) => g.items);
  const activeItem = allItems.find((i) => i.key === activeKey);

  function pick(key: string) {
    onSelect(key);
    setOpen(false);
  }

  return (
    <div className="px-4 py-2.5 md:px-8 border-t border-aurum-border">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="md:hidden w-full flex items-center justify-between gap-3 px-3.5 py-2.5 border border-aurum-border bg-aurum-surface hover:border-aurum-accent transition"
      >
        <div className="min-w-0 text-left">
          <p className="text-[10px] tracking-[0.15em] uppercase text-aurum-text-muted">
            Halaman Saat Ini
          </p>
          <p className="text-sm sm:text-base font-semibold text-aurum-text break-words">
            {activeItem?.label ?? "Pilih Halaman"}
          </p>
        </div>
        <span className="flex items-center gap-1 flex-shrink-0 text-aurum-text-muted">
          <span className="text-[11px] tracking-[0.1em] uppercase hidden sm:inline">
            Ganti Halaman
          </span>
          <ChevronIcon />
        </span>
      </button>

      <div className="hidden md:flex md:flex-wrap md:gap-2">
        {pinnedGroup?.items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => pick(item.key)}
            aria-current={item.key === activeKey ? "page" : undefined}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.06em] border transition ${
              item.key === activeKey
                ? "bg-aurum-accent text-aurum-on-accent border-aurum-accent"
                : "border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-text"
            }`}
          >
            {item.label}
          </button>
        ))}
        {pinnedGroup && labeledGroups.length > 0 && (
          <span className="w-px bg-aurum-border mx-1" aria-hidden="true" />
        )}
        {labeledGroups.map((g, gi) => (
          <div key={g.groupLabel ?? gi} className="flex flex-wrap gap-2">
            {g.items.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => pick(item.key)}
                aria-current={item.key === activeKey ? "page" : undefined}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.06em] border transition ${
                  item.key === activeKey
                    ? "bg-aurum-accent text-aurum-on-accent border-aurum-accent"
                    : "border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-text"
                }`}
              >
                {item.label}
              </button>
            ))}
            {gi < labeledGroups.length - 1 && (
              <span className="w-px bg-aurum-border mx-1" aria-hidden="true" />
            )}
          </div>
        ))}
      </div>

      {open && (
        <BottomSheet title="Pilih Halaman" onClose={() => setOpen(false)}>
          {pinnedGroup && (
            <div>
              {pinnedGroup.items.map((item) => (
                <SectionRow
                  key={item.key}
                  item={item}
                  active={item.key === activeKey}
                  onClick={() => pick(item.key)}
                  pinned
                />
              ))}
            </div>
          )}
          <div className="space-y-5">
            {labeledGroups.map((g) => (
              <div key={g.groupLabel ?? ""}>
                <h3 className="text-[11px] font-editorial tracking-[0.15em] uppercase text-aurum-text-muted mb-2">
                  {g.groupLabel}
                </h3>
                <div className="space-y-2">
                  {g.items.map((item) => (
                    <SectionRow
                      key={item.key}
                      item={item}
                      active={item.key === activeKey}
                      onClick={() => pick(item.key)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div
            className="pb-6"
            style={{ paddingBottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
            aria-hidden="true"
          />
        </BottomSheet>
      )}
    </div>
  );
}
