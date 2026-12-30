import { DataTable, Modal, type TableColumn } from "@deera/shared/components/aurum";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { formatSaleLocationBreakdown } from "../../../shared/lib/salesUtils";
import { amountTone, itemName, saleAmount } from "../itemText";
import type { RiwayatItem } from "../schema";
import { formatTime, getMeta, type RiwayatGroup } from "../utils";
import { HistoryDetail, SaleDetail } from "./RiwayatDetail";

function Kind({ item }: { item: RiwayatItem }) {
  const meta = getMeta(item.action);
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full border text-[13px] font-bold whitespace-nowrap ${meta.badgeCls}`}
    >
      {meta.label}
    </span>
  );
}

/** Market or warehouse a sale was made at. */
const placeOf = (item: RiwayatItem) =>
  item._type === "sale" && item.location ? getMarketLabel(item.location) : null;

const columns: TableColumn<RiwayatItem>[] = [
  { key: "jam", label: "Jam", cell: (i) => formatTime(i.changed_at) },
  { key: "jenis", label: "Jenis", cell: (i) => <Kind item={i} /> },
  {
    key: "nama",
    label: "Nama atau kode",
    grow: true,
    cell: (i) => (
      <>
        <span className="font-extrabold">{itemName(i)}</span>
        {i._type === "sale" && i.buyer_hp && (
          <span className="ml-2 text-sm text-aurum-text-muted whitespace-nowrap">{i.buyer_hp}</span>
        )}
      </>
    ),
  },
  {
    key: "oleh",
    label: "Oleh",
    priority: 2,
    cell: (i) => <span className="block min-w-[6rem]">{i.user_name}</span>,
  },
  {
    key: "lokasi",
    label: "Lokasi",
    priority: 3,
    cell: (i) => {
      const breakdown = i._type === "sale" ? formatSaleLocationBreakdown(i) : null;
      return (
        <span className="block min-w-[6.5rem]">
          {placeOf(i)}
          {breakdown && <span className="block text-sm text-aurum-accent">{breakdown}</span>}
        </span>
      );
    },
  },
  {
    key: "nilai",
    label: "Nilai",
    align: "right",
    cell: (i) =>
      i._type === "sale" && (
        <span className={`whitespace-nowrap font-extrabold ${amountTone(i)}`}>{saleAmount(i)}</span>
      ),
  },
];

/** The change log on a laptop, with one change open beside it. Phones keep RiwayatCard. */
export default function RiwayatTable({ groups }: { groups: RiwayatGroup[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = groups.flatMap((g) => g.items).find((i) => i._id === openId);
  const breakdown = opened?._type === "sale" ? formatSaleLocationBreakdown(opened) : null;

  return (
    <>
      <DataTable
        caption="Riwayat perubahan"
        columns={columns}
        groups={groups.map((g) => ({
          key: g.key,
          label: g.label,
          aside: `${g.items.length} aktivitas`,
          rows: g.items,
        }))}
        rowKey={(i) => i._id}
        onOpen={(i) => setOpenId(i._id)}
        openLabel={(i) =>
          `Buka ${getMeta(i.action).label} ${itemName(i)}, ${formatTime(i.changed_at)}`
        }
        selectedKey={openId}
      />
      <Modal
        open={!!opened}
        dock
        compact
        closeOnBack
        title={opened ? itemName(opened) : ""}
        subtitle={
          opened &&
          [formatTime(opened.changed_at), opened.user_name, placeOf(opened)]
            .filter(Boolean)
            .join(" · ")
        }
        onClose={() => setOpenId(null)}
      >
        {opened && (
          <div key={opened._id} className="space-y-3 font-body text-sm text-aurum-text">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-aurum-text-muted">
              <Kind item={opened} />
              {opened._type === "sale" && opened.buyer_hp && <span>{opened.buyer_hp}</span>}
              {breakdown && <span className="text-aurum-accent">{breakdown}</span>}
            </p>
            {opened._type === "sale" ? (
              <SaleDetail item={opened} />
            ) : (
              <HistoryDetail item={opened} />
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
