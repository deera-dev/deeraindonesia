import type { BackgroundMode } from "./background.ts";
import {
  collectGarmentReferences,
  type GarmentReference,
  type NanoBananaGenerateInput,
  type ProductImagesShape,
} from "./prompt.ts";

export type PassRole = "utama" | "angle" | "seri" | "seri_angle";
export type GenStatus = "queued" | "processing" | "completed" | "failed";

export const IDENTITY_REFERENCE_COUNT = 2;
export const MAX_SERI_ENTRIES = 6;
export const STUCK_SUBMIT_MS = 15 * 60 * 1000;
export const GENERATION_TIMEOUT_MS = 60 * 60 * 1000;
export const MAX_CORRECTION_NOTE = 500;
export const MAX_CORRECTION_REFERENCES = 3;
const PASS_ROLES: readonly string[] = ["utama", "angle", "seri", "seri_angle"];

const PRODUCT_IMAGE_KEYS: (keyof ProductImagesShape)[] = [
  "front",
  "back",
  "detailNeck",
  "detailSleeve",
  "detailHand",
  "detailBack",
  "detailChest",
  "detailHem",
  "fullBody",
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SeriEntry {
  warna: string;
  image: string;
}

export interface GenerateSetRequest {
  modelId: string;
  poseId: string;
  productKode?: string;
  backgroundMode: BackgroundMode;
  backgroundPresetId?: string;
  accessoryPresetIds: string[];
  productImages: ProductImagesShape;
  productWarna?: string;
  seriEntries: SeriEntry[];
  usePin: boolean;
}

function optionalBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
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

function optionalText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

function requireUuid(value: unknown, message: string): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new Error(message);
  return value;
}

function parseSeriEntries(raw: unknown): SeriEntry[] {
  const seriRaw = Array.isArray(raw) ? raw : [];
  if (seriRaw.length > MAX_SERI_ENTRIES) {
    throw new Error(`Maksimal ${MAX_SERI_ENTRIES} warna seri dalam satu kali generate.`);
  }
  const seen = new Set<string>();
  return seriRaw.map((entry) => {
    const e = (entry ?? {}) as Record<string, unknown>;
    const warna = optionalText(e.warna);
    if (!warna) throw new Error("Setiap warna seri harus diberi nama warna.");
    if (!isUrl(e.image)) throw new Error(`Foto untuk warna seri "${warna}" belum diupload.`);
    const key = warna.toUpperCase();
    if (seen.has(key))
      throw new Error(`Warna seri "${warna}" dobel. Pakai nama warna yang berbeda.`);
    seen.add(key);
    return { warna, image: e.image };
  });
}

export interface AddSeriRequest {
  setId: string;
  seriEntries: SeriEntry[];
  usePin?: boolean;
}

export function parseAddSeriRequest(raw: unknown): AddSeriRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const setId = requireUuid(body.setId, "Set foto tidak ditemukan.");
  const seriEntries = parseSeriEntries(body.seriEntries);
  if (!seriEntries.length) throw new Error("Tambahkan minimal 1 warna seri beserta fotonya.");
  return { setId, seriEntries, usePin: optionalBoolean(body.usePin) };
}

export function parseGenerateSetRequest(raw: unknown): GenerateSetRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const modelId = requireUuid(body.modelId, "Pilih model dulu.");
  const poseId = requireUuid(body.poseId, "Pilih pose dulu.");

  const mode = body.backgroundMode ?? "auto";
  if (mode !== "auto" && mode !== "preset" && mode !== "ai_improvised") {
    throw new Error("Pilihan background tidak dikenal.");
  }

  const backgroundPresetId =
    body.backgroundPresetId == null || body.backgroundPresetId === ""
      ? undefined
      : requireUuid(body.backgroundPresetId, "Preset background tidak valid.");

  const accessoryRaw = Array.isArray(body.accessoryPresetIds) ? body.accessoryPresetIds : [];
  const accessoryPresetIds = accessoryRaw.map((id) =>
    requireUuid(id, "Preset aksesoris tidak valid."),
  );

  const imagesRaw = (body.productImages ?? {}) as Record<string, unknown>;
  if (!isUrl(imagesRaw.front)) throw new Error("Foto produk tampak depan wajib diupload.");
  const productImages: ProductImagesShape = { front: imagesRaw.front };
  for (const key of PRODUCT_IMAGE_KEYS) {
    const value = imagesRaw[key];
    if (key === "front" || value == null || value === "") continue;
    if (!isUrl(value))
      throw new Error("Ada foto produk yang alamatnya tidak valid. Upload ulang fotonya.");
    productImages[key] = value;
  }

  const seriEntries = parseSeriEntries(body.seriEntries);

  return {
    modelId,
    poseId,
    productKode: optionalText(body.productKode),
    backgroundMode: mode,
    backgroundPresetId,
    accessoryPresetIds,
    productImages,
    productWarna: optionalText(body.productWarna),
    seriEntries,
    usePin: body.usePin === true,
  };
}

