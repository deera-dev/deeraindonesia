import { Modal } from "@deera/shared/components/aurum";
import type { JahitCard } from "../schema";
import { cardWarnaLabel, statusLabel } from "../utils";

export interface CardAction {
  key: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

export function cardActions(
  card: JahitCard,
  h: {
    onSetor: (c: JahitCard) => void;
    onBagikan: (c: JahitCard) => void;
    onLepas: (c: JahitCard) => void;
    onBatalSetor: (c: JahitCard) => void;
    onSelesai: (c: JahitCard) => void;
    onPrint: (c: JahitCard) => void;
  },
): CardAction[] {
  const list: CardAction[] = [];
  if (card.status === "ready_finishing") {
    list.push({ key: "batal", label: "Batalkan setoran", onClick: () => h.onBatalSetor(card) });
  } else if (card.karyawan_id) {
    list.push({ key: "setor", label: "Setor", onClick: () => h.onSetor(card) });
    list.push({ key: "ganti", label: "Ganti penjahit", onClick: () => h.onBagikan(card) });
    list.push({ key: "lepas", label: "Belum dibagikan", onClick: () => h.onLepas(card) });
  } else {
    list.push({ key: "bagikan", label: "Bagikan", onClick: () => h.onBagikan(card) });
    list.push({ key: "setor", label: "Setor tanpa dibagikan", onClick: () => h.onSetor(card) });
  }
  list.push({ key: "cetak", label: "Cetak kartu", onClick: () => h.onPrint(card) });
  list.push({ key: "selesai", label: "Tandai selesai", onClick: () => h.onSelesai(card) });
  return list;
}

export default function CardActionSheet({
  card,
  actions,
  onClose,
}: {
  card: JahitCard;
  actions: CardAction[];
  onClose: () => void;
}) {
  return (
    <Modal open title={`${card.kode_produk} · ${card.size}`} onClose={onClose}>
      <p className="font-body text-sm text-aurum-text-muted mb-3">
        {cardWarnaLabel(card.warna)} · {card.qty} pcs · {statusLabel(card.status)}
        {card.karyawan_nama ? ` · ${card.karyawan_nama}` : ""}
      </p>
      <div className="space-y-1">
        {actions.map((a) => (
          <button
            key={a.key}
            type="button"
            onClick={() => {
              onClose();
              a.onClick();
            }}
            className={`w-full text-left rounded-xl px-4 py-3 font-body text-sm font-bold ${
              a.key === actions[0]?.key
                ? "bg-aurum-accent text-aurum-on-accent"
                : "bg-aurum-surface-raised text-aurum-text"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
    </Modal>
  );
}
