import { ChoiceChips, DenseTable } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { warnaName } from "../../../../shared/warna";
import { buildWarnaStok, type DetailStok, stockSizes } from "../../detail";
import type { StokByLocation, StokWarnaByKodeMap } from "../../schema";
import { totalStok } from "../../utils";

const COLUMNS = [
  { key: "gudang", label: "Gudang" },
  { key: "cideng", label: "Cideng" },
  { key: "tegalgubug", label: "Tegal" },
  { key: "ngorder", label: "Ngorder" },
  { key: "total", label: "Total" },
];

export default function StockTable({
  product: p,
  stok,
  stokWarnaMap,
  loading,
  hasStok,
  belumKePasar,
}: {
  product: Pick<Product, "kode" | "image" | "variants" | "warna">;
  stok: DetailStok;
  stokWarnaMap: StokWarnaByKodeMap;
  loading: boolean;
  hasStok: boolean;
  belumKePasar: string[];
}) {
  const sizes = stockSizes(p, stok, stokWarnaMap);
  const [picked, setPicked] = useState<string | null>(null);
  const size = picked ?? sizes[0] ?? null;

  const stokOf = (s: string): Partial<StokByLocation> => stok.sizes?.[s] ?? {};
  const current = size && sizes.length > 1 ? stokOf(size) : stok;
  const total = totalStok(current);
  const counted = hasStok || !p.image;
  const rows = loading
    ? []
    : buildWarnaStok(
        sizes.length > 1 && size ? { [size]: stokWarnaMap[size] ?? {} } : stokWarnaMap,
        p.warna ?? [],
      );
  const uncolored = rows.find((r) => r.pending)?.total ?? 0;
  const withNgorder = (stok.ngorder ?? 0) > 0 || rows.some((r) => r.ngorder > 0);
  const never = belumKePasar.filter((loc) => (stok[loc as keyof StokByLocation] ?? 0) === 0);

  return (
    <section aria-label="Stok per warna" className="space-y-2">
      {sizes.length > 1 && (
        <ChoiceChips
          label="Ukuran"
          hideLabel
          options={sizes.map((s) => ({ value: s, label: `${s}, ${totalStok(stokOf(s))}` }))}
          value={size ? [size] : []}
          onToggle={setPicked}
        />
      )}
      <DenseTable
        caption={`Stok ${p.kode}${size ? ` ${size}` : ""} per warna dan lokasi`}
        firstLabel="Warna"
        columns={withNgorder ? COLUMNS : COLUMNS.filter((c) => c.key !== "ngorder")}
        rows={rows.map(({ warna, pending, ...cells }) => ({
          key: warna,
          label: pending ? "Tanpa warna" : warnaName(warna),
          cells,
          tone: pending ? "warning" : undefined,
        }))}
        total={{
          key: "total",
          label: "Total",
          cells: { ...current, total: total || (counted ? "Habis" : "–") },
        }}
      />
      {loading && (
        <p className="font-body text-sm text-aurum-text-muted">Memuat stok per warna...</p>
      )}
      {!counted && total === 0 && (
        <p className="font-body text-sm font-semibold text-aurum-text-muted">
          Stoknya belum pernah dihitung.
        </p>
      )}
      {uncolored > 0 && (
        <p className="font-body text-sm font-semibold text-aurum-warning">
          {uncolored} pcs belum dibagi ke warna.
        </p>
      )}
      {never.length > 0 && (
        <p className="font-body text-sm font-semibold text-aurum-warning">
          Belum pernah dibawa ke {never.map((l) => getMarketLabel(l)).join(" dan ")}.
        </p>
      )}
    </section>
  );
}
