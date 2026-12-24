import { toast } from "@deera/shared/features/toast/hooks";
import {
  cloudinaryThumb,
  filterUngenerated,
  UNGENERATED_SHOWN,
  useEnsureProductSet,
  useUngeneratedProducts,
} from "../hooks";

interface Props {
  query: string;
  onOpened: (setId: string, kode: string) => void;
}

export function UngeneratedStrip({ query, onOpened }: Props) {
  const { products } = useUngeneratedProducts();
  const { ensureSet, ensuring, ensuringKode } = useEnsureProductSet();
  const matches = filterUngenerated(products, query);
  if (matches.length === 0) return null;

  async function handleOpen(kode: string) {
    try {
      const setId = await ensureSet(kode);
      onOpened(setId, kode);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuka produk. Coba lagi.");
    }
  }

  return (
    <div className="mb-4 rounded-lg border border-border bg-surface-2 p-3">
      <p className="text-xs font-medium text-text">
        Sudah ada foto, belum pernah digenerate ({matches.length})
      </p>
      <p className="mb-2 text-xs text-text-faint">
        Pilih produk untuk membuat kolase dari foto yang sudah ada di produk itu.
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {matches.slice(0, UNGENERATED_SHOWN).map((p) => (
          <button
            key={p.kode}
            type="button"
            disabled={ensuring}
            onClick={() => handleOpen(p.kode)}
            title={p.nama ?? p.kode}
            aria-label={`Buka ${p.kode}`}
            className="flex w-20 shrink-0 flex-col items-center gap-1 rounded-md border border-border-strong bg-surface p-1.5 hover:border-gold/60 disabled:opacity-50"
          >
            <div className="h-20 w-full overflow-hidden rounded bg-surface-2">
              <img
                src={cloudinaryThumb(p.image, 160)}
                loading="lazy"
                decoding="async"
                alt={p.kode}
                className="h-full w-full object-cover"
              />
            </div>
            <span className="w-full truncate text-center text-[11px] font-medium text-text">
              {ensuringKode === p.kode ? "Membuka..." : p.kode}
            </span>
          </button>
        ))}
      </div>
      {matches.length > UNGENERATED_SHOWN && (
        <p className="mt-1 text-[11px] text-text-faint">
          Menampilkan {UNGENERATED_SHOWN} dari {matches.length}. Ketik kode produk di kolom cari
          untuk yang lain.
        </p>
      )}
    </div>
  );
}
