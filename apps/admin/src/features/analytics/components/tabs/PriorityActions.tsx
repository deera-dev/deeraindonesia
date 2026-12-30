import { GroupLabel } from "@deera/shared/components/aurum";
import type { PrioritizedQuickActions, QuickActionTarget } from "../../schema";

const PRIORITY: {
  key: keyof PrioritizedQuickActions;
  title: string;
  dot: string;
}[] = [
  { key: "tinggi", title: "Prioritas Tinggi", dot: "bg-aurum-danger" },
  { key: "sedang", title: "Prioritas Sedang", dot: "bg-aurum-warning" },
  { key: "rendah", title: "Prioritas Rendah", dot: "bg-aurum-success" },
];

export default function PriorityActions({
  actions,
  onOpen,
}: {
  actions: PrioritizedQuickActions;
  onOpen: (target: QuickActionTarget) => void;
}) {
  const groups = PRIORITY.filter((p) => actions[p.key].length > 0);
  if (groups.length === 0) {
    return (
      <div className="rounded-[22px] bg-aurum-success-soft px-4 py-5 text-center font-body">
        <p className="text-base font-bold text-aurum-success">Kondisi bisnis Anda sedang baik.</p>
        <p className="text-sm text-aurum-text">
          Tidak ada tindakan mendesak yang perlu dilakukan saat ini.
        </p>
      </div>
    );
  }
  const alone = groups.length === 1;
  return (
    <div
      className={
        alone
          ? ""
          : "lg:grid lg:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] lg:gap-3 lg:items-start"
      }
    >
      {groups.map(({ key, title, dot }) => (
        <div key={key}>
          <GroupLabel>
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className={`w-2.5 h-2.5 rounded-full ${dot}`} />
              {title}
            </span>
          </GroupLabel>
          <ul
            className={`rounded-[22px] bg-aurum-surface divide-y divide-aurum-border ${alone ? "lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:divide-y-0" : ""}`}
          >
            {actions[key].map((it) => (
              <li key={it.label}>
                <button
                  type="button"
                  onClick={() => onOpen(it.to)}
                  className="w-full min-h-14 px-4 py-2.5 flex items-center gap-3 text-left font-body"
                >
                  <span className="flex-1 min-w-0">
                    <span className="block text-base font-semibold leading-snug text-aurum-text break-words">
                      {it.label}
                    </span>
                    {it.detail && (
                      <span className="block text-sm text-aurum-text-muted break-words">
                        {it.detail}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-sm font-bold text-aurum-accent underline underline-offset-4">
                    Lihat
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
