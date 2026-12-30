import { Button, StickyActions } from "@deera/shared/components/aurum";
import { Share2 } from "lucide-react";
import { useState } from "react";
import WaLink from "../../../shared/components/WaLink";
import type { Product } from "../../../shared/products/schema";
import { productsWaText, productWaText, storeWaUrl } from "../../../shared/whatsapp";
import { trackEvent } from "../../analytics";
import { shareProductViaWA } from "../utils";

interface DetailActionsProps {
  product: Product;
  favoriteKodes: string[];
}

export default function DetailActions({ product, favoriteKodes }: DetailActionsProps) {
  const [sharing, setSharing] = useState(false);
  const { kode } = product;
  const count = favoriteKodes.length;
  const askAll = count > 1 && favoriteKodes.includes(kode);

  async function handleShare() {
    setSharing(true);
    trackEvent("share_product", { kode });
    try {
      await shareProductViaWA(product);
    } finally {
      setSharing(false);
    }
  }

  return (
    <StickyActions className="lg:px-6 lg:py-4 lg:[&>*]:!flex-1 xl:px-8">
      <div className="flex flex-wrap gap-2">
        <WaLink
          href={storeWaUrl(productWaText(kode))}
          onClick={() => trackEvent("click_wa", { kode, place: "detail" })}
          className="flex-1"
        >
          {askAll ? "Tanya model ini" : "Tanya via WhatsApp"}
        </WaLink>
        <Button
          variant="outline"
          loading={sharing}
          onClick={handleShare}
          aria-label={sharing ? "Membagikan produk" : "Bagikan Produk"}
        >
          {!sharing && <Share2 className="w-4 h-4" aria-hidden="true" />}
          {sharing ? "Membagikan..." : "Bagikan"}
        </Button>
        {askAll && (
          <WaLink
            variant="outline"
            href={storeWaUrl(productsWaText(favoriteKodes))}
            onClick={() => trackEvent("click_wa", { kode, place: "detail_favorites", count })}
            className="basis-full"
          >
            Tanya {count} favorit
          </WaLink>
        )}
      </div>
    </StickyActions>
  );
}
