import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Link } from "@tanstack/react-router";
import { Flame, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Product } from "../../../shared/products/schema";
import FavoriteButton from "../../favorites/components/FavoriteButton";
import { useFavorites } from "../../favorites/hooks";
import { countSeriWarna, TERLARIS_LABELS } from "../utils";
import AskButton from "./AskButton";

type CatalogModel = Product;

function SoldOutStamp({ className = "" }: { className?: string }) {
  return (
    <div
      className={
        "absolute z-10 w-fit rotate-[-10deg] border-[2px] border-aurum-danger/75 pl-2.5 pr-4 py-1 pointer-events-none whitespace-nowrap " +
        className
      }
      style={{ boxShadow: "0 0 0 1px rgba(217,112,95,0.18)" }}
    >
      <p
        className="font-body tracking-[0.12em] text-aurum-danger/85 text-sm uppercase leading-none select-none"
        style={{ textShadow: "0 0 12px rgba(217,112,95,0.3)" }}
      >
        Habis
      </p>
    </div>
  );
}

interface InfoBadgesProps {
  terlarisLabel?: string | null;
  baru?: boolean;
  limitedStok?: boolean;
  hasVideo?: boolean;
  detailCount: number;
}

function InfoBadges({ terlarisLabel, baru, limitedStok, hasVideo, detailCount }: InfoBadgesProps) {
  if (!terlarisLabel && !baru && !limitedStok && !hasVideo && !detailCount) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {terlarisLabel && (
        <span className="animate-chip-in inline-flex items-center gap-1 px-2.5 py-1 font-body text-[10px] tracking-[0.2em] whitespace-nowrap text-aurum-bg bg-aurum-warning uppercase">
          <Flame className="w-3 h-3" aria-hidden="true" />
          {terlarisLabel}
        </span>
      )}
      {baru && (
        <span className="animate-chip-in px-2.5 py-1 font-body text-[10px] tracking-[0.2em] text-aurum-on-accent bg-aurum-accent uppercase">
          Baru
        </span>
      )}
      {limitedStok && (
        <span className="animate-chip-in px-2.5 py-1 font-body text-[10px] tracking-[0.2em] text-aurum-danger border border-aurum-danger/50 bg-black/50 backdrop-blur uppercase">
          Stok Terbatas
        </span>
      )}
      {hasVideo && (
        <span className="animate-chip-in px-2.5 py-1 font-body text-[10px] tracking-[0.2em] text-aurum-text/90 border border-aurum-border/30 bg-black/50 backdrop-blur uppercase inline-flex items-center gap-1">
          <Play className="w-3 h-3" aria-hidden="true" />
          Video
        </span>
      )}
      {detailCount > 0 && (
        <span className="animate-chip-in px-2.5 py-1 font-body text-[10px] tracking-[0.2em] text-aurum-text/90 border border-aurum-border/30 bg-black/50 backdrop-blur uppercase">
          +{detailCount} Foto
        </span>
      )}
    </div>
  );
}

interface CatalogSlideProps {
  model: CatalogModel;
  isLast: boolean;
  isFirst?: boolean;
  soldOut?: boolean;
  limitedStok?: boolean;
  baru?: boolean;
  terlarisPeriode?: string | null;
  onActive?: (kode: string) => void;
  registerNode?: (kode: string, node: HTMLElement | null) => void;
}

