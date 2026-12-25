import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { type CostLogClient, logAiCost, usdToRp } from "../_shared/ai-cost.ts";
import { checkFalQueue, firstImageUrl, submitFalQueue } from "../_shared/fal-queue.ts";
import { type CloudinaryConfig, storeGeneratedImage } from "../studio-ai-image/storage.ts";
import {
  buildFreeformInput,
  endpointFor,
  FREEFORM_COST_USD,
  FREEFORM_EDIT_ENDPOINT,
  parseFreeformId,
  parseFreeformRequest,
  planFreeformPoll,
} from "./freeform.ts";
import {
  buildComboInput,
  buildMarketingInput,
  comboLabel,
  MARKETING_ASPECT_RATIO,
  marketingLabel,
  parseComboRequest,
  parseMarketingRequest,
} from "./marketing.ts";

const COLUMNS =
  "id, prompt, reference_image_urls, aspect_ratio, status, fal_request_id, output_image_url, output_thumb_url, error_message, cost, created_at";
const COST_PER_IMAGE = usdToRp(FREEFORM_COST_USD);

interface FreeformRow {
  id: string;
  prompt: string;
  reference_image_urls: string[] | null;
  aspect_ratio: string;
  status: string;
  fal_request_id: string | null;
  output_image_url: string | null;
  output_thumb_url: string | null;
  error_message: string | null;
  cost: number | null;
  created_at: string;
}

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
  return data.user;
}

async function queueGeneration(
  supabase: SupabaseClient,
  row: {
    prompt: string;
    reference_image_urls: string[];
    aspect_ratio: string;
    email: string | null;
  },
  endpoint: string,
  input: unknown,
): Promise<{ id: string }> {
  const { data, error } = await supabase
    .from("freeform_generations")
    .insert({
      prompt: row.prompt,
      reference_image_urls: row.reference_image_urls,
      aspect_ratio: row.aspect_ratio,
      status: "processing",
      created_by_email: row.email,
    })
    .select("id")
    .single();
  if (error || !data) {
    throw new Error(`Permintaan generate gagal disimpan: ${error?.message ?? "tidak ada data"}`);
  }

  try {
    const requestId = await submitFalQueue(endpoint, input, Deno.env.get("FAL_KEY"));
    await supabase
      .from("freeform_generations")
      .update({ fal_request_id: requestId })
      .eq("id", data.id);
  } catch (err) {
    await supabase
      .from("freeform_generations")
      .update({ status: "failed", error_message: (err as Error).message })
      .eq("id", data.id);
  }
  return { id: data.id as string };
}

function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000);
}

async function start(supabase: SupabaseClient, raw: unknown) {
  const user = await requireUser(supabase);
  const request = parseFreeformRequest(raw);
  return queueGeneration(
    supabase,
    {
      prompt: request.prompt,
      reference_image_urls: request.referenceImageUrls,
      aspect_ratio: request.aspectRatio,
      email: user.email ?? null,
    },
    endpointFor(request.referenceImageUrls.length),
    buildFreeformInput(request, randomSeed()),
  );
}

async function marketing(supabase: SupabaseClient, raw: unknown) {
  const user = await requireUser(supabase);
  const request = parseMarketingRequest(raw);
  return queueGeneration(
    supabase,
    {
      prompt: marketingLabel(request.sceneDescription),
      reference_image_urls: [request.sourceImageUrl],
      aspect_ratio: MARKETING_ASPECT_RATIO,
      email: user.email ?? null,
    },
    FREEFORM_EDIT_ENDPOINT,
    buildMarketingInput(request, randomSeed()),
  );
}

async function combo(supabase: SupabaseClient, raw: unknown) {
  const user = await requireUser(supabase);
  const request = parseComboRequest(raw);
  return queueGeneration(
    supabase,
    {
      prompt: comboLabel(request.sceneDescription),
      reference_image_urls: request.sourceImageUrls,
      aspect_ratio: MARKETING_ASPECT_RATIO,
      email: user.email ?? null,
    },
    FREEFORM_EDIT_ENDPOINT,
    buildComboInput(request, randomSeed()),
  );
}

async function loadRow(supabase: SupabaseClient, id: string): Promise<FreeformRow> {
  const { data, error } = await supabase
    .from("freeform_generations")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Gambar tidak ditemukan.");
  return data as FreeformRow;
}

async function settle(supabase: SupabaseClient, row: FreeformRow): Promise<void> {
  const endpoint = endpointFor(row.reference_image_urls?.length ?? 0);
  const state = await checkFalQueue(endpoint, row.fal_request_id!, Deno.env.get("FAL_KEY"));
  if (state.state === "pending") return;

  const falUrl = state.state === "completed" ? firstImageUrl(state.data) : null;
  if (!falUrl) {
    const message =
      state.state === "failed" ? state.error : "fal.ai selesai tapi tidak mengirim gambar.";
    await supabase
      .from("freeform_generations")
      .update({ status: "failed", error_message: message })
      .eq("id", row.id)
      .eq("status", "processing");
    return;
  }

  const { data: claimed } = await supabase
    .from("freeform_generations")
    .update({
      status: "completed",
      output_image_url: falUrl,
      cost: COST_PER_IMAGE,
      generation_time_ms: Date.now() - new Date(row.created_at).getTime(),
    })
    .eq("id", row.id)
    .eq("status", "processing")
    .select("id");
  if (!claimed?.length) return;

  await logAiCost(getAdminClient(), {
    feature: "image_gen_freeform",
    model: endpoint,
    costUsd: FREEFORM_COST_USD,
    note: row.id,
  });

  const stored = await storeGeneratedImage(falUrl, "freeform", row.id, cloudinaryConfig());
  if (stored.imageUrl !== falUrl) {
    await supabase
      .from("freeform_generations")
      .update({ output_image_url: stored.imageUrl, output_thumb_url: stored.thumbUrl })
      .eq("id", row.id);
  }
}

async function poll(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const id = parseFreeformId(raw);
  const row = await loadRow(supabase, id);
  const step = planFreeformPoll(row);
  if (step.kind === "expire") {
    await supabase
      .from("freeform_generations")
      .update({ status: "failed", error_message: step.reason })
      .eq("id", id)
      .eq("status", "processing");
  } else if (step.kind === "check") {
    await settle(supabase, row);
  }
  const latest = step.kind === "none" ? row : await loadRow(supabase, id);
  return {
    id: latest.id,
    status: latest.status,
    output_image_url: latest.output_image_url,
    output_thumb_url: latest.output_thumb_url,
    error_message: latest.error_message,
  };
}

Deno.serve(
  createActionHandler(
    {
      start: (input, { supabase }) => start(supabase, input),
      marketing: (input, { supabase }) => marketing(supabase, input),
      combo: (input, { supabase }) => combo(supabase, input),
      poll: (input, { supabase }) => poll(supabase, input),
    },
    getClient,
  ),
);
