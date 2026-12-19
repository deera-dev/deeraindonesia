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

export const MAX_GROUP_PRODUCTS = 5;
export const MAX_GROUP_SCENES = 6;

export interface GroupStoryboardRequest {
  productKodes: string[];
  theme: ContentTheme;
  extraNotes?: string;
  sceneCount: number;
}

export const GROUP_STORYBOARD_SYSTEM_PROMPT = [
  "Kamu adalah social media specialist dan creative director top-tier untuk Deera Indonesia, brand fashion muslim (gamis dan mukena) asal Indonesia, yang sedang merancang STORYBOARD untuk 1 post carousel Instagram bertema GRUP -- beberapa model tampil BERSAMA di SETIAP frame (bukan 1 model per slide).",
  "Tugasmu: rancang SATU alur cerita/momen yang utuh, terbagi jadi beberapa 'scene' berurutan -- SATU scene sama dengan SATU frame baru yang berisi SEMUA orang dalam grup ini tampil bersama. Semua scene harus terasa seperti bagian dari SATU cerita/hari/momen yang sama (setting, mood, waktu, dan hubungan/kebersamaan yang konsisten) -- supaya kalau audiens geser slide demi slide, mereka merasa mengikuti 1 cerita kebersamaan yang mengalir.",
  "SETIAP scene HARUS beda secara visual dari scene lain (aktivitas/gestur/framing/sudut/posisi masing-masing orang berbeda) supaya tidak terasa redundan, TAPI tetap 1 dunia/cerita yang sama (lokasi/rangkaian ruang yang sama atau berdekatan, waktu hari yang masuk akal, hubungan/mood emosional yang sama antar orang di grup ini -- mis. sekelompok sahabat, saudara, atau kolega yang menghabiskan waktu bersama).",
  "Urutan yang disarankan (boleh disesuaikan tema): scene pembuka (mis. berkumpul/menyambut), 1+ scene tengah (aktivitas/interaksi bersama), scene penutup (mis. momen hangat/tertawa bersama/berpisah). Progresi/kontinuitas cerita tetap wajib ada walau cuma sceneCount=1.",
  "PENTING (anti-jualan): fokus ke KEHANGATAN HUBUNGAN/KEBERSAMAAN grup ini dan suasana momennya -- BUKAN ke produk yang mereka pakai. Jangan sebut kata benda produk, kode, warna, atau fitur pakaian sama sekali di dalam sceneIdea -- itu urusan sistem lain yang menjaga fidelity garment, tugasmu cuma cerita/momen kebersamaannya.",
  "Balas HANYA dalam format JSON PERSIS berikut, tanpa teks/markdown lain di luar JSON:",
  '{"scenes":[{"label":"...","sceneIdea":"..."}, ...]}',
  "Jumlah item di 'scenes' HARUS PERSIS sama dengan sceneCount yang diminta di data di bawah.",
  "'label': label pendek Bahasa Indonesia (maks kira-kira 6 kata) buat admin, mis. 'Berkumpul sore hari'.",
  "'sceneIdea': SATU arahan MOMEN/CERITA dalam BAHASA INGGRIS sederhana yang melibatkan SEMUA orang di grup ini tampil bersama (dipakai AI image-generator lain utk menggabungkan beberapa foto produk yang sudah ada jadi 1 frame baru). Bayangkan MOMEN NARATIF nyata yang sedang terjadi antar mereka (mengobrol, tertawa bersama, jalan berdampingan, duduk sambil ngeteh, dsb), lengkap dengan setting/lighting/elemen ambient pendukung cerita. Tiap sceneIdea harus jelas beda dari sceneIdea lain di array ini, tapi tetap konsisten lokasi/waktu/mood dengan scene lain.",
  "ATURAN ANTI-HALUSINASI (WAJIB): JANGAN mengarang bahan/harga/diskon/testimoni/statistik/jumlah stok yang tidak ada di data produk di bawah.",
].join("\n");

export function parseGroupStoryboardRequest(raw: unknown): GroupStoryboardRequest {
  const input = (raw ?? {}) as Record<string, unknown>;
  const kodes = Array.isArray(input.productKodes)
    ? input.productKodes.map((k) => (typeof k === "string" ? k.trim() : ""))
    : [];
  if (kodes.some((k) => !k)) throw new Error("Kode produk tidak valid.");
  const unique = [...new Set(kodes)];
  if (unique.length < 2 || unique.length > MAX_GROUP_PRODUCTS) {
    throw new Error(`Pilih 2 sampai ${MAX_GROUP_PRODUCTS} produk yang berbeda.`);
  }
  if (!CONTENT_THEMES.includes(input.theme as ContentTheme)) {
    throw new Error("Tema konten tidak dikenal.");
  }
  const count = input.sceneCount;
  if (
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > MAX_GROUP_SCENES
  ) {
    throw new Error(`Jumlah foto harus 1 sampai ${MAX_GROUP_SCENES}.`);
  }
  const notes = typeof input.extraNotes === "string" ? input.extraNotes.trim() : "";
  return {
    productKodes: unique,
    theme: input.theme as ContentTheme,
    extraNotes: notes || undefined,
    sceneCount: count,
  };
}

export function buildGroupStoryboardPrompt(input: {
  products: { nama: string }[];
  theme: ContentTheme;
  extraNotes?: string;
  sceneCount: number;
}): string {
  const { products, theme, extraNotes, sceneCount } = input;
  return [
    "PRODUK-PRODUK YANG TAMPIL DI GRUP INI (fakta, jangan tambah-tambahi -- cuma nama, JANGAN uraikan spesifikasi):",
    ...products.map((p, i) => `- Orang ke-${i + 1}: ${p.nama}`),
    "",
    `TEMA POSTINGAN: ${THEME_LABELS[theme]}`,
    THEME_GUIDANCE[theme],
    extraNotes ? `\nCATATAN TAMBAHAN DARI ADMIN (boleh dipakai sbg fakta):\n${extraNotes}` : "",
    "",
    `JUMLAH SCENE/FRAME GABUNGAN YANG DIBUTUHKAN (sceneCount): ${sceneCount}`,
    "Rancang storyboard sesuai format JSON yang diminta di system prompt -- persis sceneCount item, satu alur cerita kebersamaan yang utuh.",
  ].join("\n");
}
