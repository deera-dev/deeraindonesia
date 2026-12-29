import { useState } from "react";
import { type ShareableProduct, shareProductViaWA } from "./utils";

/** Shares one product. `sent` stays true for 3 seconds after the phone's share sheet is used. */
export function useShareProduct() {
  const [sent, setSent] = useState(false);
  async function share(product: ShareableProduct) {
    try {
      const { method } = await shareProductViaWA(product);
      if (method === "share-file" || method === "share-text") {
        setSent(true);
        setTimeout(() => setSent(false), 3000);
      }
    } catch {}
  }
  return { share, sent };
}
