import { Button, Modal } from "@deera/shared/components/aurum";
import { warnaName } from "../../../shared/warna";
import type { RestockCard, RestockDetail } from "../schema";
import {
  chosenPicks,
  marketLabel,
  type RestockSelection,
  restockItemKey,
  restockTransferQty,
} from "../utils";

function notes(d: RestockDetail, market: string): string[] {
  const qty = restockTransferQty(d);
  return [
    d.menipis && qty === 0 ? "Gudang kosong, nggak bisa dibawa dari sini." : "",
    qty > 0 && qty < d.butuh
      ? `Gudang cuma ada ${d.gudangQty}, bisa kirim ${qty} dari butuh ${d.butuh}.`
      : "",
    d.hampirHabis
      ? `Stok sistem tinggal ${d.total} pcs. Kalau besok pindah pasar, bawa balik ke gudang dulu.`
      : "",
    (d.pendingQty ?? 0) > 0
      ? `${d.pendingQty} pcs sudah di transfer lain ke ${marketLabel(market)}, jangan dibuat dobel.`
      : "",
  ].filter(Boolean);
}

export default function ColorSheet({
  card,
  image,
  market,
  target,
  selected,
  onToggle,
  onPhoto,
  onClose,
}: {
  card: RestockCard;
  image: string | null | undefined;
  market: string;
  target: number;
  selected: RestockSelection;
  onToggle: (key: string) => void;
  onPhoto: (image: string) => void;
  onClose: () => void;
}) {
  const chosen = new Set(
    chosenPicks(card, selected).map((p) => restockItemKey(p.kode, p.size, p.warna)),
  );
  return (
    <Modal
      open
      dock
      compact
      closeOnBack
      photo={image ?? null}
      title={card.kode}
      subtitle={`Target ${target} per warna di ${marketLabel(market)}`}
      onClose={onClose}
      footer={
        <>
          {image && (
            <Button
              variant="outline"
              onClick={() => onPhoto(image)}
              aria-label={`Lihat foto ${card.kode}`}
            >
              Lihat foto
            </Button>
          )}
          <Button className="flex-1" onClick={onClose}>
            Selesai
          </Button>
        </>
      }
    >
      <div className="divide-y divide-aurum-border">
        {card.details.map((d) => {
          const qty = restockTransferQty(d);
          const label = d.warna ? `${d.size} · ${d.warna}` : d.size;
          const key = restockItemKey(card.kode, d.size, d.warna);
          return (
            <label
              key={key}
              className={`flex items-center gap-3 py-2.5 min-h-14 font-body ${qty > 0 ? "" : "opacity-70"}`}
            >
              {qty > 0 ? (
                <input
                  type="checkbox"
                  className="w-6 h-6 shrink-0 accent-aurum-accent"
                  checked={chosen.has(key)}
                  onChange={() => onToggle(key)}
                  aria-label={`Tambahkan ${card.kode} ${label} ke transfer`}
                />
              ) : (
                <span aria-hidden="true" className="w-6 shrink-0" />
              )}
              <span className="flex-1 min-w-0">
                <span className="block text-base font-bold text-aurum-text">
                  {d.size}
                  {d.warna && `, ${warnaName(d.warna)}`}
                </span>
                <span className="block text-sm font-semibold tabular-nums text-aurum-text-muted">
                  {marketLabel(market)} {d.marketQty}, Gudang {d.gudangQty}
                  {d.otherMarket && `, ${marketLabel(d.otherMarket)} ${d.otherQty}`}
                </span>
                {notes(d, market).map((n) => (
                  <span key={n} className="block text-sm font-semibold text-aurum-warning">
                    {n}
                  </span>
                ))}
              </span>
              <span className="shrink-0 text-right text-[15px] font-extrabold tabular-nums text-aurum-text">
                {!d.menipis ? "Cukup" : qty > 0 ? `Bawa ${qty}` : `Butuh ${d.butuh}`}
              </span>
            </label>
          );
        })}
      </div>
    </Modal>
  );
}
