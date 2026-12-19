import {
  type CaptionProductContext,
  CONTENT_THEMES,
  type ContentTheme,
  THEME_GUIDANCE,
  THEME_LABELS,
} from "./caption.ts";

export const MAX_SCENES = 10;

export interface StoryboardRequest {
  productKode: string;
  theme: ContentTheme;
  extraNotes?: string;
  sceneCount: number;
}

export interface StoryboardScene {
  label: string;
  sceneIdea: string;
}

export const STORYBOARD_SYSTEM_PROMPT = [
  "Kamu adalah social media specialist & creative director top-tier untuk Deera Indonesia, brand fashion muslim (gamis & mukena) asal Indonesia, yang sedang merancang STORYBOARD untuk satu post carousel Instagram.",
  "Tugasmu: rancang SATU alur cerita/momen yang utuh, terbagi jadi beberapa 'scene' berurutan — SATU scene untuk SATU foto/slide di carousel. Ini BUKAN beberapa ide acak yang kebetulan pakai produk yang sama — semua scene harus terasa seperti bagian dari SATU cerita/hari/momen yang sama (setting, mood, waktu, dan nuansa emosional yang konsisten), supaya kalau audiens geser slide demi slide, mereka merasa mengikuti sebuah cerita yang mengalir dan brand-nya makin nempel di ingatan — bukan cuma lihat 3-10 foto produk yang mirip-mirip dari sudut berbeda.",
  "SETIAP scene HARUS beda secara visual dari scene lain (aktivitas/gestur/framing/sudut/bagian dari setting yang ditonjolkan berbeda) supaya tidak terasa redundan, TAPI tetap konsisten satu dunia/cerita yang sama (lokasi/rangkaian ruang yang sama atau berdekatan, waktu hari yang masuk akal, mood emosional yang sama). Pikirkan seperti storyboard film pendek 15 detik: shot 1 beda dari shot 2 beda dari shot 3, tapi semuanya jelas dari cerita yang sama.",
  "Urutan yang disarankan (boleh disesuaikan tema): scene pembuka (mis. bersiap/momen tenang di awal), 1+ scene tengah (aktivitas/transisi/interaksi dengan sekitar), scene penutup (mis. momen puncak/rehat/refleksi). Untuk tema 'Tips & Styling' atau 'Promo/CTA' boleh disesuaikan supaya tetap relevan temanya, tapi progresi/kontinuitas cerita tetap wajib ada.",
  "Balas HANYA dalam format JSON PERSIS berikut, tanpa teks/markdown lain di luar JSON:",
  '{"scenes":[{"label":"...","sceneIdea":"..."}, ...]}',
  "Jumlah item di 'scenes' HARUS PERSIS sama dengan jumlah yang diminta di data di bawah (sceneCount).",
  "'label': label pendek Bahasa Indonesia (maks ~6 kata) buat admin, mis. 'Bersiap di depan cermin'.",
  "'sceneIdea': SATU arahan CERITA/MOMEN dalam BAHASA INGGRIS sederhana (dipakai AI image-generator lain utk merestyle sebuah foto produk yang SUDAH ADA jadi lebih editorial/lifestyle, model & baju tetap 100% sama, cuma suasana/pose yang menyesuaikan cerita). JANGAN cuma deskripsi ruangan/tekstur kosong — bayangkan momen naratif nyata yang sedang terjadi, sertakan implied activity/ambient life di sekitarnya. Tiap sceneIdea harus jelas beda dari sceneIdea lain di array ini (aktivitas/framing/fokus berbeda), tapi tetap konsisten dari segi lokasi/waktu/mood dengan scene lain supaya berasa satu cerita yang sama.",
  "ATURAN ANTI-HALUSINASI (WAJIB): JANGAN mengarang bahan/harga/diskon/testimoni/statistik/jumlah stok yang tidak ada di data produk di bawah. Bahasa mood/emosional umum yang tidak mengklaim fakta spesifik itu boleh.",
].join("\n");

export function parseStoryboardRequest(raw: unknown): StoryboardRequest {
  const input = (raw ?? {}) as Record<string, unknown>;
  const productKode = typeof input.productKode === "string" ? input.productKode.trim() : "";
  if (!productKode) throw new Error("Kode produk wajib diisi.");
  if (!CONTENT_THEMES.includes(input.theme as ContentTheme)) {
    throw new Error("Tema konten tidak dikenal.");
  }
  const count = input.sceneCount;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > MAX_SCENES) {
    throw new Error(`Jumlah foto harus 1 sampai ${MAX_SCENES}.`);
  }
  const notes = typeof input.extraNotes === "string" ? input.extraNotes.trim() : "";
  return {
    productKode,
    theme: input.theme as ContentTheme,
    extraNotes: notes || undefined,
    sceneCount: count,
  };
}

export function buildStoryboardPrompt(input: {
  product: CaptionProductContext;
  theme: ContentTheme;
  extraNotes?: string;
  sceneCount: number;
}): string {
  const { product, theme, extraNotes, sceneCount } = input;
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
    `JUMLAH SLIDE/SCENE YANG DIBUTUHKAN (sceneCount): ${sceneCount}`,
    "Rancang storyboard sesuai format JSON yang diminta di system prompt — persis sceneCount item, satu alur cerita yang utuh.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

const UNREADABLE = "Alur cerita dari AI tidak bisa dibaca. Coba lagi.";

function readJson(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error(UNREADABLE);
    try {
      return JSON.parse(match[0]);
    } catch {
      throw new Error(UNREADABLE);
    }
  }
}

export function parseStoryboardOutput(
  raw: string,
  sceneCount: number,
): { scenes: StoryboardScene[] } {
  const obj = (readJson(raw) ?? {}) as Record<string, unknown>;
  const scenes = (Array.isArray(obj.scenes) ? obj.scenes : [])
    .map((s) => (s ?? {}) as Record<string, unknown>)
    .filter((s) => typeof s.sceneIdea === "string" && s.sceneIdea.trim() !== "")
    .slice(0, sceneCount)
    .map((s) => ({
      label: typeof s.label === "string" && s.label.trim() ? s.label.trim() : "Scene",
      sceneIdea: (s.sceneIdea as string).trim(),
    }));
  if (scenes.length === 0)
    throw new Error("AI tidak memberi alur cerita yang bisa dipakai. Coba lagi.");
  return { scenes };
}
