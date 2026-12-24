import { reportError } from "@deera/shared/lib/errorReporting";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHeroPreload } from "../../../shared/hooks/useHeroPreload";
import { useProducts } from "../../../shared/products/hooks";
import { useFavorites } from "../../favorites/hooks";
import {
  useBaruSet,
  useCatalogFilter,
  useCatalogScrollPosition,
  useCatalogSearch,
  useGrosirInfo,
  useLimitedStokSet,
  useSoldOutSet,
  useTerlarisMap,
  useVisitUsModal,
} from "../hooks";
import { filterByAttributes, sortCatalogProducts } from "../utils";
import CatalogSkeleton from "./CatalogSkeleton";
import CatalogSlide from "./CatalogSlide";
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
  const soldOutSet = useSoldOutSet();
  const limitedStokSet = useLimitedStokSet();
  const baruSet = useBaruSet();
  const terlarisMap = useTerlarisMap();
  const { open: openModal, initOpen, show: showModal, close: closeModal } = useVisitUsModal();
  const {
    open: searchOpen,
    query: searchQuery,
    show: showSearch,
    close: closeSearch,
    setQuery: setSearchQuery,
  } = useCatalogSearch();
  const {
    open: filterOpen,
    bahan,
    ukuran,
    show: showFilter,
    close: closeFilter,
    setBahan,
    setUkuran,
    reset: resetFilter,
  } = useCatalogFilter();
  const { open: grosirOpen, show: showGrosir, close: closeGrosir } = useGrosirInfo();
  const { count: favoriteCount } = useFavorites();
  const { lastActiveKode, setLastActiveKode } = useCatalogScrollPosition();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement | null>(null);
  const slideNodesRef = useRef<Record<string, HTMLElement | null>>({});
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeKode, setActiveKode] = useState<string | null>(null);
  const restoredScrollRef = useRef(false);

  useEffect(() => {
    initOpen();
  }, [initOpen]);

  useEffect(() => {
    if (restoredScrollRef.current) return;
    if (loading) return;
    restoredScrollRef.current = true;
    if (!lastActiveKode) return;
    const node = slideNodesRef.current[lastActiveKode];
    node?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [loading, lastActiveKode]);

  useEffect(() => {
    const el = mainRef.current;
    /* v8 ignore next @preserve -- mainRef selalu terisi saat effect ini
       jalan (React commit ref <main> sebelum effect); guard ini hanya
       defensif & tidak bisa dipicu lewat render normal. */
    if (!el) return;
    function onScroll() {
      setShowScrollTop(el!.scrollTop > el!.clientHeight * 0.5);
    }
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const sorted = useMemo(() => sortCatalogProducts(products), [products]);
  const filtered = useMemo(
    () => filterByAttributes(sorted, { bahan, ukuran }),
    [sorted, bahan, ukuran],
  );
  const hasActiveFilter = !!bahan || !!ukuran;

  useHeroPreload(filtered);

  const activePosition = filtered.findIndex((p) => p.kode === activeKode) + 1;

  const handleActive = useCallback(
    (kode: string) => {
      setActiveKode(kode);
      setLastActiveKode(kode);
    },
    [setLastActiveKode],
  );

  const registerNode = useCallback((kode: string, node: HTMLElement | null) => {
    if (node) {
      slideNodesRef.current[kode] = node;
    } else {
      delete slideNodesRef.current[kode];
    }
  }, []);

  function handleOpenDetail(kode: string) {
    closeSearch();
    navigate({ to: "/code/$kode", params: { kode } });
  }

  function handleSelectSearchResult(kode: string) {
    const node = slideNodesRef.current[kode];
    node?.scrollIntoView({ behavior: "auto", block: "start" });
    closeSearch();
  }

  return (
    <>
      <main
        ref={mainRef}
        className="w-full h-dvh min-h-dvh overflow-y-scroll bg-aurum-bg snap-y snap-mandatory"
      >
        {loading && <CatalogSkeleton />}

        {error && !loading && (
          <div className="flex flex-col items-center justify-center w-full h-screen text-center px-7">
            <p className="font-body text-aurum-text/80 text-sm tracking-[0.25em]">
              Katalog belum bisa dimuat
            </p>
            <p className="mt-3 font-body text-aurum-text/40 text-xs tracking-[0.15em]">
              Periksa internet lalu coba lagi.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-8 px-6 py-3 font-body text-xs tracking-[0.3em] uppercase border border-aurum-border/25 text-aurum-text/70 hover:border-aurum-border hover:text-aurum-text transition"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {!loading && !error && (products?.length ?? 0) === 0 && (
          <div className="flex items-center justify-center w-full h-screen text-aurum-text/40 font-body text-xs tracking-[0.3em]">
            BELUM ADA PRODUK
          </div>
        )}

        {!loading && !error && (products?.length ?? 0) > 0 && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center w-full h-screen text-center px-7">
            <p className="font-body text-aurum-text/50 text-xs tracking-[0.25em]">
              TIDAK ADA PRODUK YANG COCOK
            </p>
            <button
              onClick={resetFilter}
              className="mt-6 px-6 py-3 font-body text-xs tracking-[0.3em] uppercase border border-aurum-border/25 text-aurum-text/70 hover:border-aurum-border hover:text-aurum-text transition"
            >
              Reset Filter
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          filtered.map((model, index) => (
            <CatalogSlide
              key={model.kode}
              model={model}
              isLast={index === filtered.length - 1}
              isFirst={index === 0}
              soldOut={soldOutSet.has(model.kode)}
              limitedStok={!soldOutSet.has(model.kode) && limitedStokSet.has(model.kode)}
              baru={baruSet.has(model.kode)}
              terlarisPeriode={terlarisMap.get(model.kode) ?? null}
              onActive={handleActive}
              registerNode={registerNode}
            />
          ))}
      </main>

      {!loading && !error && filtered.length > 0 && (
        <div className="fixed top-6 right-[72px] z-40 h-11 flex items-center px-2 font-body text-[11px] tracking-[0.25em] text-aurum-text/50 pointer-events-none">
          {activePosition > 0 ? activePosition : 1} / {filtered.length}
        </div>
      )}

      <CatalogTopBar
        hasActiveFilter={hasActiveFilter}
        onSearch={showSearch}
        onFilter={showFilter}
      />

      <MenuButton favoriteCount={favoriteCount} onVisitUs={showModal} onGrosirInfo={showGrosir} />

      {showScrollTop && (
        <button
          onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Kembali ke atas"
          className="fixed bottom-6 left-6 z-50 w-11 h-11 flex items-center justify-center border border-aurum-border/30 bg-black/40 backdrop-blur text-aurum-text/80 hover:border-aurum-border hover:text-aurum-text active:scale-95 transition text-base"
        >
          &#8593;
        </button>
      )}

      <VisitUsModal open={openModal} onClose={closeModal} onGrosirInfo={showGrosir} />

      <GrosirInfoModal open={grosirOpen} onClose={closeGrosir} />

      <SearchModal
        open={searchOpen}
        query={searchQuery}
        products={sorted}
        soldOutSet={soldOutSet}
        onSetQuery={setSearchQuery}
        onSelect={handleSelectSearchResult}
        onOpenDetail={handleOpenDetail}
        onClose={closeSearch}
      />

      <FilterModal
        open={filterOpen}
        products={sorted}
        bahan={bahan}
        ukuran={ukuran}
        resultCount={filtered.length}
        onSetBahan={setBahan}
        onSetUkuran={setUkuran}
        onReset={resetFilter}
        onClose={closeFilter}
      />
    </>
  );
}
