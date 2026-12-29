import type { ProductAchievementRow } from "../../schema";
import { BADGE_META, type describeBadgeHistory } from "../../utils";
import BadgeIcon from "../BadgeIcon";

const note = "block text-sm text-aurum-text-muted";

/** Why the product has its badge, the badges it had before, and the monthly winners. */
export default function BadgeStory({
  badge,
  reason,
  history,
  achievements,
}: {
  badge: string | null;
  reason: string | null;
  history: ReturnType<typeof describeBadgeHistory>;
  achievements: ProductAchievementRow[];
}) {
  const bm = badge ? BADGE_META[badge] : null;
  return (
    <div className="space-y-4 font-body text-[15px] text-aurum-text">
      {bm && (
        <p data-testid="badge-reason">
          <strong className="font-extrabold">
            {bm.tier}, {bm.label}
          </strong>
          <span className={note}>{reason ?? `${bm.hint}, 30 hari terakhir`}</span>
        </p>
      )}
      {history.length > 0 && (
        <div data-testid="badge-history" className="space-y-2">
          <h3 className="text-sm font-bold text-aurum-text-muted">Riwayat lencana</h3>
          {history.map((h) => (
            <p key={h.badge}>
              <strong className={h.current ? "font-extrabold text-aurum-accent" : "font-bold"}>
                {h.tier}, {h.label}
              </strong>
              <span className={note}>{h.text}</span>
              {h.reason && <span className="block text-sm">{h.reason}</span>}
            </p>
          ))}
        </div>
      )}
      {achievements.length > 0 && (
        <div data-testid="achievements" className="space-y-2">
          <h3 className="text-sm font-bold text-aurum-text-muted">Juara bulanan</h3>
          {achievements.map((a) => (
            <div key={a.month + a.badge} className="flex items-start gap-2">
              <span
                className={`mt-0.5 w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-white ${BADGE_META[a.badge]!.bg}`}
              >
                <BadgeIcon name={a.badge} className="w-3.5 h-3.5" />
              </span>
              <p>
                <strong className="font-bold">
                  {BADGE_META[a.badge]!.tier}, {BADGE_META[a.badge]!.label}, {a.label}
                </strong>
                {a.detail && <span className={note}>{a.detail}</span>}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
