export type ContentTheme =
  | "produk_highlight"
  | "tips_styling"
  | "brand_story"
  | "promo"
  | "brand_awareness";
export type ContentType = "feed_single" | "carousel" | "reel";

export const CONTENT_THEMES: ContentTheme[] = [
  "brand_awareness",
  "produk_highlight",
  "tips_styling",
  "brand_story",
  "promo",
];
export const CONTENT_TYPES: ContentType[] = ["feed_single", "carousel", "reel"];

export const THEME_LABELS: Record<ContentTheme, string> = {
  brand_awareness: "Brand Awareness / Cerita",
  produk_highlight: "Highlight Produk",
  tips_styling: "Tips & Styling",
  brand_story: "Balik Layar / Brand",
  promo: "Promo / CTA",
};

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  feed_single: "Feed — 1 Foto",
  carousel: "Feed — Carousel",
  reel: "Reel (butuh video)",
};

export const THEME_GUIDANCE: Record<ContentTheme, string> = {
  brand_awareness:
    "PENTING — INI TEMA UTAMA UNTUK BRAND AWARENESS, BUKAN JUALAN: jangan promosikan produk sama sekali. JANGAN sebutkan harga, JANGAN ajak DM/chat/order/beli, JANGAN sebut kata 'koleksi', 'tersedia', 'order', 'promo', atau kalimat CTA apa pun. Tujuan SATU-SATUNYA adalah bikin audiens INGAT dan MERASA sesuatu tentang brand Deera — lewat cerita, momen, suasana, nilai (ketelitian, kehangatan keluarga, keseharian perempuan muslim Indonesia) yang orang mau simpan di ingatan/relate secara emosional. Produk boleh MUNCUL secara visual di foto, tapi teksnya fokus 100% ke cerita/perasaan, bukan ke produknya. Anggap ini seperti iklan brand besar (Nike, Chanel) yang jarang sekali nyebut 'beli sekarang' — mereka jual PERASAAN & IDENTITAS, bukan barang.",
  produk_highlight:
    "Fokus perkenalkan produk ini secara menarik — ceritakan bahan, warna, dan kesan/kelebihan desainnya. Ajak audiens DM/chat WhatsApp untuk order, TANPA menyebut angka diskon atau promo apa pun kecuali disebutkan eksplisit di catatan tambahan.",
  tips_styling:
    "Fokus tips styling/mix-and-match umum memakai produk ini untuk berbagai acara (kondangan, kerja, harian, dsb). Boleh sedikit edukatif soal modest fashion secara umum. Jangan buat klaim spesifik soal produk yang tidak ada di data.",
  brand_story:
    "Fokus nilai brand & proses pembuatan secara umum (ketelitian jahitan, pemilihan bahan, semangat brand modest fashion Indonesia) — nada hangat, personal, TANPA mengarang sejarah/statistik/jumlah pelanggan yang tidak diberikan.",
  promo:
    'Fokus ajakan bertindak (CTA) yang jelas. HANYA sebutkan detail promo/diskon/periode kalau itu ADA di catatan tambahan di bawah — kalau catatan tambahan kosong, buat CTA generik ("cek koleksi terbaru", "stok terbatas, buruan chat kami") TANPA mengarang angka diskon atau tanggal apa pun.',
};

export interface CaptionProductContext {
  kode: string;
  nama: string;
  bahan?: string | null;
  warna?: string[] | null;
  hargaMin?: number | null;
  hargaMax?: number | null;
  ukuran?: string[] | null;
}

export interface CaptionRequest {
  productKode: string;
  theme: ContentTheme;
  contentType: ContentType;
  extraNotes?: string;
  additionalProductKodes?: string[];
}

export interface CaptionPromptInput {
  product: CaptionProductContext;
  theme: ContentTheme;
  contentType: ContentType;
  extraNotes?: string;
  additionalProducts?: { kode: string; nama: string }[];
}

