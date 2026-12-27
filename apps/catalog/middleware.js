import { next } from "@vercel/edge";
import { MARKETS, findMarket } from "./src/shared/lib/markets.js";
import {
  CATALOG_HEADING,
  CATALOG_TITLE,
  SITE,
  buildMarketJsonLd,
  buildProductMeta,
  lowestPrice,
  marketUrl,
  productColors,
  productLabel,
  productUrl,
  sizeTexts,
} from "./src/shared/lib/seo.js";
import { GROSIR_POINTS, GROSIR_STEPS } from "./src/shared/lib/wholesale.js";

export const config = {
  matcher: ["/", "/catalog", "/code/:kode*", "/pasar/:slug*"],
};

const BOT_UA_REGEX =
  /facebookexternalhit|Facebot|WhatsApp|Twitterbot|TelegramBot|Slackbot|LinkedInBot|Discordbot|Pinterest|redditbot|vkShare|SkypeUriPreview|Googlebot|Google-InspectionTool|Bingbot|GPTBot|OAI-SearchBot|ChatGPT-User|PerplexityBot|ClaudeBot/i;

const LIST_COLUMNS = "kode,nama,bahan,image,variants";
const RELATED_COUNT = 8;

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

function cldImage(url, size) {
  if (!url || typeof url !== "string") return `${SITE}/og-image.jpg`;
  if (!url.includes("/upload/")) return url;
  const [before, after] = url.split("/upload/");
  return `${before}/upload/f_auto,q_auto,w_${size},h_${size},c_fill/${after}`;
}

function cldOgImage(url) {
  return cldImage(url, 1200);
}

function pathParam(pathname, prefix) {
  return decodeURIComponent(pathname.slice(prefix.length).replace(/\/+$/, ""));
}

async function fetchPublicProducts(query) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/products_public?${query}`, {
      headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

function fetchListedProducts(order, limit) {
  return fetchPublicProducts(`select=${LIST_COLUMNS}&image=not.is.null&order=${order}&limit=${limit}`);
}

function nearbyProducts(products, kode) {
  const index = products.findIndex((p) => p.kode === kode);
  if (index === -1) return products.slice(0, RELATED_COUNT);
  const start = Math.max(0, Math.min(index - RELATED_COUNT / 2, products.length - RELATED_COUNT - 1));
  return products.slice(start, start + RELATED_COUNT + 1).filter((p) => p.kode !== kode);
}

function productName(product) {
  return `${productLabel(product)} (${product.kode})`;
}

function renderProductList(products) {
  const items = products.map((p) => {
    const name = escapeHtml(productName(p));
    return `<li><a href="${escapeHtml(productUrl(p.kode))}"><img src="${escapeHtml(cldImage(p.image, 600))}" alt="${name}" width="300" height="300" loading="lazy" />${name}</a></li>`;
  });
  return `<ul>\n${items.join("\n")}\n</ul>`;
}

function renderMarketLinks(markets) {
  const items = markets.map(
    (m) => `<li><a href="${marketUrl(m)}">${escapeHtml(m.heading)}</a> (${escapeHtml(`${m.days}, ${m.hours}`)})</li>`,
  );
  return `<ul>${items.join("")}</ul>`;
}

function htmlResponse({ title, description, url, image, type = "website", jsonLd, body }) {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="canonical" href="${escapeHtml(url)}" />
<meta property="og:type" content="${type}" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:image" content="${escapeHtml(image)}" />
<meta property="og:url" content="${escapeHtml(url)}" />
<meta property="og:site_name" content="Deera Indonesia" />
<meta property="og:locale" content="id_ID" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${escapeHtml(image)}" />
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
</head>
<body>
${body}
</body>
</html>`;
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
}

