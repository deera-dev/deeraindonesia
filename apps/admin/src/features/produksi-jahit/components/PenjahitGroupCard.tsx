import { Badge, Button, PhotoThumb } from "@deera/shared/components/aurum";
import { ChevronDown, Printer } from "lucide-react";
import { useState } from "react";
import type { JahitCard, KodeGroup } from "../schema";
import {
  ageTone,
  BELUM_DIBAGIKAN,
  cardAgeDays,
  cardWarnaLabel,
  groupCardsByKode,
  initials,
  type PenjahitGroup,
  statusLabel,
} from "../utils";

type Photos = Map<string, string | null>;

function KodeBlock({
  group,
  photo,
  now,
  showStatus,
  onRow,
  onBagikan,
  onPrintAll,
  defaultOpen,
}: {
  group: KodeGroup;
  photo?: string | null;
  defaultOpen: boolean;
  now?: Date;
  showStatus?: boolean;
  onRow: (card: JahitCard) => void;
  onBagikan?: (cards: JahitCard[]) => void;
  onPrintAll?: (cards: JahitCard[]) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl bg-aurum-surface-raised">
      <div className="flex items-center gap-1 pl-1.5 pr-1 py-1">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex-1 min-w-0 flex items-center gap-2 py-1 text-left"
        >
          <PhotoThumb photo={photo} compact />
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="font-body text-sm font-bold text-aurum-text">{group.kode}</span>
            <span className="font-body text-xs text-aurum-text-muted">
              {group.cards.length} kartu · {group.totalQty} pcs
            </span>
          </span>
          <ChevronDown
            size={18}
            aria-hidden
            className={`shrink-0 text-aurum-text-muted transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
        {onPrintAll && (
          <button
            type="button"
            onClick={() => onPrintAll(group.cards)}
            aria-label={`Cetak semua kartu ${group.kode}`}
            className="w-11 h-11 shrink-0 grid place-items-center rounded-full text-aurum-text-muted hover:text-aurum-text"
          >
            <Printer size={18} aria-hidden />
          </button>
        )}
        {onBagikan && (
          <Button size="sm" onClick={() => onBagikan(group.cards)}>
            Bagikan
          </Button>
        )}
      </div>
      {open && (
        <ul className="space-y-1 px-1 pb-1">
          {group.cards.map((c) => {
            const days = cardAgeDays(c, now);
            const tone = ageTone(days);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onRow(c)}
                  className="w-full flex items-center gap-2 rounded-lg bg-aurum-surface px-3 py-2 text-left"
                >
                  <span className="flex-1 min-w-0 font-body text-sm font-bold text-aurum-text">
                    {c.size} · {cardWarnaLabel(c.warna)}
                    {showStatus && c.karyawan_id && (
                      <span
                        className={`block text-xs font-semibold ${c.status === "ready_finishing" ? "text-aurum-success" : "text-aurum-text-muted"}`}
                      >
                        {statusLabel(c.status)}
                      </span>
                    )}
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
      )}
    </div>
  );
}

export default function PenjahitGroupCard({
  group,
  photos,
  now,
  showStatus,
  onRow,
  onBagikan,
  onPrintAll,
}: {
  group: PenjahitGroup;
  photos?: Photos;
  now?: Date;
  showStatus?: boolean;
  onRow: (card: JahitCard) => void;
  onBagikan?: (cards: JahitCard[]) => void;
  onPrintAll?: (cards: JahitCard[]) => void;
}) {
  const belum = group.key === BELUM_DIBAGIKAN;
  const kodes = groupCardsByKode(group.cards);
  return (
    <section
      aria-label={group.nama}
      className="bg-aurum-surface rounded-[22px] p-3 space-y-2 lg:!mb-3 lg:break-inside-avoid"
    >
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
            {kodes.length} kode · {group.cards.length} kartu · {group.totalQty} pcs
          </p>
        </div>
      </div>
      <div className="space-y-1">
        {kodes.map((k) => (
          <KodeBlock
            key={k.kode}
            group={k}
            photo={photos?.get(k.kode)}
            defaultOpen={!belum}
            now={now}
            showStatus={showStatus}
            onRow={onRow}
            onBagikan={belum ? onBagikan : undefined}
            onPrintAll={onPrintAll}
          />
        ))}
      </div>
    </section>
  );
}
