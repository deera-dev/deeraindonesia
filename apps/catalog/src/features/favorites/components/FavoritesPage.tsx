import { Button, ConfirmDialog, PhotoGrid, StickyActions } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import ProductTile from "../../../shared/components/ProductTile";
import WaLink from "../../../shared/components/WaLink";
import { useProducts } from "../../../shared/products/hooks";
import { productsWaText, storeWaUrl } from "../../../shared/whatsapp";
import { trackEvent } from "../../analytics";
import { useFavorites } from "../hooks";
import { shareFavoritesViaWA } from "../utils";
import FavoriteButton from "./FavoriteButton";

export default function FavoritesPage() {
  const { products, loading } = useProducts();
  const { favoriteKodes, toggle, clear } = useFavorites();
  const [sharing, setSharing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const favorites = (products ?? []).filter((p) => favoriteKodes.has(p.kode));
  const hasFavorites = !loading && favorites.length > 0;

  async function handleShareAll() {
    setSharing(true);
    try {
      await shareFavoritesViaWA(favorites);
    } finally {
      setSharing(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col bg-aurum-bg text-aurum-text">
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 pt-3 pb-5 sm:px-8 lg:max-w-none">
        <div className="flex items-center justify-between gap-3 min-h-11">
          <Link
            to="/catalog"
            className="inline-flex items-center min-h-11 pr-3 font-body text-sm font-bold text-aurum-text-muted hover:text-aurum-text transition"
          >
            ← Katalog
          </Link>
          {hasFavorites && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-11 pl-3 font-body text-sm font-bold text-aurum-text-muted underline underline-offset-4 hover:text-aurum-text transition"
            >
              Hapus Semua
            </button>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-3 mt-1 mb-4">
          <h1 className="font-display text-[26px] font-extrabold leading-tight">Favorit Saya</h1>
          {hasFavorites && (
            <p className="font-body text-sm font-semibold text-aurum-text-muted tabular-nums">
              {favorites.length} favorit
            </p>
          )}
        </div>

        {loading && <p className="font-body text-aurum-text-muted text-sm">Memuat...</p>}

        {!loading && favorites.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-body text-aurum-text-muted text-base mb-6">
              Belum ada produk favorit. Tekan bintang di produk untuk menyimpannya di sini.
            </p>
            <Link to="/catalog" className="aurum-btn aurum-btn--outline aurum-btn--md">
              Jelajahi Katalog
            </Link>
          </div>
        )}

        {hasFavorites && (
          <PhotoGrid columns={2}>
            {favorites.map((p, i) => (
              <ProductTile
                key={p.kode}
                product={p}
                eager={i < 4}
                corner={
                  <FavoriteButton active onPhoto kode={p.kode} onToggle={() => toggle(p.kode)} />
                }
              />
            ))}
          </PhotoGrid>
        )}
      </div>

      {hasFavorites && (
        <StickyActions>
          <div className="flex gap-2 w-full max-w-6xl mx-auto sm:px-4 sm:justify-end lg:max-w-none">
            <Button
              variant="outline"
              loading={sharing}
              onClick={handleShareAll}
              aria-label={`Bagikan ${favorites.length} produk`}
            >
              Bagikan
            </Button>
            <WaLink
              href={storeWaUrl(productsWaText(favorites.map((p) => p.kode)))}
              onClick={() =>
                trackEvent("click_wa", { place: "favorites", count: favorites.length })
              }
              className="flex-1 sm:flex-none"
            >
              Tanya {favorites.length} model
            </WaLink>
          </div>
        </StickyActions>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Hapus semua favorit?"
        message={`${favorites.length} produk akan dihapus dari daftar favorit di HP ini.`}
        confirmLabel="Hapus Semua"
        danger
        onConfirm={() => {
          clear();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </main>
  );
}