export type BackgroundOverride = { mode: "auto" } | { mode: "preset"; presetId: string };

export interface RegenerateRequest {
  generationId: string;
  note?: string;
  referenceImageUrls: string[];
  lockGarment: boolean;
  background?: BackgroundOverride;
  usePin?: boolean;
}

/**
 * Without an override the photo keeps its background. Pages from before that choice existed send
 * "auto" for every redo, chosen or not, so it means the same. A new random one is "random".
 */
function parseBackgroundOverride(body: Record<string, unknown>): BackgroundOverride | undefined {
  if (body.backgroundMode === "random") return { mode: "auto" };
  if (body.backgroundMode !== "preset") return undefined;
  return {
    mode: "preset",
    presetId: requireUuid(body.backgroundPresetId, "Pilih preset background dulu."),
  };
}

export function parseRegenerateRequest(raw: unknown): RegenerateRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const generationId = requireUuid(body.generationId, "Foto tidak ditemukan.");
  const note = optionalText(body.note);
  if (note && note.length > MAX_CORRECTION_NOTE) {
    throw new Error(`Catatan perbaikan maksimal ${MAX_CORRECTION_NOTE} huruf.`);
  }
  const refsRaw = body.referenceImageUrls ?? [];
  if (!Array.isArray(refsRaw)) throw new Error("Foto referensi tidak valid. Upload ulang fotonya.");
  if (refsRaw.length > MAX_CORRECTION_REFERENCES) {
    throw new Error(`Foto referensi maksimal ${MAX_CORRECTION_REFERENCES}.`);
  }
  if (!refsRaw.every(isUrl)) throw new Error("Foto referensi tidak valid. Upload ulang fotonya.");
  if (refsRaw.length > 0 && !note) {
    throw new Error("Tulis catatan perbaikan supaya foto referensinya bisa dipakai.");
  }
  const lockGarment = body.lockGarment === true;
  if (lockGarment && !note) {
    throw new Error("Tulis dulu apa yang mau diubah di foto ini.");
  }
  const background = lockGarment ? undefined : parseBackgroundOverride(body);
  return {
    generationId,
    note,
    referenceImageUrls: refsRaw,
    lockGarment,
    background,
    usePin: optionalBoolean(body.usePin),
  };
}

export function refineTarget(
  request: Pick<RegenerateRequest, "lockGarment" | "note">,
  previousResultUrl: string | null,
): { note: string; previousResultUrl: string } | null {
  if (!request.lockGarment || !request.note || !previousResultUrl) return null;
  return { note: request.note, previousResultUrl };
}

export function isPassRole(role: string): role is PassRole {
  return PASS_ROLES.includes(role);
}

export interface Correction {
  note?: string;
  referenceImageUrls: string[];
  previousResultUrl?: string;
}

export function applyCorrection(
  input: NanoBananaGenerateInput,
  correction: Correction,
): NanoBananaGenerateInput {
  if (!correction.note) return input;
  return {
    ...input,
    correctionNote: correction.note,
    correctionReferenceUrls: correction.referenceImageUrls.length
      ? correction.referenceImageUrls
      : undefined,
    previousResultUrl: correction.previousResultUrl,
  };
}

export function regenerateSeed(random: () => number = Math.random): number {
  return Math.floor(random() * 1_000_000_000);
}

const ROLE_RANK: Record<string, number> = { utama: 0, angle: 1, seri: 2, seri_angle: 3 };

export function sortForDisplay<T extends { image_role: string; variant_warna: string | null }>(
  gens: T[],
): T[] {
  return [...gens].sort((a, b) => {
    const seriA = a.variant_warna !== null;
    const seriB = b.variant_warna !== null;
    if (seriA !== seriB) return seriA ? 1 : -1;
    if (seriA && seriB && a.variant_warna !== b.variant_warna) {
      return (a.variant_warna as string).localeCompare(b.variant_warna as string);
    }
    return (ROLE_RANK[a.image_role] ?? 9) - (ROLE_RANK[b.image_role] ?? 9);
  });
}