export interface CaptionResult {
  caption: string;
  hashtags: string[];
}

export const CAPTION_SYSTEM_PROMPT = [
  "Kamu adalah social media specialist top-tier untuk Deera Indonesia, brand fashion muslim (gamis & mukena) asal Indonesia.",
  "Gaya bahasa: Bahasa Indonesia, hangat, elegan, sedikit puitis tapi tetap mudah dibaca — sopan dan sesuai nilai brand modest fashion. Hindari bahasa yang terlalu formal/kaku atau terlalu gaul/alay.",
  "PENDEKATAN (PENTING): tulis caption bergaya STORYTELLING/naratif, BUKAN copy jualan yang berbunyi seperti brosur. Buka dengan sepenggal momen, suasana, atau perasaan yang relatable (mis. pagi yang tenang sebelum acara keluarga, rasa percaya diri saat melangkah keluar rumah, ketenangan saat mengenakan sesuatu yang nyaman) — biarkan produk hadir SEBAGAI BAGIAN dari cerita itu, bukan jadi subjek utama yang dijual keras. Hindari kalimat generik ala iklan seperti 'cocok untuk kamu yang...', 'yuk buruan order', 'dapatkan sekarang juga', atau daftar fitur produk yang terasa seperti spesifikasi. Boleh pakai emoji secukupnya, jangan berlebihan.",
  "Closing tetap boleh mengarahkan audiens untuk DM/chat WhatsApp kalau tertarik, tapi sampaikan dengan lembut dan menyatu dengan nada cerita — bukan CTA keras/mendesak bergaya sales.",
  "ATURAN ANTI-HALUSINASI (WAJIB DIPATUHI): HANYA gunakan fakta produk yang diberikan di bawah (nama, bahan, warna, harga, ukuran) dan catatan tambahan dari admin. JANGAN PERNAH mengarang testimoni pelanggan, jumlah stok, tanggal promo, persentase diskon, statistik, atau klaim apa pun yang tidak eksplisit ada di input. Kalau informasi tertentu tidak diberikan, jangan sebutkan sama sekali daripada menebak.",
  "Caption harus PANJANG WAJAR untuk Instagram (sekitar 3-6 kalimat / 40-90 kata), bukan esai panjang.",
].join("\n");

export function parseCaptionRequest(raw: unknown): CaptionRequest {
  const input = (raw ?? {}) as Record<string, unknown>;
  const productKode = typeof input.productKode === "string" ? input.productKode.trim() : "";
  if (!productKode) throw new Error("Kode produk wajib diisi.");
  if (!CONTENT_THEMES.includes(input.theme as ContentTheme))
    throw new Error("Tema konten tidak dikenal.");
  if (!CONTENT_TYPES.includes(input.contentType as ContentType)) {
    throw new Error("Jenis konten tidak dikenal.");
  }
  const extra = input.additionalProductKodes;
  if (extra !== undefined && (!Array.isArray(extra) || extra.some((k) => typeof k !== "string"))) {
    throw new Error("Daftar produk tambahan tidak valid.");
  }
  if (Array.isArray(extra) && extra.length > 4) throw new Error("Maksimal 4 produk tambahan.");
  return {
    productKode,
    theme: input.theme as ContentTheme,
    contentType: input.contentType as ContentType,
    extraNotes: typeof input.extraNotes === "string" ? input.extraNotes : undefined,
    additionalProductKodes: extra as string[] | undefined,
  };
}

export function productContextFromRow(row: {
  kode: string;
  nama: string;
  bahan?: string | null;
  warna?: unknown;
  variants?: unknown;
}): CaptionProductContext {
  const variants = Array.isArray(row.variants)
    ? (row.variants as { size?: unknown; harga?: unknown }[])
    : [];
  const harga = variants.map((v) => v.harga).filter((h): h is number => typeof h === "number");
  return {
    kode: row.kode,
    nama: row.nama,
    bahan: row.bahan ?? null,
    warna: Array.isArray(row.warna) ? (row.warna as string[]) : null,
    ukuran: variants.map((v) => v.size).filter((s): s is string => typeof s === "string"),
    hargaMin: harga.length ? Math.min(...harga) : null,
    hargaMax: harga.length ? Math.max(...harga) : null,
  };
}

