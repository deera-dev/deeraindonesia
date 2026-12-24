import { STORE_INFO } from "@deera/shared/lib/storeInfo";

const STORE_WA_NUMBER = STORE_INFO.wa.replace(/\D/g, "");

export function storeWaUrl(text?: string): string {
  const base = `https://wa.me/${STORE_WA_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function productWaText(kode: string, nama: string): string {
  return `Assalamu'alaikum, saya tertarik ambil grosir per seri produk ${kode} - ${nama}`;
}
