import type { FalQueueState } from "../_shared/fal-queue.ts";

export const KLING_ENDPOINT = "fal-ai/kling-video/v3/pro/image-to-video";
export const MERGE_ENDPOINT = "fal-ai/ffmpeg-api/merge-videos";
export const KLING_COST_PER_SECOND_USD = 0.112;
export const MAX_CLIPS = 10;
export const MAX_PROMPT_LENGTH = 1000;
export const DURATION_MIN = 3;
export const DURATION_MAX = 15;
export const DURATION_DEFAULT = 5;

export type ClipStatus = "queued" | "processing" | "completed" | "failed";

export interface ClipJob {
  requestId: string;
  sourceUrl: string;
  status: ClipStatus;
  clipUrl: string | null;
  errorMessage?: string | null;
}

export interface VideoStartRequest {
  sourceImageUrls: string[];
  prompt: string;
  durationPerClipSeconds: number;
}

export interface VideoStatusRequest {
  clipJobs: ClipJob[];
  mergeRequestId: string | null;
}

export interface VideoStatusResult {
  videoStatus: "processing" | "completed" | "failed";
  videoUrl: string | null;
  errorMessage: string | null;
  clipJobs: ClipJob[];
  mergeRequestId: string | null;
}

const STATUSES: ClipStatus[] = ["queued", "processing", "completed", "failed"];

function isUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function parseVideoStartRequest(raw: unknown): VideoStartRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const urls = body.sourceImageUrls;
  if (!Array.isArray(urls) || urls.length === 0)
    throw new Error("Pilih minimal 1 foto untuk video.");
  if (urls.length > MAX_CLIPS) throw new Error(`Maksimal ${MAX_CLIPS} foto untuk 1 video.`);
  if (!urls.every(isUrl))
    throw new Error("Ada foto yang alamatnya tidak valid. Pilih ulang fotonya.");
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) throw new Error("Tulis gerakan video dulu.");
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new Error(`Deskripsi gerakan maksimal ${MAX_PROMPT_LENGTH} huruf.`);
  }
  const duration =
    body.durationPerClipSeconds === undefined
      ? DURATION_DEFAULT
      : Number(body.durationPerClipSeconds);
  if (!Number.isInteger(duration) || duration < DURATION_MIN || duration > DURATION_MAX) {
    throw new Error(`Durasi tiap klip harus ${DURATION_MIN} sampai ${DURATION_MAX} detik.`);
  }
  return { sourceImageUrls: urls, prompt, durationPerClipSeconds: duration };
}

export function parseVideoStatusRequest(raw: unknown): VideoStatusRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const jobs = body.clipJobs;
  if (!Array.isArray(jobs) || jobs.length === 0 || jobs.length > MAX_CLIPS) {
    throw new Error("Data klip video tidak valid. Mulai generate ulang.");
  }
  const clipJobs = jobs.map((job) => {
    const j = (job ?? {}) as Record<string, unknown>;
    if (
      typeof j.requestId !== "string" ||
      !j.requestId ||
      !isUrl(j.sourceUrl) ||
      !STATUSES.includes(j.status as ClipStatus) ||
      !(j.clipUrl === null || j.clipUrl === undefined || isUrl(j.clipUrl))
    ) {
      throw new Error("Data klip video tidak valid. Mulai generate ulang.");
    }
    return {
      requestId: j.requestId,
      sourceUrl: j.sourceUrl,
      status: j.status as ClipStatus,
      clipUrl: (j.clipUrl as string | null | undefined) ?? null,
      errorMessage: typeof j.errorMessage === "string" ? j.errorMessage : null,
    };
  });
  const merge = body.mergeRequestId;
  return {
    clipJobs,
    mergeRequestId: typeof merge === "string" && merge ? merge : null,
  };
}

export function klingInput(sourceUrl: string, prompt: string, duration: number) {
  return {
    prompt,
    start_image_url: sourceUrl,
    duration: String(duration),
    generate_audio: false,
  };
}

export function videoUrlOf(data: unknown): string | null {
  const url = (data as { video?: { url?: unknown } } | null)?.video?.url;
  return typeof url === "string" && url.length > 0 ? url : null;
}

export interface ReconcileDeps {
  check: (endpoint: string, requestId: string) => Promise<FalQueueState>;
  submitMerge: (videoUrls: string[]) => Promise<string>;
}

export async function reconcileVideo(
  input: VideoStatusRequest,
  deps: ReconcileDeps,
): Promise<VideoStatusResult> {
  const base = { clipJobs: input.clipJobs, mergeRequestId: input.mergeRequestId };
  if (input.mergeRequestId) {
    const state = await deps.check(MERGE_ENDPOINT, input.mergeRequestId);
    if (state.state === "pending") {
      return { ...base, videoStatus: "processing", videoUrl: null, errorMessage: null };
    }
    const url = state.state === "completed" ? videoUrlOf(state.data) : null;
    if (url) return { ...base, videoStatus: "completed", videoUrl: url, errorMessage: null };
    return {
      ...base,
      videoStatus: "failed",
      videoUrl: null,
      errorMessage: state.state === "failed" ? state.error : "Video gabungan tidak dihasilkan.",
    };
  }

  const clipJobs = await Promise.all(
    input.clipJobs.map(async (job): Promise<ClipJob> => {
      if (job.status === "completed" || job.status === "failed") return job;
      const state = await deps.check(KLING_ENDPOINT, job.requestId);
      if (state.state === "pending") return { ...job, status: "processing" };
      const url = state.state === "completed" ? videoUrlOf(state.data) : null;
      if (url) return { ...job, status: "completed", clipUrl: url };
      return {
        ...job,
        status: "failed",
        errorMessage: state.state === "failed" ? state.error : "Klip video tidak dihasilkan.",
      };
    }),
  );

  const failed = clipJobs.find((j) => j.status === "failed");
  if (failed) {
    return {
      videoStatus: "failed",
      videoUrl: null,
      errorMessage: `Salah satu klip gagal dibuat: ${failed.errorMessage ?? "penyebabnya tidak diketahui"}`,
      clipJobs,
      mergeRequestId: null,
    };
  }
  if (!clipJobs.every((j) => j.status === "completed")) {
    return {
      videoStatus: "processing",
      videoUrl: null,
      errorMessage: null,
      clipJobs,
      mergeRequestId: null,
    };
  }
  const urls = clipJobs.map((j) => j.clipUrl as string);
  if (urls.length === 1) {
    return {
      videoStatus: "completed",
      videoUrl: urls[0] as string,
      errorMessage: null,
      clipJobs,
      mergeRequestId: null,
    };
  }
  try {
    const mergeRequestId = await deps.submitMerge(urls);
    return {
      videoStatus: "processing",
      videoUrl: null,
      errorMessage: null,
      clipJobs,
      mergeRequestId,
    };
  } catch (err) {
    return {
      videoStatus: "failed",
      videoUrl: null,
      errorMessage: (err as Error).message || "Klip video gagal digabung.",
      clipJobs,
      mergeRequestId: null,
    };
  }
}