export function parseGenerationId(raw: unknown): string {
  const body = (raw ?? {}) as Record<string, unknown>;
  return requireUuid(body.generationId, "Foto tidak ditemukan.");
}

export function parseSetId(raw: unknown): string {
  const body = (raw ?? {}) as Record<string, unknown>;
  return requireUuid(body.setId, "Set foto tidak ditemukan.");
}

export function buildSampelNomor(
  now: Date = new Date(),
  random: () => number = Math.random,
): string {
  const ymd = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`;
  const rand = Math.floor(random() * 36 ** 4)
    .toString(36)
    .padStart(4, "0")
    .toUpperCase();
  return `GEN-${ymd}-${rand}`;
}

export function seedFromSetId(setId: string): number {
  return Number.parseInt(setId.replace(/-/g, "").slice(0, 8), 16) % 1_000_000_000;
}

export interface PlannedGeneration {
  image_role: PassRole;
  pose_id: string | null;
  variant_warna: string | null;
  variant_product_images: { image: string } | null;
  status: GenStatus;
}

export function planGenerations(
  request: GenerateSetRequest,
  backPoseId: string,
): PlannedGeneration[] {
  return [
    {
      image_role: "utama",
      pose_id: request.poseId,
      variant_warna: null,
      variant_product_images: null,
      status: "processing",
    },
    {
      image_role: "angle",
      pose_id: backPoseId,
      variant_warna: null,
      variant_product_images: null,
      status: "queued",
    },
    ...planSeriGenerations(request.seriEntries, backPoseId),
  ];
}

export function planSeriGenerations(entries: SeriEntry[], backPoseId: string): PlannedGeneration[] {
  return entries.flatMap((entry) => {
    const variant = { image: entry.image };
    return [
      {
        image_role: "seri",
        pose_id: null,
        variant_warna: entry.warna,
        variant_product_images: variant,
        status: "queued",
      },
      {
        image_role: "seri_angle",
        pose_id: backPoseId,
        variant_warna: entry.warna,
        variant_product_images: variant,
        status: "queued",
      },
    ] satisfies PlannedGeneration[];
  });
}

export interface PassGeneration {
  image_role: string;
  pose_id: string | null;
  variant_warna: string | null;
  variant_product_images: { image?: string } | null;
}

export interface PassContext {
  productImages: ProductImagesShape;
  productWarna?: string;
  backgroundDescription: string;
  backgroundReferenceImageUrl?: string;
  accessoryPromptFragments: string[];
  utamaPoseUrl: string;
  posesById: Map<string, string>;
  identityPool: string[];
  utamaResultUrl?: string;
  /** This photo as it is now. Set when it is made again with the same background. */
  currentPhotoUrl?: string;
  /** Another background was chosen for this photo, so nothing may point at the old place. */
  newBackground?: boolean;
  brandPinUrl?: string;
}

export function colorTargetReference(warna: string, image: string): GarmentReference {
  return {
    url: image,
    label: `TARGET COLOR FULL-BODY FLAT-LAY ("${warna}") — this is the specific colorway being generated in this photo; use ONLY to determine color/fabric shade, not construction (see clause 2b)`,
  };
}

/** What a note-only edit needs to know about the real garment, for this photo's side and colour. */
export function refineGarment(
  gen: PassGeneration,
  images: ProductImagesShape | null,
): { garmentReferences: GarmentReference[]; isColorVariant: boolean } {
  const isColorVariant = gen.image_role === "seri" || gen.image_role === "seri_angle";
  const isBackView = gen.image_role === "angle" || gen.image_role === "seri_angle";
  const image = gen.variant_product_images?.image;
  const target =
    isColorVariant && image && gen.variant_warna
      ? colorTargetReference(gen.variant_warna, image)
      : undefined;
  // Without its own photo a colour would be corrected to the main colour.
  if (!images?.front || (isColorVariant && !target)) {
    return { garmentReferences: [], isColorVariant };
  }
  return {
    garmentReferences: collectGarmentReferences(images, { isBackView, target }),
    isColorVariant,
  };
}

/** The main photo shows the set's place, which would work against the one that was chosen. */
export function withChosenBackground(
  ctx: PassContext,
  background: { description: string; referenceImageUrl?: string },
): PassContext {
  return {
    ...ctx,
    backgroundDescription: background.description,
    backgroundReferenceImageUrl: background.referenceImageUrl,
    utamaResultUrl: undefined,
    newBackground: true,
  };
}

export function buildPassInput(gen: PassGeneration, ctx: PassContext): NanoBananaGenerateInput {
  const role = gen.image_role as PassRole;
  const isBackView = role === "angle" || role === "seri_angle";
  const isSeriRole = role === "seri" || role === "seri_angle";

  const poseImageUrl =
    role === "seri" || role === "utama" ? ctx.utamaPoseUrl : ctx.posesById.get(gen.pose_id ?? "");
  if (!poseImageUrl) throw new Error("Foto pose untuk foto ini tidak ditemukan.");

  let target: GarmentReference | undefined;
  if (isSeriRole) {
    const image = gen.variant_product_images?.image;
    if (!image || !gen.variant_warna) throw new Error("Foto warna seri tidak ditemukan.");
    target = colorTargetReference(gen.variant_warna, image);
  }
  const garmentReferences = collectGarmentReferences(ctx.productImages, { isBackView, target });

  return {
    poseImageUrl,
    identityReferenceUrls: ctx.identityPool
      .filter((url) => url !== poseImageUrl)
      .slice(0, IDENTITY_REFERENCE_COUNT),
    garmentReferences,
    backgroundDescription: ctx.backgroundDescription,
    backgroundReferenceImageUrl: ctx.backgroundReferenceImageUrl,
    sceneReferenceImageUrl:
      ctx.currentPhotoUrl ?? (role === "utama" ? undefined : ctx.utamaResultUrl),
    keepsScene: Boolean(ctx.currentPhotoUrl),
    newBackground: ctx.newBackground,
    productWarna: gen.variant_warna ?? ctx.productWarna,
    accessoryPromptFragments: ctx.accessoryPromptFragments,
    isColorVariant: isSeriRole,
    isBackView,
    brandPinReferenceUrl: isBackView ? undefined : ctx.brandPinUrl,
  };
}

export interface GenState {
  id: string;
  image_role: string;
  status: string;
  fal_request_id: string | null;
  cost: number | null;
  created_at: string;
}

export interface PollPlan {
  check: GenState[];
  submit: GenState[];
  expire: { gen: GenState; reason: string }[];
}

export const EXPIRED_SUBMIT =
  "Permintaan ke fal.ai terputus sebelum sempat dikirim. Coba generate ulang foto ini.";
export const EXPIRED_WAIT = "Foto ini tidak selesai dalam 1 jam. Coba generate ulang foto ini.";

function isTerminal(status: string): boolean {
  return status === "completed" || status === "failed";
}

export function isOverdue(gen: Pick<GenState, "created_at">, now: number = Date.now()): boolean {
  return now - new Date(gen.created_at).getTime() > GENERATION_TIMEOUT_MS;
}

/**
 * A photo that was sent to fal is always asked about first, however old it is: it may be finished
 * and paid for. Only one that was never sent expires on its age alone.
 */
export function planPoll(gens: GenState[], now: number = Date.now()): PollPlan {
  const plan: PollPlan = { check: [], submit: [], expire: [] };
  const utama = gens.find((g) => g.image_role === "utama");
  const utamaDone = !utama || isTerminal(utama.status);

  for (const gen of gens) {
    if (isTerminal(gen.status)) continue;
    const age = now - new Date(gen.created_at).getTime();
    if (gen.status === "processing" && gen.fal_request_id) {
      plan.check.push(gen);
    } else if (isOverdue(gen, now)) {
      plan.expire.push({ gen, reason: EXPIRED_WAIT });
    } else if (gen.status === "processing") {
      if (age > STUCK_SUBMIT_MS) plan.expire.push({ gen, reason: EXPIRED_SUBMIT });
    } else if (gen.status === "queued" && utamaDone && gen.image_role !== "utama") {
      plan.submit.push(gen);
    }
  }
  return plan;
}

export type SetStatus = "processing" | "completed" | "partial" | "failed";

export function summarizeSet(gens: { status: string; cost: number | null }[]): {
  status: SetStatus;
  totalCost: number;
} {
  const totalCost = gens.reduce((sum, g) => sum + (g.cost ?? 0), 0);
  if (gens.length === 0 || gens.some((g) => !isTerminal(g.status)))
    return { status: "processing", totalCost };
  const completed = gens.filter((g) => g.status === "completed").length;
  if (completed === gens.length) return { status: "completed", totalCost };
  return { status: completed === 0 ? "failed" : "partial", totalCost };
}
