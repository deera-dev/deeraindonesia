import { GroupLabel, RowList } from "@deera/shared/components/aurum";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import type { LocalSale } from "../../../lib/db";
import type { SaleAction, SaleView } from "../schema";
import { groupByDay, saleCodes, saleTanggal } from "../utils";
import SaleRow from "./SaleRow";

export default function SaleList({
  sales,
  viewOf,
  onOpen,
  onStruk,
  onRetur,
}: {
  sales: LocalSale[];
  viewOf: (sale: LocalSale) => SaleView;
  onOpen: SaleAction;
  onStruk: SaleAction;
  onRetur: SaleAction;
}) {
  const photoOf = useProductPhotos();
  const days = groupByDay(sales);

  return days.map((day) => (
    <section key={day.date}>
      {days.length > 1 && (
        <GroupLabel aside={`${day.sales.length} transaksi`}>{saleTanggal(day.date)}</GroupLabel>
      )}
      <RowList className="!gap-1.5">
        {day.sales.map((sale) => (
          <SaleRow
            key={sale.id}
            sale={sale}
            view={viewOf(sale)}
            photo={photoOf(saleCodes(sale)[0])}
            onOpen={onOpen}
            onStruk={onStruk}
            onRetur={onRetur}
          />
        ))}
      </RowList>
    </section>
  ));
}
