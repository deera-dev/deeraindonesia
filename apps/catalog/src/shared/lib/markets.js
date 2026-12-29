export const MARKETS = [
  {
    slug: "tasik-cideng",
    name: "Pasar Tasik Cideng",
    title: "Grosir Gamis Pasar Tasik Cideng, Jakarta | Deera Indonesia",
    heading: "Grosir Gamis di Pasar Tasik Cideng, Jakarta",
    description:
      "Lapak grosir gamis Deera Indonesia di Pasar Tasik Cideng, Jakarta Pusat. Buka Senin & Kamis, 03.00 – 12.00 WIB. Pembelian per seri untuk toko & reseller.",
    addressLines: [
      "Jl. Cideng Timur, RT 5 RW 1.",
      "Gg. 8 Zona C, Samping Pom Bensin",
      "Petojo Selatan, Gambir, Jakarta Pusat",
    ],
    hours: "03.00 – 12.00 WIB",
    days: "Senin & Kamis",
    postalAddress: {
      streetAddress: "Jl. Cideng Timur RT 5 RW 1, Gg. 8 Zona C",
      addressLocality: "Jakarta Pusat",
      addressRegion: "DKI Jakarta",
      postalCode: "10130",
      addressCountry: "ID",
    },
    opening: { dayOfWeek: ["Monday", "Thursday"], opens: "03:00", closes: "12:00" },
  },
  {
    slug: "tegalgubug",
    name: "Pasar Sandang Tegalgubug",
    title: "Grosir Gamis Tegalgubug, Cirebon | Deera Indonesia",
    heading: "Grosir Gamis di Pasar Sandang Tegalgubug, Cirebon",
    description:
      "Lapak grosir gamis Deera Indonesia di Pasar Sandang Tegalgubug, Cirebon. Buka Jumat, 04.00 – 14.00 WIB. Pembelian per seri untuk toko & reseller.",
    addressLines: ["Jl. Pantura, Blok E", "Tegalgubug, Arjawinangun, Cirebon"],
    hours: "04.00 – 14.00 WIB",
    days: "Jumat",
    postalAddress: {
      streetAddress: "Jl. Pantura, Blok E, Tegalgubug, Arjawinangun",
      addressLocality: "Cirebon",
      addressRegion: "Jawa Barat",
      postalCode: "45162",
      addressCountry: "ID",
    },
    opening: { dayOfWeek: ["Friday"], opens: "04:00", closes: "14:00" },
  },
];

export function findMarket(slug) {
  return MARKETS.find((m) => m.slug === slug) ?? null;
}

export function marketMapUrl(market) {
  const query = `${market.name}, ${market.postalAddress.addressLocality}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
