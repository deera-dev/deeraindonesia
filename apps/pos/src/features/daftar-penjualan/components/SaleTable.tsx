import {
  Button,
  DataTable,
  PhotoThumb,
  type TableColumn,
  TableItem,
} from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { Printer } from "lucide-react";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import type { LocalSale } from "../../../lib/db";
import type { SaleAction, SaleView } from "../schema";
import {
  canRetur,
  groupByDay,
  saleCodes,
  saleFlags,
  saleJam,
  salePcs,
  saleTanggal,
} from "../utils";

const keyOf = (sale: LocalSale) => String(sale.id);

/** The sales list on a laptop. Phones keep SaleRow. */
export default function SaleTable({
  sales,
  viewOf,
  openSale,
  onOpen,
  onStruk,
  onRetur,
}: {
  sales: LocalSale[];
  viewOf: (sale: LocalSale) => SaleView;
  openSale: LocalSale | null;
  onOpen: SaleAction;
  onStruk: SaleAction;
  onRetur: SaleAction;
}) {
  const photoOf = useProductPhotos();
  const days = groupByDay(sales);

  const columns: TableColumn<LocalSale>[] = [
    { key: "jam", label: "Jam", cell: (s) => saleJam(s.created_at) },
    {
      key: "pembeli",
      label: "Pembeli",
      cell: (s) => {
        const flags = saleFlags(s, viewOf(s));
        return (
          <span className="block min-w-[8.5rem] 2xl:min-w-[13rem]">
            <span className="block font-extrabold">
              {s.buyer_name || "Tanpa nama"}
              {(s.edit_history ?? []).length > 0 && (
                <span className="ml-1.5 text-sm font-semibold text-aurum-text-muted">Diubah</span>
              )}
            </span>
            {s.status === "error" && (
              <span className="block text-sm text-aurum-danger">Gagal kirim</span>
            )}
            {flags.length > 0 && (
              <span className="block text-sm text-aurum-warning">{flags.join(", ")}</span>
            )}
          </span>
        );
      },
    },
    {
      key: "kode",
      label: "Kode",
      grow: true,
      cell: (s) => {
        const codes = saleCodes(s);
        return (
          <TableItem photo={<PhotoThumb photo={photoOf(codes[0])} tiny />}>
            <span className="line-clamp-2 font-semibold">{codes.join(", ") || "Tanpa kode"}</span>
          </TableItem>
        );
      },
    },
    { key: "pcs", label: "Pcs", align: "right", priority: 2, cell: (s) => salePcs(viewOf(s)) },
    {
      key: "lokasi",
      label: "Lokasi",
      priority: 3,
      cell: (s) => <span className="whitespace-nowrap">{getMarketLabel(s.location)}</span>,
    },
    {
      key: "total",
      label: "Total",
      align: "right",
      cell: (s) => (
        <span
          className={`whitespace-nowrap font-extrabold ${s.type === "retur" ? "text-aurum-warning" : ""}`}
        >
          Rp {formatHarga(viewOf(s).total) || "0"}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      caption="Daftar penjualan"
      columns={columns}
      rows={days.length > 1 ? undefined : sales}
      groups={
        days.length > 1
          ? days.map((d) => ({
              key: d.date,
              label: saleTanggal(d.date),
              aside: `${d.sales.length} transaksi`,
              rows: d.sales,
            }))
          : undefined
      }
      rowKey={keyOf}
      onOpen={onOpen}
      openLabel={(s) => `Buka transaksi ${s.buyer_name || "Tanpa nama"} ${saleJam(s.created_at)}`}
      selectedKey={openSale && keyOf(openSale)}
      actions={(s) => (
        <>
          {canRetur(s, viewOf(s)) && (
            <Button variant="outline" size="sm" className="!text-sm" onClick={() => onRetur(s)}>
              Retur
            </Button>
          )}
          <button
            type="button"
            onClick={() => onStruk(s)}
            aria-label="Struk"
            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-aurum-surface-raised text-aurum-text hover:text-aurum-accent"
          >
            <Printer size={20} aria-hidden="true" />
          </button>
        </>
      )}
    />
  );
}
