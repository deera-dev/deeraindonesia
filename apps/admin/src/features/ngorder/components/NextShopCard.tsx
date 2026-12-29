import { Button } from "@deera/shared/components/aurum";
import { fmtJarak } from "../hooks";
import type { JarakInfo, Toko, TokoKunjungan } from "../schema";

export interface NextShop {
  row: TokoKunjungan;
  toko: Toko;
  jarak: JarakInfo | null;
  directionsUrl: string | null;
}

export default function NextShopCard({
  next,
  onCatat,
  onFocus,
}: {
  next: NextShop;
  onCatat: (row: TokoKunjungan) => void;
  onFocus: (toko: Toko) => void;
}) {
  const { row, toko, jarak, directionsUrl } = next;
  const meta = [
    row.status === "berlangsung" ? "Sedang dikunjungi" : "Berikutnya",
    fmtJarak(jarak),
    toko.daerah,
  ].filter(Boolean);
  return (
    <section aria-label="Toko berikutnya" className="px-3 pt-3 space-y-2 font-body">
      <button type="button" onClick={() => onFocus(toko)} className="block w-full px-1 text-left">
        <span className="block truncate text-sm font-bold text-aurum-text-muted">
          {meta.join(" · ")}
        </span>
        <span className="block truncate text-lg font-extrabold leading-snug text-aurum-text">
          {toko.nama}
        </span>
      </button>
      <div className="flex gap-2">
        <Button variant="highlight" className="flex-1" onClick={() => onCatat(row)}>
          Catat hasil
        </Button>
        {directionsUrl && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`Arah ke ${toko.nama}`}
            className="aurum-btn aurum-btn--outline aurum-btn--md"
          >
            Arah
          </a>
        )}
      </div>
    </section>
  );
}
