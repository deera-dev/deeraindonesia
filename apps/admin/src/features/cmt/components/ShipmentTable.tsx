import { DataTable, PhotoThumb, type TableColumn, TableItem } from "@deera/shared/components/aurum";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import type { Shipment } from "../hooks";
import { type CmtTab, daysLate, fmtTanggal, groupRowsByKode } from "../utils";
import { ShipmentAction, type ShipmentHandlers, ShipmentNote, shipmentPcs } from "./ShipmentRow";

const nowrap = "whitespace-nowrap";
const kodesOf = (s: Shipment) => groupRowsByKode(s.group.rows).map((k) => k.kode);

function DueCell({ shipment }: { shipment: Shipment }) {
  const { estimasiSelesai } = shipment.group;
  const late = daysLate(estimasiSelesai, localDateStr());
  if (late === null) return estimasiSelesai ? fmtTanggal(estimasiSelesai) : "-";
  return <ShipmentNote shipment={shipment} late={late} />;
}

/** The shipments of one tab on a laptop: the same facts as ShipmentRow, in columns. */
export default function ShipmentTable({
  shipments,
  tab,
  photoOf,
  selectedNo,
  ...handlers
}: ShipmentHandlers & {
  shipments: Shipment[];
  tab: Exclude<CmtTab, "full">;
  photoOf: (kode: string) => string | null | undefined;
  /** Shipment that stands open beside the table, which leaves less room here. */
  selectedNo?: string | null;
}) {
  const columns: TableColumn<Shipment>[] = [
    {
      key: "vendor",
      label: "Vendor",
      cell: (s) => (
        <TableItem
          photo={<PhotoThumb photo={photoOf(kodesOf(s)[0] ?? "")} tiny />}
          note={selectedNo ? kodesOf(s).join(", ") : undefined}
        >
          {s.group.namaVendor}
        </TableItem>
      ),
    },
    ...(selectedNo
      ? []
      : [
          {
            key: "kode",
            label: "Kode",
            grow: true,
            cell: (s: Shipment) =>
              kodesOf(s).map((kode, i, all) => (
                <span key={kode}>
                  <span className={nowrap}>
                    {kode}
                    {i < all.length - 1 && ","}
                  </span>{" "}
                </span>
              )),
          },
        ]),
    { key: "pcs", label: "Pcs", align: "right", cell: shipmentPcs },
    {
      key: "kirim",
      label: "Dikirim",
      priority: 2,
      cell: (s) => <span className={nowrap}>{fmtTanggal(s.group.tanggalKirim)}</span>,
    },
    tab === "vendor"
      ? {
          key: "balik",
          label: "Balik",
          cell: (s) => (
            <span className={nowrap}>
              <DueCell shipment={s} />
            </span>
          ),
        }
      : {
          key: "bayar",
          label: tab === "bayar" ? "Upah" : "Status",
          align: tab === "bayar" ? "right" : "left",
          cell: (s) => <ShipmentNote shipment={s} late={null} />,
        },
  ];

  return (
    <DataTable
      caption="Kiriman CMT"
      columns={columns}
      rows={shipments}
      rowKey={(s) => s.group.kirimNo}
      rowProps={(s) => ({ "data-record": s.group.kirimNo })}
      selectedKey={selectedNo}
      onOpen={handlers.onOpen}
      openLabel={(s) => `Buka kiriman ${s.group.namaVendor}, ${s.group.kirimNo}`}
      actions={tab === "selesai" ? undefined : (s) => <ShipmentAction shipment={s} {...handlers} />}
    />
  );
}
