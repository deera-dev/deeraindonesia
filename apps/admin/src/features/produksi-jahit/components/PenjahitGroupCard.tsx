import { Badge, Button } from "@deera/shared/components/aurum";
import type { JahitCard } from "../schema";
import {
  ageTone,
  BELUM_DIBAGIKAN,
  cardAgeDays,
  cardWarnaLabel,
  initials,
  type PenjahitGroup,
} from "../utils";

export default function PenjahitGroupCard({
  group,
  now,
  onRow,
  onBagikan,
  onPrintAll,
}: {
  group: PenjahitGroup;
  now?: Date;
  onRow: (card: JahitCard) => void;
  onBagikan?: (cards: JahitCard[]) => void;
  onPrintAll?: (cards: JahitCard[]) => void;
}) {
  const belum = group.key === BELUM_DIBAGIKAN;
  return (
    <section aria-label={group.nama} className="bg-aurum-surface rounded-[22px] p-3 space-y-2">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`w-9 h-9 shrink-0 rounded-full grid place-items-center font-body text-xs font-extrabold ${
            belum ? "bg-aurum-peach text-aurum-on-tile" : "bg-aurum-lime text-aurum-on-tile"
          }`}
        >
          {belum ? "?" : initials(group.nama)}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-body font-bold text-sm text-aurum-text break-words">{group.nama}</p>
          <p className="font-body text-xs text-aurum-text-muted">
            {group.cards.length} kartu · {group.totalQty} pcs
          </p>
        </div>
        {belum && onBagikan && (
          <Button size="sm" onClick={() => onBagikan(group.cards)}>
            Bagikan
          </Button>
        )}
      </div>
      <ul className="space-y-1">
        {group.cards.map((c) => {
          const days = cardAgeDays(c, now);
          const tone = ageTone(days);
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onRow(c)}
                className="w-full flex items-center gap-2 rounded-xl bg-aurum-surface-raised px-3 py-2 text-left"
              >
                <span className="flex-1 min-w-0 flex flex-col">
                  <span className="font-body text-xs text-aurum-text-muted">{c.kode_produk}</span>
                  <span className="font-body text-sm font-bold text-aurum-text">
                    {c.size} · {cardWarnaLabel(c.warna)}
                  </span>
                </span>
                <span className="shrink-0 font-body text-xs text-aurum-text-muted tabular-nums">
                  {c.qty} pcs
                </span>
                {days != null &&
                  (tone === "neutral" ? (
                    <span className="shrink-0 font-body text-xs text-aurum-text-muted tabular-nums">
                      {days} hr
                    </span>
                  ) : (
                    <Badge status={tone}>{days} hari</Badge>
                  ))}
              </button>
            </li>
          );
        })}
      </ul>
      {onPrintAll && group.cards.length > 1 && (
        <button
          type="button"
          onClick={() => onPrintAll(group.cards)}
          className="w-full rounded-xl py-2 font-body text-xs font-bold text-aurum-text-muted hover:text-aurum-text"
        >
          Cetak semua kartu ({group.cards.length})
        </button>
      )}
    </section>
  );
}
