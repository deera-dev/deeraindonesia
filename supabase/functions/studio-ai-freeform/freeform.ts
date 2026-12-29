export const FREEFORM_EDIT_ENDPOINT = "fal-ai/nano-banana-pro/edit";
export const FREEFORM_TEXT_ENDPOINT = "fal-ai/nano-banana-pro";
export const FREEFORM_COST_USD = 0.15;
export const MAX_PROMPT_LENGTH = 5000;
export const MAX_REFERENCES = 4;
export const ASPECT_RATIOS = ["1:1", "3:4", "4:3", "9:16", "16:9"] as const;
export const STUCK_SUBMIT_MS = 15 * 60 * 1000;
export const GENERATION_TIMEOUT_MS = 60 * 60 * 1000;
export const EXPIRED_SUBMIT =
  "Permintaan ke fal.ai terputus sebelum sempat dikirim. Coba generate lagi.";
export const EXPIRED_WAIT = "Gambar ini tidak selesai dalam 1 jam. Coba generate lagi.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export interface FreeformRequest {
  prompt: string;
  referenceImageUrls: string[];
  aspectRatio: AspectRatio;
}

export interface FreeformFalInput {
  prompt: string;
  image_urls?: string[];
  aspect_ratio: AspectRatio;
  resolution: "2K";
  output_format: "png";
  seed: number;
}

function isUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function parseFreeformRequest(raw: unknown): FreeformRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) throw new Error("Tulis deskripsi gambar dulu.");
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new Error(`Deskripsi gambar maksimal ${MAX_PROMPT_LENGTH} huruf.`);
  }
  const refs = body.referenceImageUrls ?? [];
  if (!Array.isArray(refs) || !refs.every(isUrl)) {
    throw new Error("Foto referensi tidak valid. Upload ulang fotonya.");
  }
  if (refs.length > MAX_REFERENCES) throw new Error(`Foto referensi maksimal ${MAX_REFERENCES}.`);
  const aspect = body.aspectRatio ?? "1:1";
  if (!ASPECT_RATIOS.includes(aspect as AspectRatio)) {
    throw new Error("Rasio gambar tidak dikenal.");
  }
  return { prompt, referenceImageUrls: refs, aspectRatio: aspect as AspectRatio };
}

export function parseFreeformId(raw: unknown): string {
  const id = ((raw ?? {}) as Record<string, unknown>).id;
  if (typeof id !== "string" || !UUID.test(id)) throw new Error("Gambar tidak ditemukan.");
  return id;
}

export function endpointFor(referenceCount: number): string {
  return referenceCount > 0 ? FREEFORM_EDIT_ENDPOINT : FREEFORM_TEXT_ENDPOINT;
}

export function buildFreeformInput(request: FreeformRequest, seed: number): FreeformFalInput {
  return {
    prompt: request.prompt,
    ...(request.referenceImageUrls.length ? { image_urls: request.referenceImageUrls } : {}),
    aspect_ratio: request.aspectRatio,
    resolution: "2K",
    output_format: "png",
    seed,
  };
}

export interface FreeformState {
  status: string;
  fal_request_id: string | null;
  created_at: string;
}

export type FreeformStep =
  | { kind: "none" }
  | { kind: "check" }
  | { kind: "expire"; reason: string };

export function planFreeformPoll(row: FreeformState, now: number = Date.now()): FreeformStep {
  if (row.status !== "processing") return { kind: "none" };
  const age = now - new Date(row.created_at).getTime();
  if (age > GENERATION_TIMEOUT_MS) return { kind: "expire", reason: EXPIRED_WAIT };
  if (row.fal_request_id) return { kind: "check" };
  if (age > STUCK_SUBMIT_MS) return { kind: "expire", reason: EXPIRED_SUBMIT };
  return { kind: "none" };
}
