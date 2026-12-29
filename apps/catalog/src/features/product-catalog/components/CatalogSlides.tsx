import { useCallback, useEffect, useRef, useState } from "react";
import { useHeroPreload } from "../../../shared/hooks/useHeroPreload";
import type { Product } from "../../../shared/products/schema";
import { useCatalogScrollPosition } from "../hooks";
import CatalogSlide from "./CatalogSlide";

export interface CatalogViewProps {
  products: Product[];
  status: {
    soldOut: Set<string>;
    limited: Set<string>;
    baru: Set<string>;
    terlaris: Map<string, string>;
  };
  /** Product to scroll to, picked in the search. */
  focus: { kode: string } | null;
}

interface CatalogSlidesProps extends CatalogViewProps {
  /** Lifts the back to top button above the favorites bar. */
  hasBottomBar: boolean;
}

export default function CatalogSlides({
  products,
  status,
  focus,
  hasBottomBar,
}: CatalogSlidesProps) {
  const { lastActiveKode, setLastActiveKode } = useCatalogScrollPosition();
  const startKode = useRef(lastActiveKode);
  const mainRef = useRef<HTMLElement | null>(null);
  const nodesRef = useRef<Record<string, HTMLElement | null>>({});
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeKode, setActiveKode] = useState<string | null>(null);

  useHeroPreload(products);

  useEffect(() => {
    if (startKode.current)
      nodesRef.current[startKode.current]?.scrollIntoView({ behavior: "auto", block: "start" });
  }, []);

  useEffect(() => {
    if (focus) nodesRef.current[focus.kode]?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [focus]);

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

  const handleActive = useCallback(
    (kode: string) => {
      setActiveKode(kode);
      setLastActiveKode(kode);
    },
    [setLastActiveKode],
  );

  const registerNode = useCallback((kode: string, node: HTMLElement | null) => {
    if (node) {
      nodesRef.current[kode] = node;
    } else {
      delete nodesRef.current[kode];
    }
  }, []);

  const activePosition = products.findIndex((p) => p.kode === activeKode) + 1;

  return (
    <>
      <main
        ref={mainRef}
        className="w-full h-dvh min-h-dvh overflow-y-scroll bg-aurum-bg snap-y snap-mandatory"
      >
        {products.map((model, index) => (
          <CatalogSlide
            key={model.kode}
            model={model}
            isLast={index === products.length - 1}
            isFirst={index === 0}
            soldOut={status.soldOut.has(model.kode)}
            limitedStok={!status.soldOut.has(model.kode) && status.limited.has(model.kode)}
            baru={status.baru.has(model.kode)}
            terlarisPeriode={status.terlaris.get(model.kode) ?? null}
            onActive={handleActive}
            registerNode={registerNode}
          />
        ))}
      </main>

      <div className="fixed top-[76px] right-6 z-40 font-body text-sm font-semibold tabular-nums text-aurum-text/70 pointer-events-none">
        {activePosition > 0 ? activePosition : 1} / {products.length}
      </div>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Kembali ke atas"
          className={`fixed left-6 z-30 w-11 h-11 flex items-center justify-center border border-aurum-border/30 bg-black/40 backdrop-blur text-aurum-text/80 hover:border-aurum-border hover:text-aurum-text active:scale-95 transition text-base ${hasBottomBar ? "bottom-20" : "bottom-6"}`}
        >
          &#8593;
        </button>
      )}
    </>
  );
}
