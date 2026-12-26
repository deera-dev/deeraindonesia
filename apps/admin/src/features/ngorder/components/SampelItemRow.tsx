import type { ItemStatus, SampelKirimanItem } from "../schema";

const SECTION_STYLE: Record<ItemStatus, string> = {
  dipilih: "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400",
  tidak_dipilih: "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400",
  pending: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400",
};

export default function ItemRow({
  item,
  onMarkDipilih,
  onMarkTidakDipilih,
  onUndo,
  busy,
}: {
  item: SampelKirimanItem;
  onMarkDipilih: (item: SampelKirimanItem) => void;
  onMarkTidakDipilih: (item: SampelKirimanItem) => void;
  onUndo: (item: SampelKirimanItem) => void;
  busy: boolean;
}) {
  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 ${SECTION_STYLE[item.status] ?? ""}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold truncate">{item.kode}</span>
        {item.nama && <span className="block text-xs opacity-70 truncate">{item.nama}</span>}
      </span>
      {item.status === "pending" ? (
        <div className="flex gap-2 flex-shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => onMarkTidakDipilih(item)}
            className="min-h-11 px-3 text-sm font-body border border-current rounded-lg disabled:opacity-40"
          >
            Tidak diambil
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onMarkDipilih(item)}
            className="min-h-11 px-3 text-sm font-semibold font-body bg-current rounded-lg disabled:opacity-40"
          >
            <span className="text-white">Diambil</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => onUndo(item)}
          className="flex-shrink-0 min-h-11 px-2 text-sm underline opacity-70 hover:opacity-100 disabled:opacity-30"
        >
          Kembalikan
        </button>
      )}
    </div>
  );
}
