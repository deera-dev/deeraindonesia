import { Link, Navigate, useParams } from "react-router-dom";
import { usePublicProducts } from "@deera/shared/features/products/hooks";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { WhatsApp } from "../../../shared/components/WhatsApp";
import useDocumentMeta from "../../../shared/hooks/useDocumentMeta";
import { MARKETS, findMarket } from "../../../shared/lib/markets";
import { buildMarketJsonLd, marketUrl, productLabel } from "../../../shared/lib/seo";
import { GROSIR_POINTS, GROSIR_STEPS } from "../../../shared/lib/wholesale";
import { trackEvent } from "../../analytics";
import { sortCatalogProducts } from "../../product-catalog/utils";

const LATEST_COUNT = 8;

function SectionTitle({ children }) {
  return (
    <h2 className="mb-4 font-editorial text-xs tracking-[0.25em] text-[#cab170]/90 uppercase">{children}</h2>
  );
}

export default function MarketPage() {
  const { slug } = useParams();
  const market = findMarket(slug);
  const { products } = usePublicProducts();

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
    <main className="min-h-screen bg-black text-white px-6 py-10 sm:px-10 md:px-16">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/catalog"
          className="font-editorial text-sm tracking-[0.3em] text-white/50 uppercase hover:text-white/80 transition py-2"
        >
          ← Katalog
        </Link>

        <h1 className="mt-8 font-headline text-[#cab170] text-4xl lg:text-5xl leading-tight">{market.heading}</h1>
        <p className="mt-5 font-editorial text-base text-white/70 leading-relaxed">{market.description}</p>

        <section className="mt-10">
          <SectionTitle>Alamat &amp; Jam Buka</SectionTitle>
          <address className="not-italic font-editorial text-base text-white/70 leading-relaxed">
            {market.addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <p className="mt-3 font-editorial text-sm text-white/60">
            Buka: {market.hours} · {market.days}
          </p>
        </section>

        <section className="mt-10">
          <SectionTitle>Ketentuan Grosir</SectionTitle>
          <ul className="space-y-4">
            {GROSIR_POINTS.map((point) => (
              <li key={point.title} className="font-editorial text-base text-white/70 leading-relaxed">
                <span className="block text-white/90">{point.title}</span>
                {point.body}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <SectionTitle>Langkah Order</SectionTitle>
          <ol className="pl-5 space-y-2 list-decimal font-editorial text-base text-white/70 leading-relaxed">
            {GROSIR_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <a
          href={`https://wa.me/62811947254?text=${encodeURIComponent(waText)}`}
          onClick={() => trackEvent("click_wa", { place: `market_${market.slug}` })}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center w-full gap-3 py-4 mt-10 font-editorial text-sm tracking-[0.25em] uppercase border border-white/20 hover:border-[#cab170]/60 text-white/70 hover:text-[#cab170] transition"
        >
          <WhatsApp className="w-5 h-5 text-green-400" />
          Hubungi via WhatsApp
        </a>

        {latest.length > 0 && (
          <section className="mt-12">
            <SectionTitle>Model Terbaru</SectionTitle>
            <div className="flex flex-wrap -mx-2">
              {latest.map((product) => (
                <Link key={product.kode} to={`/code/${product.kode}`} className="block w-1/2 px-2 mb-6 sm:w-1/4 group">
                  <img
                    src={cldUrl(product.image, { width: 400 })}
                    alt={`${productLabel(product)} ${product.kode}`}
                    loading="lazy"
                    className="object-cover w-full aspect-[3/4]"
                  />
                  <span className="block mt-2 font-editorial text-sm text-white/70 group-hover:text-[#cab170] transition">
                    {productLabel(product)}
                  </span>
                  <span className="block font-editorial text-xs text-white/50">{product.kode}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8 mb-6">
          <SectionTitle>Lapak Lainnya</SectionTitle>
          {others.map((m) => (
            <Link
              key={m.slug}
              to={`/pasar/${m.slug}`}
              className="block py-2 font-editorial text-base text-white/70 hover:text-[#cab170] transition"
            >
              {m.name} · {m.days} →
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
