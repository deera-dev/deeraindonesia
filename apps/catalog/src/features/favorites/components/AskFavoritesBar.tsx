import { StickyActions } from "@deera/shared/components/aurum";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useNavigate } from "@tanstack/react-router";
import WaLink from "../../../shared/components/WaLink";
import { useProducts } from "../../../shared/products/hooks";
import { productsWaText, storeWaUrl } from "../../../shared/whatsapp";
import { trackEvent } from "../../analytics";
import { useFavorites } from "../hooks";

const PREVIEW_COUNT = 3;

export default function AskFavoritesBar({ className }: { className?: string }) {
  const { products } = useProducts();
  const { favoriteKodes } = useFavorites();
  const navigate = useNavigate();
  const favorites = (products ?? []).filter((p) => favoriteKodes.has(p.kode));
  if (favorites.length === 0) return null;

  return (
    <StickyActions
      className={className}
      onSummary={() => navigate({ to: "/favorit" })}
      summary={
        <span className="flex items-center gap-1">
          {favorites.slice(0, PREVIEW_COUNT).map((p) => (
            <img
              key={p.kode}
              src={cldUrl(p.image, { width: 100 }) ?? undefined}
              alt=""
              className="w-[33px] h-11 shrink-0 rounded-[10px] object-cover bg-aurum-surface-raised"
            />
          ))}
          <span className="sr-only sm:not-sr-only sm:ml-2">Lihat {favorites.length} favorit</span>
        </span>
      }
    >
      <WaLink
        href={storeWaUrl(productsWaText(favorites.map((p) => p.kode)))}
        onClick={() => trackEvent("click_wa", { place: "favorites_bar", count: favorites.length })}
        className="shrink-0"
      >
        Tanya {favorites.length} model
      </WaLink>
    </StickyActions>
  );
}
