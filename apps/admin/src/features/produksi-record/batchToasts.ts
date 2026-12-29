import { toast } from "@deera/shared/features/toast/hooks";
import type { CreateBatchesResult } from "./schema";

export const lostPriceText = (lost: string[]) =>
  `Harga di data produk belum balik, sekarang 0. Isi lagi di Produk. ${lost.join(". ")}.`;

/** What was saved but still needs a look. */
export function warnBatchResult(batchNo: string, { failures, lostPrices }: CreateBatchesResult) {
  if (failures.length > 0) {
    toast.warn(
      `Batch ${batchNo} kesimpan, tapi kartu jahit ${failures.join(", ")} gagal dibuat. Buka lagi batchnya lalu Simpan buat coba ulang.`,
    );
  }
  if (lostPrices?.length) toast.warn(lostPriceText(lostPrices));
}
