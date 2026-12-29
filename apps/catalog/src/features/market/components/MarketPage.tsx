import { PhotoGrid } from "@deera/shared/components/aurum";
import { Link, Navigate, useParams } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import ProductTile from "../../../shared/components/ProductTile";
import WaLink from "../../../shared/components/WaLink";
import useDocumentMeta from "../../../shared/hooks/useDocumentMeta";
import { findMarket, MARKETS, marketMapUrl } from "../../../shared/lib/markets";
import { buildMarketJsonLd, marketUrl, productLabel } from "../../../shared/lib/seo";
import { GROSIR_POINTS, GROSIR_STEPS } from "../../../shared/lib/wholesale";
import { useProducts } from "../../../shared/products/hooks";
import { storeWaUrl } from "../../../shared/whatsapp";
import { trackEvent } from "../../analytics";
import { sortCatalogProducts } from "../../product-catalog/utils";

const LATEST_COUNT = 8;

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 font-display text-xl font-extrabold leading-tight">{children}</h2>;
}

export default function MarketPage() {
  const { slug } = useParams({ strict: false });
  const market = findMarket(slug);
  const { products } = useProducts();

  useDocumentMeta(
    market
      ? {
          title: market.title,
          description: market.description,
          canonical: marketUrl(market),
          jsonLd: buildMarketJsonLd(market),
        }
      : {},
  );

  if (!market) return <Navigate to="/catalog" replace />;

  const latest = sortCatalogProducts(products).slice(0, LATEST_COUNT);
  const others = MARKETS.filter((m) => m.slug !== market.slug);
  const waText = `Assalamu'alaikum, saya ingin tanya grosir per seri di lapak Deera ${market.name}.`;

  return (
    <main className="min-h-dvh bg-aurum-bg text-aurum-text px-4 pt-3 pb-10 sm:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/catalog"
          className="inline-flex items-center min-h-11 pr-3 font-body text-sm font-bold text-aurum-text-muted hover:text-aurum-text transition"
        >
          ← Katalog
        </Link>

        <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-tight lg:text-4xl">
          {market.heading}
        </h1>

        <section
          aria-label="Alamat dan jam buka"
          className="mt-4 p-4 rounded-[22px] bg-aurum-surface font-body"
        >
          <p className="text-base font-extrabold">
            Buka: {market.hours} · {market.days}
          </p>
          <address className="mt-1.5 not-italic text-base leading-relaxed text-aurum-text-muted">
            {market.addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <div className="grid grid-cols-1 gap-2 mt-4 sm:grid-cols-2">
            <WaLink
              href={storeWaUrl(waText)}
              onClick={() => trackEvent("click_wa", { place: `market_${market.slug}` })}
            >
              Tanya via WhatsApp
            </WaLink>
            <a
              href={marketMapUrl(market)}
              target="_blank"
              rel="noopener noreferrer"
              className="aurum-btn aurum-btn--outline aurum-btn--md"
            >
              <MapPin className="w-5 h-5" aria-hidden="true" />
              Buka di Maps
            </a>
          </div>
        </section>

        <p className="mt-5 font-body text-base text-aurum-text-muted leading-relaxed">
          {market.description}
        </p>

        {latest.length > 0 && (
          <section className="mt-8">
            <SectionTitle>Model Terbaru</SectionTitle>
            <PhotoGrid columns={2}>
              {latest.map((product) => (
                <ProductTile key={product.kode} product={product} meta={productLabel(product)} />
              ))}
            </PhotoGrid>
          </section>
        )}

        <section className="mt-8">
          <SectionTitle>Ketentuan Grosir</SectionTitle>
          <ul className="space-y-3">
            {GROSIR_POINTS.map((point) => (
              <li
                key={point.title}
                className="font-body text-base text-aurum-text-muted leading-relaxed"
              >
                <span className="block font-bold text-aurum-text">{point.title}</span>
                {point.body}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          <SectionTitle>Langkah Order</SectionTitle>
          <ol className="pl-5 space-y-2 list-decimal font-body text-base text-aurum-text-muted leading-relaxed">
            {GROSIR_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="mt-8">
          <SectionTitle>Lapak Lainnya</SectionTitle>
          {others.map((m) => (
            <Link
              key={m.slug}
              to="/pasar/$slug"
              params={{ slug: m.slug }}
              className="flex items-center min-h-11 font-body text-base font-bold text-aurum-text hover:text-aurum-accent transition"
            >
              {m.name} · {m.days} →
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
