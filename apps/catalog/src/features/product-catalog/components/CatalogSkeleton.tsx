import { PhotoGrid } from "@deera/shared/components/aurum";

const TILES = ["a", "b", "c", "d", "e", "f"];

export default function CatalogSkeleton() {
  return (
    <div role="status" aria-label="Memuat katalog" className="animate-pulse">
      <PhotoGrid columns={2}>
        {TILES.map((id) => (
          <div key={id} className="aspect-[3/4] rounded-[18px] bg-aurum-surface" />
        ))}
      </PhotoGrid>
    </div>
  );
}
