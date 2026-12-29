/** "HITAM" from the database, "Hitam" on screen. "_" means no color yet. */
export function warnaName(warna: string | null | undefined): string {
  if (!warna || warna === "_") return "Belum ada warna";
  return warna.toLowerCase().replace(/(^|[\s/-])\p{L}/gu, (c) => c.toUpperCase());
}
