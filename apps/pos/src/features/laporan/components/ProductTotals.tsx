import { PhotoRow, RowList, RowMeta } from "@deera/shared/components/aurum";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import { type ProductTotal, sizesLabel } from "../utils";

export default function ProductTotals({ rows }: { rows: ProductTotal[] }) {
  const photoOf = useProductPhotos();
  return (
    <RowList className="!gap-1.5">
      {rows.map((row) => (
        <PhotoRow
          key={row.kode}
          compact
          className="!p-2"
          photo={photoOf(row.kode)}
          title={row.kode}
          aside={`${row.qty} pcs`}
        >
          {sizesLabel(row) && <RowMeta truncate>{sizesLabel(row)}</RowMeta>}
        </PhotoRow>
      ))}
    </RowList>
  );
}