const rp = (n: number) => `Rp${n.toLocaleString("id-ID")}`;

export function buildCaptionPrompt(input: CaptionPromptInput): string {
  const { product, theme, contentType, extraNotes, additionalProducts } = input;
  const isGroupContent = Boolean(additionalProducts?.length);
  const hargaLine =
    product.hargaMin != null
      ? product.hargaMax != null && product.hargaMax !== product.hargaMin
        ? `${rp(product.hargaMin)} - ${rp(product.hargaMax)}`
        : rp(product.hargaMin)
      : null;

  const productBlock = isGroupContent
    ? [
        "PRODUK-PRODUK YANG TAMPIL DI KONTEN INI (fakta, jangan tambah-tambahi):",
        `- ${product.nama}`,
        ...(additionalProducts ?? []).map((p) => `- ${p.nama}`),
        "",
        "PENTING (mode grup/multi-produk): konten ini menampilkan BEBERAPA produk sekaligus untuk satu cerita/momen bersama, BUKAN highlight 1 produk. JANGAN uraikan spesifikasi produk MANA PUN (jangan sebut kode, bahan, warna, ukuran, atau harga sama sekali) — cukup sebut nama produk sekilas kalau relevan secara natural dalam cerita. Fokus total ke momen/perasaan/kebersamaan, bukan ke detail barang.",
      ]
    : [
        "DATA PRODUK (fakta, jangan tambah-tambahi):",
        `- Kode: ${product.kode}`,
        `- Nama: ${product.nama}`,
        product.bahan ? `- Bahan: ${product.bahan}` : null,
        product.warna?.length ? `- Warna tersedia: ${product.warna.join(", ")}` : null,
        product.ukuran?.length ? `- Ukuran tersedia: ${product.ukuran.join(", ")}` : null,
        hargaLine ? `- Harga: ${hargaLine}` : null,
      ];

  return [
    ...productBlock,
    "",
    `TEMA POSTINGAN: ${THEME_LABELS[theme]}`,
    THEME_GUIDANCE[theme],
    "",
    `FORMAT KONTEN: ${CONTENT_TYPE_LABELS[contentType]}${contentType === "carousel" ? ' — caption boleh mengarahkan audiens geser slide ("swipe untuk lihat detailnya").' : ""}`,
    extraNotes?.trim()
      ? `\nCATATAN TAMBAHAN DARI ADMIN (boleh dipakai sbg fakta):\n${extraNotes.trim()}`
      : "",
    "",
    "Balas HANYA dalam format persis berikut, tanpa penjelasan lain di luar format ini:",
    "CAPTION:",
    "<isi caption di sini>",
    "HASHTAGS: #tag1 #tag2 #tag3 ...",
    "",
    "Hashtag: 8-12 hashtag relevan (campuran hashtag brand/produk spesifik dan hashtag fashion muslim/gamis yang lebih umum di Indonesia), dipisah spasi, semua diawali #.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function parseCaptionOutput(raw: string): CaptionResult {
  const hashtagsMatch = raw.match(/HASHTAGS:\s*([\s\S]*)$/i);
  const hashtagsLine = hashtagsMatch?.[1]?.trim() ?? "";
  const hashtags = Array.from(hashtagsLine.matchAll(/#[\p{L}\p{N}_]+/gu)).map((m) => m[0]);
  let caption = raw;
  if (hashtagsMatch) caption = raw.slice(0, hashtagsMatch.index).trim();
  caption = caption.replace(/^CAPTION:\s*/i, "").trim();
  if (!caption) throw new Error("AI tidak mengembalikan caption. Coba generate ulang.");
  return { caption, hashtags };
}
