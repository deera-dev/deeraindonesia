import {
  Button,
  DataTable,
  OverflowMenu,
  PhotoThumb,
  type TableColumn,
  TableItem,
} from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { fmtKeepTanggal, keepPcs } from "../hooks";
import type { KeepOrder } from "../schema";
import type { KeepGroup } from "../utils";
import { type KeepRowProps, keepCodes, keepMenu } from "./KeepRow";

const buyerOf = (keep: KeepOrder) => keep.buyer_name || "Tanpa nama";

/** Keeps on a laptop. Phones and the sheet over Kasir keep KeepRow. */
export default function KeepTable({
  groups,
  rowOf,
}: {
  groups: KeepGroup[];
  rowOf: (keep: KeepOrder) => KeepRowProps;
}) {
  const columns: TableColumn<KeepOrder>[] = [
    {
      key: "pembeli",
      label: "Pembeli",
      cell: (k) => <span className="block min-w-[8.5rem] 2xl:min-w-[13rem]">{buyerOf(k)}</span>,
    },
    {
      key: "kode",
      label: "Kode",
      grow: true,
      cell: (k) => (
        <TableItem photo={<PhotoThumb photo={rowOf(k).photo} tiny />}>
          <span className="line-clamp-2 font-semibold">
            {keepCodes(k).join(", ") || "Tanpa kode"}
          </span>
        </TableItem>
      ),
    },
    {
      key: "tanggal",
      label: "Tanggal",
      cell: (k) => <span className="whitespace-nowrap">{fmtKeepTanggal(k.date)}</span>,
    },
    { key: "pcs", label: "Pcs", align: "right", cell: (k) => keepPcs(k.items) },
    {
      key: "lokasi",
      label: "Lokasi",
      priority: 3,
      cell: (k) => (
        <span className="whitespace-nowrap">{k.location && getMarketLabel(k.location)}</span>
      ),
    },
    {
      key: "total",
      label: "Total",
      align: "right",
      cell: (k) => (
        <span className="whitespace-nowrap font-extrabold">Rp {formatHarga(k.total) || "0"}</span>
      ),
    },
  ];

  return (
    <DataTable
      caption="Daftar keep"
      columns={columns}
      groups={groups.map((g) => ({
        key: g.key,
        label: g.label,
        aside: g.keeps.length,
        rows: g.keeps,
      }))}
      rowKey={(k) => String(k.id)}
      rowProps={(k) => ({ "data-record": String(k.id) })}
      onOpen={(k) => rowOf(k).onStruk()}
      openLabel={(k) => `Buka struk ${buyerOf(k)}`}
      actions={(k) => {
        const row = rowOf(k);
        const sent = k.status === "terkirim";
        return (
          <>
            <Button
              size="sm"
              className="!text-sm shrink-0 whitespace-nowrap"
              variant={sent ? "primary" : "outline"}
              loading={row.busy}
              onClick={sent ? row.onPay : row.onShip}
            >
              {sent ? "Terima Bayar" : "Tandai Dikirim"}
            </Button>
            <div
              className={
                row.menuUp ? "[&_[role=menu]]:top-auto [&_[role=menu]]:bottom-full" : undefined
              }
            >
              <OverflowMenu
                items={keepMenu(row)}
                label={`Menu lainnya ${k.buyer_name || "tanpa nama"}`}
              />
            </div>
          </>
        );
      }}
    />
  );
}
