import { Button, GroupLabel, PhotoTile } from "@deera/shared/components/aurum";
import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { filterUngenerated, UNGENERATED_SHOWN, useUngeneratedProducts } from "../hooks";

/** Products without AI photos in one row of photos. A tap opens Generate with that product. */
export function UngeneratedRow({
  query = "",
  busyKode = null,
  title = "Belum punya foto",
  action,
  limit = UNGENERATED_SHOWN,
  onPick,
}: {
  query?: string;
  busyKode?: string | null;
  title?: string;
  action?: ReactNode;
  /** Photos shown before "Lihat semua". */
  limit?: number;
  /** Replaces the default tap. */
  onPick?: (kode: string) => void;
}) {
  const { products } = useUngeneratedProducts();
  const navigate = useNavigate();
  const matches = filterUngenerated(products, query);
  if (matches.length === 0) return null;
  const open = onPick ?? ((kode) => navigate({ to: "/generate", search: { produk: kode } }));

  return (
    <section aria-label={title} className="mb-3">
      <div className="flex items-end justify-between gap-2">
        <GroupLabel>
          {title} ({matches.length})
        </GroupLabel>
        {action}
      </div>
      <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(104px,1fr))] lg:overflow-visible lg:px-0">
        {matches.slice(0, limit).map((p) => (
          <div key={p.kode} className="w-[104px] shrink-0 snap-start scroll-mx-4 lg:w-auto">
            <PhotoTile
              photo={p.image}
              title={p.kode}
              width={240}
              dimmed={busyKode === p.kode}
              openLabel={onPick ? `Buka ${p.kode}` : `Generate ${p.kode}`}
              onOpen={() => busyKode === null && open(p.kode)}
            />
          </div>
        ))}
        {matches.length > limit && (
          <Link
            to="/generate"
            className="flex w-[104px] shrink-0 lg:w-auto items-center justify-center rounded-[18px] bg-aurum-surface p-2 text-center text-sm font-bold text-aurum-text"
          >
            Lihat semua
          </Link>
        )}
      </div>
    </section>
  );
}

export function CollageToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Button variant="ghost" size="sm" aria-pressed={on} onClick={onToggle}>
      {on ? "Batal" : "Kolase dari foto lama"}
    </Button>
  );
}
