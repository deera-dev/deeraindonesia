export const SITE = "https://deera.id";
export const STORE_PHONE = "+62811947254";
export const CATALOG_TITLE = "Grosir Gamis & Busana Muslim Premium | Deera Indonesia";
export const CATALOG_HEADING = "Grosir Gamis & Busana Muslim Premium Deera Indonesia";

const GARMENT_WORDS = /\b(gamis|midi|super|jumbo|mukena)\b/gi;

function sameText(a, b) {
  return (
    String(a ?? "")
      .trim()
      .toLowerCase() ===
    String(b ?? "")
      .trim()
      .toLowerCase()
  );
}

function titleCase(text) {
  if (text !== text.toUpperCase()) return text;
  return text
    .toLowerCase()
    .replace(/(^|[\s(/-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());
}

function productSizes(product) {
  return (product.variants ?? []).filter((v) => v?.size);
}

export function productColors(product) {
  return (Array.isArray(product.warna) ? product.warna : []).filter((w) => w && w !== "_");
}

export function garmentType(product) {
  if (/mukena/i.test(product.nama ?? "")) return "Mukena";
  const size = productSizes(product)[0]?.size ?? "";
  if (/gamis/i.test(size)) return titleCase(size.trim());
  if (/midi|jumbo/i.test(size)) return `Gamis ${titleCase(size.trim())}`;
  return /gamis/i.test(product.nama ?? "") ? "Gamis" : "Busana Muslim";
}

export function productLabel(product) {
  const source = [product.nama, product.bahan].find(
    (text) => text && !sameText(text, product.kode),
  );
  const extra = titleCase(source ?? "")
    .replace(GARMENT_WORDS, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [garmentType(product), extra].filter(Boolean).join(" ");
}

export function productUrl(kode) {
  return `${SITE}/code/${encodeURIComponent(kode)}`;
}

export function sizeTexts(product) {
  return productSizes(product).map((v) =>
    [v.size, v.ld && `LD ${v.ld} cm`, v.pb && `PB ${v.pb} cm`].filter(Boolean).join(", "),
  );
}

export function buildProductMeta(product) {
  const label = productLabel(product);
  const heading = `Grosir ${label} (${product.kode})`;
  const material =
    product.bahan && !sameText(product.bahan, product.kode) ? titleCase(product.bahan) : null;
  const colors = productColors(product);
  const sizes = [...new Set(productSizes(product).map((v) => titleCase(v.size)))];
  const facts = [
    material && `Bahan ${material}.`,
    sizes.length && `Ukuran ${sizes.join(", ")}.`,
    colors.length && `1 seri isi ${colors.length} warna.`,
  ].filter(Boolean);
  return {
    label,
    heading,
    material,
    url: productUrl(product.kode),
    title: `Grosir ${label} ${product.kode} | Deera Indonesia`,
    description: [
      `${heading} dari Deera Indonesia.`,
      ...facts,
      "Khusus pembelian per seri untuk toko & reseller.",
    ].join(" "),
  };
}

export function buildProductJsonLd(product, images) {
  const { label, heading, description, url } = buildProductMeta(product);
  return {
    "@context": "https://schema.org",
    // Product markup needs a price or rating, and prices stay hidden from Google.
    "@type": "ItemPage",
    "@id": url,
    url,
    name: heading,
    headline: `${label} (${product.kode})`,
    description,
    inLanguage: "id",
    isPartOf: { "@type": "WebSite", name: "Deera Indonesia", url: SITE },
    ...(images.length ? { image: images } : {}),
  };
}

export function marketUrl(market) {
  return `${SITE}/pasar/${market.slug}`;
}

export function buildMarketJsonLd(market) {
  return {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    "@id": `${marketUrl(market)}#store`,
    name: `Deera Indonesia ${market.name}`,
    description: market.description,
    url: marketUrl(market),
    image: `${SITE}/og-image.jpg`,
    telephone: STORE_PHONE,
    address: { "@type": "PostalAddress", ...market.postalAddress },
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", ...market.opening }],
  };
}
