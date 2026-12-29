import { InfoTip, OneLineChips, Tabs } from "@deera/shared/components/aurum";
import type { AnalyticsSectionGroup } from "../../constants";

interface SectionNavProps {
  groups: AnalyticsSectionGroup[];
  activeKey: string;
  onSelect: (key: string) => void;
}

function findActive(groups: AnalyticsSectionGroup[], activeKey: string) {
  const group = groups.find((g) => g.items.some((i) => i.key === activeKey)) ?? groups[0]!;
  const active = group.items.find((i) => i.key === activeKey) ?? group.items[0]!;
  return { group, active };
}

export function SectionTabs({ groups, activeKey, onSelect }: SectionNavProps) {
  return (
    <Tabs
      label="Kelompok dasbor"
      tabs={groups.map((g) => ({ value: g.key, label: g.label }))}
      value={findActive(groups, activeKey).group.key}
      onChange={(key) => {
        const next = groups.find((g) => g.key === key);
        if (next) onSelect(next.items[0]!.key);
      }}
    />
  );
}

export function SectionChips({ groups, activeKey, onSelect }: SectionNavProps) {
  const { group, active } = findActive(groups, activeKey);
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 min-w-0">
        {group.items.length > 1 ? (
          <OneLineChips
            mode="pressed"
            label={group.label}
            value={active.key}
            onChange={onSelect}
            items={group.items.map((item) => ({ value: item.key, label: item.label }))}
          />
        ) : (
          <p className="font-body text-base font-bold text-aurum-text">{active.label}</p>
        )}
      </div>
      <span className="shrink-0 pr-1 [&_[role=tooltip]]:left-auto [&_[role=tooltip]]:right-0 [&_[role=tooltip]]:translate-x-0">
        <InfoTip text={active.description} label={`Penjelasan ${active.label}`} />
      </span>
    </div>
  );
}
