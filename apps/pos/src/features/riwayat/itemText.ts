import { historyName } from "@deera/shared/lib/productHistory";
import type { RiwayatItem, SaleRiwayatItem } from "./schema";
import { formatRp } from "./utils";

export const itemName = (item: RiwayatItem): string =>
  item._type === "sale" ? item.buyer_name || "Tanpa nama" : historyName(item) || item.kode || "–";

/** Money in or out, with its sign. */
export const saleAmount = (item: SaleRiwayatItem): string =>
  `${item.action === "retur" ? "–" : "+"}${formatRp(item.total)}`;

export const amountTone = (item: SaleRiwayatItem): string =>
  item.action === "retur" ? "text-aurum-danger" : "text-aurum-accent";
