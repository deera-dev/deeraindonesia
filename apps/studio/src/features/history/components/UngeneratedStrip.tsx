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
    <div className="aurum-tile aurum-tile--peach mb-4">
      <p className="mb-3 text-sm font-bold">
        Sudah ada foto, belum pernah digenerate ({matches.length})
      </p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {matches.slice(0, UNGENERATED_SHOWN).map((p) => (
          <button
            key={p.kode}
            type="button"
            disabled={ensuring}
            onClick={() => handleOpen(p.kode)}
            title={p.nama ?? p.kode}
            aria-label={`Buka ${p.kode}`}
            className="flex min-w-0 flex-col items-center gap-1 rounded-[var(--radius-sm)] bg-white/70 p-1.5 disabled:opacity-50"
          >
            <div className="aspect-[3/4] w-full overflow-hidden rounded-[10px] bg-white">
              <img
                src={cloudinaryThumb(p.image, 160)}
                loading="lazy"
                decoding="async"
                alt={p.kode}
                className="h-full w-full object-cover"
              />
            </div>
            <span className="w-full truncate text-center text-[11px] font-bold">
              {ensuringKode === p.kode ? "Membuka..." : p.kode}
            </span>
          </button>
        ))}
      </div>
      {matches.length > UNGENERATED_SHOWN && (
        <p className="mt-2 text-xs font-semibold">
          {UNGENERATED_SHOWN} dari {matches.length}. Cari kode untuk yang lain.
        </p>
      )}
    </div>
  );
}
