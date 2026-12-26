import { Tabs } from "@deera/shared/components/aurum";
import type { AnalyticsSectionGroup } from "../../constants";

export default function SectionNav({
  groups,
  activeKey,
  onSelect,
}: {
  groups: AnalyticsSectionGroup[];
  activeKey: string;
  onSelect: (key: string) => void;
}) {
  const group = groups.find((g) => g.items.some((i) => i.key === activeKey)) ?? groups[0]!;
  const active = group.items.find((i) => i.key === activeKey) ?? group.items[0]!;

  return (
    <div>
      <Tabs
        label="Kelompok dasbor"
        tabs={groups.map((g) => ({ value: g.key, label: g.label }))}
        value={group.key}
        onChange={(key) => {
          const next = groups.find((g) => g.key === key);
          if (next) onSelect(next.items[0]!.key);
        }}
      />
      <div className="px-4 py-3 md:px-8 space-y-2">
        {group.items.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={group.label}>
            {group.items.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={item.key === active.key}
                onClick={() => onSelect(item.key)}
                className={`min-h-11 px-4 rounded-full font-body text-sm font-semibold border transition ${
                  item.key === active.key
                    ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                    : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-accent"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        <p className="text-xs text-aurum-text-muted">{active.description}</p>
      </div>
    </div>
  );
}
