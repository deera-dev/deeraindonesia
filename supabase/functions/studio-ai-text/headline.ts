import {
  type CaptionProductContext,
  CONTENT_THEMES,
  type ContentTheme,
  THEME_GUIDANCE,
  THEME_LABELS,
} from "./caption.ts";

export interface HeadlineRequest {
  productKode: string;
  theme: ContentTheme;
  extraNotes?: string;
}

export interface HeadlineLine {
  text: string;
  script: boolean;
}

export interface HeadlineResult {
  headline: HeadlineLine[];
  subtitle?: string;
  bottomCaption?: string;
}

export const HEADLINE_SYSTEM_PROMPT = [
  "Kamu adalah social media specialist top-tier untuk Deera Indonesia, brand fashion muslim (gamis & mukena) asal Indonesia.",
  "Tugasmu SEKARANG: menyarankan HEADLINE pendek untuk poster/gambar Instagram yang dirender di atas foto produk — gaya majalah fashion premium, singkat, puitis, hangat, elegan. Ini BUKAN caption panjang.",
  "Ini adalah copywriting KREATIF bertema/mood, bukan copy jualan. Tulis seolah judul editorial majalah fashion — evokasi CERITA, momen, atau perasaan, BUKAN kalimat promosi. Contoh nada yang BENAR: 'Untuk Momen Berkumpul yang Hangat', 'Anggun di Setiap Langkah', 'Kelembutan yang Berbicara Sendiri'. Contoh nada yang SALAH/terlalu jualan (hindari): 'Koleksi Terbaru, Buruan Order!', 'Gamis Nyaman untuk Sehari-hari', 'Tampil Cantik dengan Deera' — ini terdengar seperti iklan, bukan cerita.",
  "LARANGAN KATA/FRASA (WAJIB DIHINDARI di headline maupun bottomCaption, kecuali tema promo yang memang butuh CTA): jangan pakai kata 'nyaman dipakai', 'nyaman digunakan', 'pilihan warna', 'koleksi terbaru', 'tersedia', 'order', 'DM', 'chat', 'dapatkan', 'miliki sekarang', atau kalimat apa pun yang menjelaskan MANFAAT/FITUR produk secara langsung. Anggap headline/bottomCaption ini sepotong kalimat dari CERITA PENDEK atau CATATAN HARIAN seseorang — bukan brosur produk. Kalau kalimat yang kamu tulis bisa muncul di iklan e-commerce mana pun, itu tandanya masih terlalu jualan — tulis ulang jadi lebih personal/naratif.",
  "TAPI tetap jangan membuat klaim faktual spesifik (bahan/harga/diskon/stok) yang tidak ada di data produk.",
  "Balas HANYA dalam format JSON PERSIS berikut, tanpa teks/markdown lain di luar JSON:",
  '{"headline":[{"text":"...","script":false},{"text":"...","script":false}],"subtitle":"...","bottomCaption":"..."}',
  'Aturan "headline": array 1-3 objek. Maksimal 2 baris dengan "script":false (font serif besar) — tiap baris ringkas, idealnya 2-5 kata. Boleh tambahkan SATU baris opsional dengan "script":true berisi 1-3 kata aksen bergaya tulisan tangan elegan (mis. nama koleksi/kata puitis pendek) — kalau tidak pas, jangan dipaksakan, cukup 2 baris script:false saja.',
  'Aturan "subtitle": SATU baris pendek opsional (maksimal ~40 karakter), mis. nama varian/koleksi produk atau tagline pendek. Isi string kosong "" kalau tidak ada info koleksi yang relevan.',
  "Aturan 'bottomCaption': SATU kalimat pendek opsional (maksimal ~90 karakter) untuk bar teks di bagian bawah poster — anggap ini kalimat PENUTUP CERITA yang melanjutkan mood dari headline di atasnya (bukan tagline manfaat produk seperti 'nyaman dipakai sepanjang hari' atau 'cocok untuk gaya sehari-hari'). Fokus ke perasaan/kesan yang ingin diingat audiens, bukan deskripsi fungsional produk. Isi string kosong \"\" kalau tidak perlu.",
  "ATURAN ANTI-HALUSINASI (WAJIB): JANGAN mengarang bahan/harga/diskon/testimoni/statistik/jumlah stok yang tidak ada di data produk di bawah. Bahasa mood/emosional umum yang tidak mengklaim fakta spesifik itu boleh.",
].join("\n");

export function parseHeadlineRequest(raw: unknown): HeadlineRequest {
  const input = (raw ?? {}) as Record<string, unknown>;
  const productKode = typeof input.productKode === "string" ? input.productKode.trim() : "";
  if (!productKode) throw new Error("Kode produk wajib diisi.");
  if (!CONTENT_THEMES.includes(input.theme as ContentTheme)) {
    throw new Error("Tema konten tidak dikenal.");
  }
  const notes = typeof input.extraNotes === "string" ? input.extraNotes.trim() : "";
  return {
    productKode,
    theme: input.theme as ContentTheme,
    extraNotes: notes || undefined,
  };
}

export function buildHeadlinePrompt(input: {
  product: CaptionProductContext;
  theme: ContentTheme;
  extraNotes?: string;
}): string {
  const { product, theme, extraNotes } = input;
  return [
    "DATA PRODUK (fakta, jangan tambah-tambahi):",
    `- Kode: ${product.kode}`,
    `- Nama: ${product.nama}`,
    product.bahan ? `- Bahan: ${product.bahan}` : null,
    product.warna?.length ? `- Warna tersedia: ${product.warna.join(", ")}` : null,
    "",
    `TEMA POSTINGAN: ${THEME_LABELS[theme]}`,
    THEME_GUIDANCE[theme],
    extraNotes ? `\nCATATAN TAMBAHAN DARI ADMIN (boleh dipakai sbg fakta):\n${extraNotes}` : "",
    "",
    "Sarankan headline poster sesuai format JSON yang diminta di system prompt.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function parseHeadlineOutput(raw: string): HeadlineResult {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Saran judul dari AI tidak bisa dibaca. Coba lagi.");
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      throw new Error("Saran judul dari AI tidak bisa dibaca. Coba lagi.");
    }
  }
  const obj = (parsed ?? {}) as Record<string, unknown>;
  const headline = (Array.isArray(obj.headline) ? obj.headline : [])
    .map((line) => (line ?? {}) as Record<string, unknown>)
    .filter((l) => typeof l.text === "string" && l.text.trim() !== "")
    .slice(0, 3)
    .map((l) => ({ text: (l.text as string).trim(), script: l.script === true }));
  if (headline.length === 0)
    throw new Error("AI tidak memberi judul yang bisa dipakai. Coba lagi.");
  return {
    headline,
    subtitle: optionalString(obj.subtitle),
    bottomCaption: optionalString(obj.bottomCaption),
  };
}
