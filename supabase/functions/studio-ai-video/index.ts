import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { type CostLogClient, logAiCost } from "../_shared/ai-cost.ts";
import { checkFalQueue, submitFalQueue } from "../_shared/fal-queue.ts";
import type { CloudinaryConfig } from "../studio-ai-image/storage.ts";
import { storeVideo, videoPublicId } from "./storage.ts";
import {
  type ClipJob,
  KLING_COST_PER_SECOND_USD,
  KLING_ENDPOINT,
  klingInput,
  MERGE_ENDPOINT,
  parseVideoStartRequest,
  parseVideoStatusRequest,
  reconcileVideo,
} from "./video.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

function getAdminClient(): CostLogClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  ) as unknown as CostLogClient;
}

function cloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");
}

async function start(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const request = parseVideoStartRequest(raw);
  const falKey = Deno.env.get("FAL_KEY");
  const clipJobs: ClipJob[] = [];
  for (const sourceUrl of request.sourceImageUrls) {
    const requestId = await submitFalQueue(
      KLING_ENDPOINT,
      klingInput(sourceUrl, request.prompt, request.durationPerClipSeconds),
      falKey,
    );
    await logAiCost(getAdminClient(), {
      feature: "kling_video_clip",
      model: KLING_ENDPOINT,
      costUsd: KLING_COST_PER_SECOND_USD * request.durationPerClipSeconds,
      note: requestId,
    });
    clipJobs.push({ requestId, sourceUrl, status: "queued", clipUrl: null });
  }
  return { clipJobs };
}

async function status(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const falKey = Deno.env.get("FAL_KEY");
  const request = parseVideoStatusRequest(raw);
  const result = await reconcileVideo(request, {
    check: (endpoint, requestId) => checkFalQueue(endpoint, requestId, falKey),
    submitMerge: (videoUrls) => submitFalQueue(MERGE_ENDPOINT, { video_urls: videoUrls }, falKey),
  });
  if (result.videoStatus !== "completed" || !result.videoUrl) return result;
  const publicId = videoPublicId({
    mergeRequestId: result.mergeRequestId ?? request.mergeRequestId,
    clipJobs: request.clipJobs,
  });
  return { ...result, videoUrl: await storeVideo(result.videoUrl, publicId, cloudinaryConfig()) };
}

Deno.serve(
  createActionHandler(
    {
      start: (input, { supabase }) => start(supabase, input),
      status: (input, { supabase }) => status(supabase, input),
    },
    getClient,
  ),
);
