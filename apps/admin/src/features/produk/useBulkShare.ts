import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import type { KolaseByKode } from "./api";
import { type ShareableProduct, shareProductsViaWA } from "./utils";

/** Shares the ticked products. `onDone` runs only when something was really sent. */
export function useBulkShare(kolaseByKode: KolaseByKode, onDone: () => void) {
  const [sending, setSending] = useState(false);

  async function share(list: ShareableProduct[]) {
    if (list.length === 0 || sending) return;
    setSending(true);
    try {
      const { method } = await shareProductsViaWA(list, { kolaseByKode });
      if (method === "aborted") return;
      if (method === "busy") {
        toast.error("Masih ada proses share yang berjalan, coba lagi sebentar.");
        return;
      }
      toast.success(`${list.length} produk berhasil dibagikan.`);
      onDone();
    } finally {
      setSending(false);
    }
  }

  return { share, sending };
}
