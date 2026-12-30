import { FilterBar, OneLineChips } from "@deera/shared/components/aurum";
import { type CountFilter, locLabelOf } from "../utils";

const wide = "px-4 md:px-8 xl:px-10 2xl:px-12";

export default function CountToolbar({
  loc,
  total,
  counts,
  search,
  words,
  onSearch,
  filter,
  onFilter,
  onLocation,
}: {
  loc: string;
  total: number;
  counts: Record<Exclude<CountFilter, "semua">, number>;
  search: string;
  words: (string | null | undefined)[];
  onSearch: (value: string) => void;
  filter: CountFilter;
  onFilter: (value: CountFilter) => void;
  onLocation: () => void;
}) {
  const filters: { value: CountFilter; label: string; count?: number }[] = [
    { value: "belum", label: "Belum", count: counts.belum },
    { value: "beda", label: "Beda buku", count: counts.beda },
    ...(loc === "semua"
      ? []
      : [{ value: "tempo" as const, label: "Jatuh tempo", count: counts.tempo }]),
    { value: "sudah", label: "Sudah", count: counts.sudah },
    { value: "semua", label: "Semua kode" },
  ];
  return (
    <>
      <div
        className={`${wide} pt-1 flex items-center justify-between gap-3 font-body text-sm font-semibold text-aurum-text-muted lg:justify-start lg:gap-5`}
      >
        <span className="min-w-0">
          <strong className="font-extrabold text-aurum-text">{locLabelOf(loc)}</strong>,{" "}
          {counts.sudah} dari {total} kode
        </span>
        <button
          type="button"
          onClick={onLocation}
          className="shrink-0 min-h-11 font-bold text-aurum-text underline underline-offset-4"
        >
          Ganti lokasi
        </button>
      </div>

      <div className={`${wide} sticky top-0 z-20 bg-aurum-bg pb-2`}>
        <div className="h-1.5 mb-2 rounded-full bg-aurum-border overflow-hidden" aria-hidden="true">
          <div
            className="h-full rounded-full bg-aurum-accent transition-all"
            style={{ width: `${total ? (counts.sudah / total) * 100 : 0}%` }}
          />
        </div>
        <FilterBar
          search={search}
          onSearch={onSearch}
          placeholder="Cari kode atau bahan"
          words={words}
        >
          <OneLineChips
            mode="pressed"
            label="Tampilkan"
            value={filter}
            onChange={onFilter}
            items={filters}
          />
        </FilterBar>
      </div>
    </>
  );
}
