import { STORE_INFO } from "@deera/shared/lib/storeInfo";

const STORE_WA_NUMBER = STORE_INFO.wa.replace(/\D/g, "");

export function storeWaUrl(text?: string): string {
  const base = `https://wa.me/${STORE_WA_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function productWaText(kode: string): string {
  return `Assalamu'alaikum, saya tertarik ambil grosir per seri produk ${kode}`;
}

export function productsWaText(kodes: string[]): string {
  const [first] = kodes;
  if (kodes.length === 1 && first) return productWaText(first);
  return [
    `Assalamu'alaikum, saya mau tanya grosir per seri untuk ${kodes.length} model:`,
    ...kodes.map((kode) => `• ${kode}`),
  ].join("\n");
}
