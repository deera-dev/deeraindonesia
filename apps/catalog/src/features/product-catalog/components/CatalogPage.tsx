import { EmptyState, ErrorState } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { reportError } from "@deera/shared/lib/errorReporting";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useProducts } from "../../../shared/products/hooks";
import { AskFavoritesBar, useFavorites } from "../../favorites";
import {
  useBaruSet,
  useCatalogFilter,
  useCatalogScrollPosition,
  useCatalogSearch,
  useCatalogView,
  useGrosirInfo,
  useLimitedStokSet,
  useSoldOutSet,
  useTerlarisMap,
  useVisitUsModal,
} from "../hooks";
import {
  filterByAttributes,
  filterByStatus,
  getFilterOptions,
  sortCatalogProducts,
} from "../utils";
import CatalogChips from "./CatalogChips";
import CatalogGrid from "./CatalogGrid";
import CatalogHeader from "./CatalogHeader";
import CatalogSkeleton from "./CatalogSkeleton";
import CatalogSlides from "./CatalogSlides";
import CatalogTopBar from "./CatalogTopBar";
import FilterModal from "./FilterModal";
import GrosirInfoModal from "./GrosirInfoModal";
import MenuButton from "./MenuButton";
import SearchModal from "./SearchModal";
import VisitUsModal from "./VisitUsModal";

export default function CatalogPage() {
  const { products, loading, error } = useProducts();
  useEffect(() => {
    if (error) reportError(error);
  }, [error]);
  const soldOut = useSoldOutSet();
  const limited = useLimitedStokSet();
  const baru = useBaruSet();
  const terlaris = useTerlarisMap();
  const visitUs = useVisitUsModal();
  const search = useCatalogSearch();
  const filter = useCatalogFilter();
  const grosir = useGrosirInfo();
  const { view, setView } = useCatalogView();
  const { lastActiveKode } = useCatalogScrollPosition();
  const { favoriteKodes, count: favoriteCount } = useFavorites();
  const [focus, setFocus] = useState<{ kode: string } | null>(null);
  const navigate = useNavigate();
  const { initOpen } = visitUs;
  const { status, bahan, ukuran } = filter;

  useEffect(() => {
    initOpen();
  }, [initOpen]);

  const sorted = useMemo(() => sortCatalogProducts(products), [products]);
  const filtered = useMemo(
    () => filterByStatus(filterByAttributes(sorted, { bahan, ukuran }), status, { baru, terlaris }),
    [sorted, bahan, ukuran, status, baru, terlaris],
  );
  const { ukuranList } = useMemo(() => getFilterOptions(sorted), [sorted]);

  const filterKey = [status, bahan, ukuran].join("|");
  const lastFilterKey = useRef(filterKey);
  // Layout effect, so a search result picked at the same time can still scroll after this.
  useLayoutEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    lastFilterKey.current = filterKey;
    window.scrollTo(0, 0);
  }, [filterKey]);

  const ready = !loading && !error;
  const hasProducts = ready && filtered.length > 0;
  const showSlides = view === "slides" && hasProducts;
  const hasBar = (products ?? []).some((p) => favoriteKodes.has(p.kode));
  const viewProps = { products: filtered, status: { soldOut, limited, baru, terlaris }, focus };
  const menuProps = { favoriteCount, onVisitUs: visitUs.show, onGrosirInfo: grosir.show };

  function switchView(next: typeof view) {
    setFocus(next === "grid" && lastActiveKode ? { kode: lastActiveKode } : null);
    setView(next);
  }

  function handleOpenDetail(kode: string) {
    search.close();
    navigate({ to: "/code/$kode", params: { kode } });
  }

  function handleShowInCatalog(kode: string) {
    const hiddenByFilter =
      sorted.some((p) => p.kode === kode) && !filtered.some((p) => p.kode === kode);
    if (hiddenByFilter) filter.reset();
    setFocus({ kode });
    search.close();
  }

  return (
    <>
      {showSlides ? (
        <>
          <CatalogSlides {...viewProps} hasBottomBar={hasBar} />
          <CatalogTopBar
            hasActiveFilter={!!status || !!bahan || !!ukuran}
            onSearch={search.show}
            onFilter={filter.show}
            onShowGrid={() => switchView("grid")}
          />
          <MenuButton {...menuProps} />
          <AskFavoritesBar className="!fixed inset-x-0" />
        </>
      ) : (
        <div className="min-h-dvh flex flex-col bg-aurum-bg text-aurum-text">
          <CatalogHeader
            onSearch={search.show}
            onShowSlides={hasProducts ? () => switchView("slides") : undefined}
            menu={<MenuButton {...menuProps} inline />}
          >
            <CatalogChips
              filter={filter}
              ukuranList={ukuranList}
              hasTerlaris={sorted.some((p) => terlaris.has(p.kode))}
              hasBaru={sorted.some((p) => baru.has(p.kode))}
            />
          </CatalogHeader>
          <main className="flex-1 w-full px-4 pt-1 pb-6 sm:px-8">
            {loading && <CatalogSkeleton />}
            {error && !loading && (
              <ErrorState
                title="Katalog belum bisa dimuat"
                message="Periksa internet lalu coba lagi."
                onRetry={() => window.location.reload()}
              />
            )}
            {ready && (products?.length ?? 0) === 0 && <EmptyState message="Belum ada produk" />}
            {ready && (products?.length ?? 0) > 0 && filtered.length === 0 && (
              <EmptyState
                message="Tidak ada produk yang cocok"
                action={{ label: "Lihat semua model", onClick: filter.reset }}
              />
            )}
            {ready && <CatalogGrid {...viewProps} />}
          </main>
          <BackToTop withBottomNav={hasBar} showLabel={false} className="right-4 rounded-full" />
          <AskFavoritesBar />
        </div>
      )}

      <VisitUsModal open={visitUs.open} onClose={visitUs.close} onGrosirInfo={grosir.show} />

      <GrosirInfoModal open={grosir.open} onClose={grosir.close} />

      <SearchModal
        open={search.open}
        query={search.query}
        products={sorted}
        soldOutSet={soldOut}
        onSetQuery={search.setQuery}
        onSelect={handleShowInCatalog}
        onOpenDetail={handleOpenDetail}
        onClose={search.close}
      />

      <FilterModal
        open={filter.open}
        products={sorted}
        bahan={bahan}
        ukuran={ukuran}
        resultCount={filtered.length}
        onSetBahan={filter.setBahan}
        onSetUkuran={filter.setUkuran}
        onReset={filter.reset}
        onClose={filter.close}
      />
    </>
  );
}