export default function CatalogSlide({
  model,
  isLast,
  isFirst = false,
  soldOut = false,
  limitedStok = false,
  baru = false,
  terlarisPeriode = null,
  onActive,
  registerNode,
}: CatalogSlideProps) {
  const { favoriteKodes, toggle } = useFavorites();
  const heroSrc = cldUrl(model.image, { width: 1200 }) ?? undefined;
  const blurSrc = cldUrl(model.image, { width: 400 }) ?? undefined;
  const ref = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(isFirst);
  const sizeNames = (model.variants ?? []).map((v) => v.size);
  const detailCount = (model.detail ?? []).length;
  const isFavorite = favoriteKodes.has(model.kode);
  const terlarisLabel = terlarisPeriode ? TERLARIS_LABELS[terlarisPeriode] : null;
  const seriWarnaCount = countSeriWarna(model);
  const seriLabel = seriWarnaCount > 1 ? `1 Seri · ${seriWarnaCount} Warna` : null;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setActive(entry.isIntersecting);
        if (entry.isIntersecting) onActive?.(model.kode);
      },
      {
        threshold: 0.6,
        rootMargin: "-10% 0px -10% 0px",
      },
    );
    /* v8 ignore next @preserve -- ref.current selalu terisi saat effect ini
       jalan (React commit ref sebelum effect); guard ini hanya defensif &
       tidak bisa dipicu lewat render normal, jadi cabang false-nya
       dikecualikan dari coverage. */
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [model.kode, onActive]);

  useEffect(() => {
    registerNode?.(model.kode, ref.current);
    return () => registerNode?.(model.kode, null);
  }, [model.kode, registerNode]);

  return (
    <section
      ref={ref}
      className="relative w-full h-dvh snap-start snap-always bg-aurum-bg overflow-hidden lg:h-auto lg:min-h-dvh lg:grid lg:grid-cols-[1fr_2fr] lg:items-center"
    >
      <div className="absolute inset-0 z-0 hidden overflow-hidden lg:block">
        <img
          src={blurSrc}
          alt=""
          aria-hidden
          className="object-cover object-[50%_10%] w-full h-full blur-sm opacity-90"
        />
        <div className="absolute inset-0 bg-black/60" />
      </div>

      <Link
        to="/code/$kode"
        params={{ kode: model.kode }}
        aria-label={`Lihat detail ${model.nama}`}
        className="absolute inset-0 z-20"
      />

      <div
        className={
          "relative z-20 hidden lg:flex lg:flex-col lg:justify-end lg:pb-24 lg:pl-20 transition-opacity pointer-events-none " +
          (active ? "animate-fade-in-up" : "")
        }
      >
        <div className="flex items-center gap-3 mb-4">
          <InfoBadges
            terlarisLabel={terlarisLabel}
            baru={baru}
            limitedStok={limitedStok}
            hasVideo={!!model.video}
            detailCount={detailCount}
          />
          <div className="ml-auto flex flex-shrink-0 items-center gap-2">
            <AskButton kode={model.kode} nama={model.nama} />
            <FavoriteButton
              active={isFavorite}
              onToggle={() => toggle(model.kode)}
              className="pointer-events-auto border border-aurum-border/15 bg-black/30"
            />
          </div>
        </div>
        <div className="relative w-fit">
          {soldOut && <SoldOutStamp className="-top-4 right-2" />}
          <p className="font-display text-aurum-accent text-[60px] leading-none">{model.kode}</p>
        </div>
        <p className="mt-4 font-display text-aurum-text/65 text-3xl leading-tight">{model.nama}</p>
        <div className="w-16 h-px mt-7 bg-aurum-accent/40" />
        {sizeNames.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {sizeNames.map((s) => (
              <span
                key={s}
                className="px-3 py-1.5 font-body text-sm tracking-[0.15em] text-aurum-accent/80 border border-aurum-accent/35 uppercase"
              >
                {s}
              </span>
            ))}
          </div>
        )}
        {model.seri_warna && (
          <img
            src={cldUrl(model.seri_warna, { width: 700 })}
            alt={`Seri warna ${model.nama}`}
            loading="lazy"
            className="pointer-events-auto mt-6 w-72 xl:w-80 aspect-[3/2] object-cover border-2 border-aurum-border/80 shadow-[0_4px_20px_rgba(0,0,0,0.55)]"
          />
        )}
        {seriLabel && (
          <p className="mt-3 font-body text-xs tracking-[0.25em] text-aurum-text/50 uppercase">
            Grosir · {seriLabel}
          </p>
        )}
      </div>

      <div className="relative z-10 w-full h-full lg:flex lg:items-center lg:justify-center">
        <img
          src={heroSrc}
          alt={model.nama}
          loading={isFirst ? "eager" : "lazy"}
          fetchPriority={isFirst ? "high" : "auto"}
          decoding="async"
          sizes="100vw"
          className="absolute inset-0 w-full h-full object-cover lg:static lg:h-[90vh] lg:w-auto lg:object-contain transition-opacity duration-[800ms] ease-in-out"
          style={{
            opacity: active ? 1 : 0,
          }}
        />
      </div>

      <div
        className={
          "absolute bottom-0 left-0 z-20 w-full lg:hidden transition-opacity pointer-events-none " +
          (active ? "animate-fade-in-up" : "")
        }
      >
        <div className="pt-48 pb-20 bg-gradient-to-t from-black via-black/60 to-transparent px-7 sm:pt-56 sm:pb-24 sm:px-12 md:px-16">
          <div className="flex items-center gap-3 mb-4">
            <InfoBadges
              terlarisLabel={terlarisLabel}
              baru={baru}
              limitedStok={limitedStok}
              hasVideo={!!model.video}
              detailCount={detailCount}
            />
            <div className="ml-auto flex flex-shrink-0 items-center gap-2">
              <AskButton kode={model.kode} nama={model.nama} />
              <FavoriteButton
                active={isFavorite}
                onToggle={() => toggle(model.kode)}
                className="pointer-events-auto border border-aurum-border/15 bg-black/30"
              />
            </div>
          </div>
          <div className="relative w-fit">
            {soldOut && <SoldOutStamp className="-top-3 right-1 sm:-top-4 sm:right-2" />}
            <p className="font-display text-aurum-accent text-4xl leading-none whitespace-nowrap sm:text-5xl md:text-6xl">
              {model.kode}
            </p>
          </div>
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="mt-3 font-display text-aurum-text/60 text-2xl leading-tight sm:text-3xl">
                {model.nama}
              </p>
              {sizeNames.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {sizeNames.map((s) => (
                    <span
                      key={s}
                      className="px-3 py-1.5 font-body text-sm tracking-[0.1em] text-aurum-accent/70 border border-aurum-accent/30 uppercase"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {(model.seri_warna || seriLabel) && (
              <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
                {model.seri_warna && (
                  <img
                    src={cldUrl(model.seri_warna, { width: 480 })}
                    alt={`Seri warna ${model.nama}`}
                    loading="lazy"
                    className="w-32 h-20 sm:w-40 sm:h-24 md:w-48 md:h-28 object-cover border-2 border-aurum-border/80 shadow-[0_4px_20px_rgba(0,0,0,0.55)]"
                  />
                )}
                {seriLabel && (
                  <p className="font-body text-[10px] tracking-[0.2em] text-aurum-text/55 uppercase whitespace-nowrap">
                    {seriLabel}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {!isLast && (
        <div className="absolute z-10 -translate-x-1/2 bottom-6 left-1/2 lg:hidden">
          <div className="w-1.5 h-1.5 rounded-full bg-aurum-accent/50 animate-pulse" />
        </div>
      )}
    </section>
  );
}
