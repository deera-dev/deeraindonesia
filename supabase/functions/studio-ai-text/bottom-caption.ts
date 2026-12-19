import {
  type CaptionProductContext,
  CONTENT_THEMES,
  type ContentTheme,
  THEME_GUIDANCE,
  THEME_LABELS,
} from "./caption.ts";

export interface BottomCaptionRequest {
  productKode: string;
  theme: ContentTheme;
  extraNotes?: string;
  headlineText?: string;
}

export const BOTTOM_CAPTION_MAX = 200;

export const BOTTOM_CAPTION_SYSTEM_PROMPT = [
  "Kamu adalah social media specialist top-tier untuk Deera Indonesia, brand fashion muslim (gamis & mukena) asal Indonesia.",
  "Tugasmu: tulis SATU kalimat pendek (maksimal ~90 karakter) untuk bar teks di bagian BAWAH sebuah poster Instagram — ini kalimat PENUTUP CERITA yang melanjutkan mood dari headline poster (kalau headline diberikan), BUKAN tagline manfaat/fitur produk.",
  "JANGAN jelaskan manfaat/fitur produk (mis. 'nyaman dipakai', 'cocok untuk sehari-hari', 'pilihan warna lengkap'). Fokus ke perasaan/kesan/cerita yang ingin diingat audiens — anggap ini kalimat penutup dari sepotong cerita pendek, bukan brosur produk.",
  "Balas HANYA kalimatnya saja, tanpa tanda kutip, tanpa label, tanpa penjelasan lain di luar kalimat itu sendiri.",
  "ATURAN ANTI-HALUSINASI (WAJIB): JANGAN mengarang bahan/harga/diskon/testimoni/statistik/jumlah stok yang tidak ada di data produk di bawah.",
].join("\n");

function trimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseBottomCaptionRequest(raw: unknown): BottomCaptionRequest {
  const input = (raw ?? {}) as Record<string, unknown>;
  const productKode = trimmed(input.productKode);
  if (!productKode) throw new Error("Kode produk wajib diisi.");
  if (!CONTENT_THEMES.includes(input.theme as ContentTheme)) {
    throw new Error("Tema konten tidak dikenal.");
  }
  const headlineText = trimmed(input.headlineText);
  if (headlineText.length > 200) throw new Error("Judul poster terlalu panjang (maks 200 huruf).");
  const notes = trimmed(input.extraNotes);
  return {
    productKode,
    theme: input.theme as ContentTheme,
    extraNotes: notes || undefined,
    headlineText: headlineText || undefined,
  };
}

export function buildBottomCaptionPrompt(input: {
  product: CaptionProductContext;
  theme: ContentTheme;
  extraNotes?: string;
  headlineText?: string;
}): string {
  const { product, theme, extraNotes, headlineText } = input;
  return [
    "DATA PRODUK (fakta, jangan tambah-tambahi):",
    `- Kode: ${product.kode}`,
    `- Nama: ${product.nama}`,
    product.bahan ? `- Bahan: ${product.bahan}` : null,
    "",
    `TEMA POSTINGAN: ${THEME_LABELS[theme]}`,
    THEME_GUIDANCE[theme],
    headlineText ? `\nHEADLINE POSTER SAAT INI (lanjutkan mood-nya): "${headlineText}"` : "",
    extraNotes ? `\nCATATAN TAMBAHAN DARI ADMIN (boleh dipakai sbg fakta):\n${extraNotes}` : "",
    "",
    "Tulis SATU kalimat bottomCaption sesuai aturan di system prompt.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function parseBottomCaptionOutput(raw: string): { bottomCaption: string } {
  const text = raw
    .trim()
    .replace(/^["\u201c\u2018]|["\u201d\u2019]$/g, "")
    .trim()
    .slice(0, BOTTOM_CAPTION_MAX)
    .trim();
  if (!text) throw new Error("AI tidak memberi kalimat yang bisa dipakai. Coba lagi.");
  return { bottomCaption: text };
}