async function renderProduct(kode) {
  const [rows, listed] = await Promise.all([
    fetchPublicProducts(
      `kode=eq.${encodeURIComponent(kode)}&select=kode,nama,bahan,image,variants,warna,detail&limit=1`,
    ),
    fetchListedProducts("position.asc", 500),
  ]);
  const product = rows?.[0];
  if (!product) return next();

  const { title, heading, description, material, url } = buildProductMeta(product);
  const image = cldOgImage(product.image);
  const low = lowestPrice(product);
  const colors = productColors(product);
  const sizes = sizeTexts(product);
  const details = [
    material && `<li>Bahan: ${escapeHtml(material)}</li>`,
    ...sizes.map((size) => `<li>Ukuran: ${escapeHtml(size)}</li>`),
    colors.length && `<li>Warna dalam 1 seri: ${escapeHtml(colors.join(", "))}</li>`,
  ].filter(Boolean);
  const related = nearbyProducts(listed ?? [], product.kode);

  return htmlResponse({
    title,
    description,
    url,
    image,
    type: "product",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Product",
      name: productName(product),
      sku: product.kode,
      description,
      brand: { "@type": "Brand", name: "Deera Indonesia" },
      image: [image, ...(Array.isArray(product.detail) ? product.detail.slice(0, 4).map(cldOgImage) : [])],
      ...(low
        ? { offers: { "@type": "Offer", url, priceCurrency: "IDR", price: String(low), itemCondition: "https://schema.org/NewCondition" } }
        : {}),
    },
    body: [
      `<p><a href="${SITE}/catalog">Katalog</a></p>`,
      `<h1>${escapeHtml(heading)}</h1>`,
      `<img src="${escapeHtml(image)}" alt="${escapeHtml(productName(product))}" width="1200" height="1200" />`,
      `<p>${escapeHtml(description)}</p>`,
      details.length ? `<ul>${details.join("")}</ul>` : "",
      related.length ? `<h2>Model lainnya</h2>\n${renderProductList(related)}` : "",
      `<h2>Lapak Deera</h2>\n${renderMarketLinks(MARKETS)}`,
    ].join("\n"),
  });
}

export async function renderCatalog() {
  const rows = await fetchListedProducts("position.asc", 500);
  if (!rows?.length) return next();
  const description = `Katalog ${rows.length} model grosir gamis dan busana muslim premium Deera Indonesia, pembelian per seri. Tersedia di Pasar Tasik Cideng Jakarta dan Pasar Sandang Tegalgubug Cirebon.`;

  return htmlResponse({
    title: CATALOG_TITLE,
    description,
    url: `${SITE}/catalog`,
    image: `${SITE}/og-image.jpg`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: CATALOG_TITLE,
      url: `${SITE}/catalog`,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: rows.length,
        itemListElement: rows.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: productUrl(p.kode),
          name: productName(p),
          image: cldOgImage(p.image),
        })),
      },
    },
    body: [
      `<h1>${escapeHtml(CATALOG_HEADING)}</h1>`,
      `<p>${escapeHtml(description)}</p>`,
      renderMarketLinks(MARKETS),
      renderProductList(rows),
    ].join("\n"),
  });
}

async function renderMarket(slug) {
  const market = findMarket(slug);
  if (!market) return next();
  const latest = await fetchListedProducts("created_at.desc", RELATED_COUNT);

  return htmlResponse({
    title: market.title,
    description: market.description,
    url: marketUrl(market),
    image: `${SITE}/og-image.jpg`,
    jsonLd: buildMarketJsonLd(market),
    body: [
      `<p><a href="${SITE}/catalog">Katalog</a></p>`,
      `<h1>${escapeHtml(market.heading)}</h1>`,
      `<p>${escapeHtml(market.description)}</p>`,
      `<h2>Alamat &amp; Jam Buka</h2>`,
      `<address>${market.addressLines.map(escapeHtml).join("<br />")}</address>`,
      `<p>Buka: ${escapeHtml(`${market.hours} · ${market.days}`)}</p>`,
      `<h2>Ketentuan Grosir</h2>`,
      `<ul>${GROSIR_POINTS.map((p) => `<li>${escapeHtml(p.title)}: ${escapeHtml(p.body)}</li>`).join("")}</ul>`,
      `<h2>Langkah Order</h2>`,
      `<ol>${GROSIR_STEPS.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>`,
      latest?.length ? `<h2>Model Terbaru</h2>\n${renderProductList(latest)}` : "",
      `<h2>Lapak Lainnya</h2>\n${renderMarketLinks(MARKETS.filter((m) => m.slug !== market.slug))}`,
    ].join("\n"),
  });
}

export default async function middleware(request) {
  if (!BOT_UA_REGEX.test(request.headers.get("user-agent") || "")) return next();

  const { pathname } = new URL(request.url);
  if (pathname === "/" || pathname === "/catalog") return renderCatalog();
  if (pathname.startsWith("/pasar/")) return renderMarket(pathParam(pathname, "/pasar/"));
  const kode = pathParam(pathname, "/code/");
  return kode ? renderProduct(kode) : next();
}
