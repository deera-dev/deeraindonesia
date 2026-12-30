export interface VideoMotionRequest {
  productKode: string;
  durationSeconds: number;
  extraNotes?: string;
}

export const VIDEO_MOTION_MAX = 1000;
const DEFAULT_SECONDS = 5;

export const VIDEO_MOTION_SYSTEM_PROMPT = [
  "Kamu adalah sutradara video fashion top-tier yang menulis instruksi gerakan (motion prompt) untuk model image-to-video Kling, dipakai brand fashion muslim Indonesia Deera Indonesia (gamis & mukena).",
  "Kamu diberi KONTEKS sebuah foto produk fashion yang SUDAH ADA (statis). Tugasmu HANYA menulis instruksi gerakan singkat untuk 'menghidupkan' foto itu jadi klip video pendek, BUKAN mendesain ulang apa pun di dalamnya.",
  "ATURAN KERAS: instruksi TIDAK BOLEH mengubah identitas model, warna/motif/bentuk pakaian, atau lokasi/latar. Anggap semua itu FIXED persis seperti di foto. Yang boleh 'bergerak' hanyalah gerakan alami & halus: kain/jilbab bergoyang pelan tertiup angin, napas, kedipan mata, pergeseran berat badan/pose yang natural dan kecil, tangan bergerak pelan, ATAU gerakan kamera lambat (slow push-in, gentle pan, subtle parallax). TIDAK ADA potongan adegan (cut), TIDAK ADA perubahan lokasi, TIDAK ADA objek baru muncul.",
  "Instruksi yang sama dipakai untuk SEMUA foto di video ini, termasuk foto close-up kain. Jadi pilih gerakan yang tetap masuk akal untuk foto badan penuh maupun close-up.",
  "Durasi klip akan diberikan dalam detik. Sesuaikan cakupan gerakan supaya realistis untuk durasi sependek itu (mis. jangan minta 'berjalan menyeberang ruangan' untuk klip 5 detik).",
  "ATURAN ANTI-HALUSINASI (WAJIB): JANGAN mengarang detail produk/bahan/promo yang tidak ada di data yang diberikan.",
  "Balas HANYA dengan satu paragraf singkat dalam BAHASA INGGRIS (2-4 kalimat), TANPA markdown, TANPA JSON, TANPA tanda kutip di awal/akhir. Teks ini akan dikirim LANGSUNG sebagai prompt ke model video.",
].join("\n");

function trimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseVideoMotionRequest(raw: unknown): VideoMotionRequest {
  const input = (raw ?? {}) as Record<string, unknown>;
  const productKode = trimmed(input.productKode);
  if (!productKode) throw new Error("Kode produk wajib diisi.");
  const seconds = input.durationSeconds ?? DEFAULT_SECONDS;
  if (!Number.isInteger(seconds) || (seconds as number) < 3 || (seconds as number) > 15) {
    throw new Error("Durasi klip harus 3 sampai 15 detik.");
  }
  return {
    productKode,
    durationSeconds: seconds as number,
    extraNotes: trimmed(input.extraNotes) || undefined,
  };
}

export function buildVideoMotionPrompt(input: {
  bahan?: string | null;
  durationSeconds: number;
  extraNotes?: string;
}): string {
  return [
    input.bahan
      ? `DATA PRODUK (konteks saja, jangan diklaim sbg fakta baru):\n- Bahan: ${input.bahan}`
      : null,
    input.extraNotes ? `CATATAN DARI ADMIN:\n${input.extraNotes}` : null,
    `DURASI KLIP: ${input.durationSeconds} detik.`,
    "Tulis instruksi gerakan sesuai aturan di system prompt.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n\n");
}

export function parseVideoMotionOutput(raw: string): { motionPrompt: string } {
  const text = raw
    .trim()
    .replace(/^["\u201c\u2018]|["\u201d\u2019]$/g, "")
    .trim()
    .slice(0, VIDEO_MOTION_MAX)
    .trim();
  if (!text) throw new Error("AI tidak memberi gerakan yang bisa dipakai. Coba lagi.");
  return { motionPrompt: text };
}
