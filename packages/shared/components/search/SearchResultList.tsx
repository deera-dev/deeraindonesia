import { Clock } from "lucide-react";
import { useState } from "react";
import type { SearchGroup, SearchItem } from "../../features/search/hooks";
import { cldUrl } from "../../lib/cloudinary";

const FIRST_ITEMS = 5;
export const optionId = (key: string) => `search-option-${key}`;

export function visibleItems(group: SearchGroup, expanded: Record<string, boolean>) {
  return expanded[group.key] ? group.items : group.items.slice(0, FIRST_ITEMS);
}

export function useExpandedGroups(query: string) {
  const [state, setState] = useState<{ query: string; open: Record<string, boolean> }>({
    query,
    open: {},
  });
  const expanded = state.query === query ? state.open : {};
  const expand = (key: string) => setState({ query, open: { ...expanded, [key]: true } });
  return { expanded, expand };
}

function Row({
  item,
  isActive,
  onPick,
  onPoint,
}: {
  item: SearchItem;
  isActive: boolean;
  onPick: (item: SearchItem) => void;
  onPoint: (key: string) => void;
}) {
  return (
    <div
      id={optionId(item.key)}
      role="option"
      aria-selected={isActive}
      tabIndex={-1}
      onClick={() => onPick(item)}
      onKeyDown={(e) => e.key === "Enter" && onPick(item)}
      onMouseMove={() => !isActive && onPoint(item.key)}
      className={`flex items-center gap-3 min-h-14 px-3 py-2 rounded-2xl cursor-pointer ${
        isActive ? "bg-aurum-accent-soft" : ""
      }`}
    >
      {item.image ? (
        <img
          src={cldUrl(item.image, { width: 96 })}
          alt=""
          loading="lazy"
          className="w-10 h-10 shrink-0 rounded-xl object-cover bg-aurum-surface-raised"
        />
      ) : (
        <span
          aria-hidden="true"
          className="w-10 h-10 shrink-0 rounded-xl bg-aurum-surface-raised text-aurum-text-muted flex items-center justify-center"
        >
          <item.Icon size={20} />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block font-body text-[15px] font-semibold leading-snug text-aurum-text truncate">
          {item.title}
        </span>
        {item.detail && (
          <span className="block font-body text-sm leading-snug text-aurum-text-muted truncate">
            {item.detail}
          </span>
        )}
      </span>
      {item.badge && (
        <span className="shrink-0 px-2 py-0.5 rounded-full bg-aurum-surface-raised font-body text-xs font-semibold text-aurum-text-muted">
          {item.badge}
        </span>
      )}
    </div>
  );
}

export default function SearchResultList({
  groups,
  expanded,
  onExpand,
  activeKey,
  onPick,
  onPoint,
  onClearRecent,
}: {
  groups: SearchGroup[];
  expanded: Record<string, boolean>;
  onExpand: (key: string) => void;
  activeKey: string | null;
  onPick: (item: SearchItem) => void;
  onPoint: (key: string) => void;
  onClearRecent: () => void;
}) {
  return (
    <div id="search-results" role="listbox" aria-label="Hasil pencarian" className="space-y-4">
      {groups.map((group) => {
        const items = visibleItems(group, expanded);
        const hidden = group.items.length - items.length;
        return (
          <div key={group.key} role="group" aria-labelledby={`search-group-${group.key}`}>
            <div className="flex items-center justify-between gap-2 px-3 pb-1">
              <p
                id={`search-group-${group.key}`}
                className="flex items-center gap-1.5 font-body text-xs font-bold text-aurum-text-muted"
              >
                {group.key === "recent" && <Clock size={13} aria-hidden="true" />}
                {group.label}
              </p>
              {group.key === "recent" && (
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="min-h-8 px-2 font-body text-xs font-semibold text-aurum-text-muted underline hover:text-aurum-text"
                >
                  Hapus
                </button>
              )}
            </div>
            {items.map((item) => (
              <Row
                key={item.key}
                item={item}
                isActive={item.key === activeKey}
                onPick={onPick}
                onPoint={onPoint}
              />
            ))}
            {hidden > 0 && (
              <button
                type="button"
                onClick={() => onExpand(group.key)}
                className="min-h-11 px-3 font-body text-sm font-semibold text-aurum-accent"
              >
                Tampilkan {hidden} lagi
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
