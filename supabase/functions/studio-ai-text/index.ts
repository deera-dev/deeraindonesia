import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { type CostLogClient, logAiCost } from "../_shared/ai-cost.ts";
import { falText } from "../_shared/fal.ts";
import {
  BOTTOM_CAPTION_SYSTEM_PROMPT,
  buildBottomCaptionPrompt,
  parseBottomCaptionOutput,
  parseBottomCaptionRequest,
} from "./bottom-caption.ts";
import {
  buildCaptionPrompt,
  CAPTION_SYSTEM_PROMPT,
  parseCaptionOutput,
  parseCaptionRequest,
  productContextFromRow,
} from "./caption.ts";
import {
  buildHeadlinePrompt,
  HEADLINE_SYSTEM_PROMPT,
  parseHeadlineOutput,
  parseHeadlineRequest,
} from "./headline.ts";
import {
  buildStoryboardPrompt,
  parseStoryboardOutput,
  parseStoryboardRequest,
  STORYBOARD_SYSTEM_PROMPT,
} from "./storyboard.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

function getAdminClient(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

async function caption(supabase: SupabaseClient, raw: unknown) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");

  const input = parseCaptionRequest(raw);
  const { data: product, error } = await supabase
    .from("products")
    .select("kode, nama, bahan, warna, variants")
    .eq("kode", input.productKode)
    .single();
  if (error || !product) throw new Error(`Produk "${input.productKode}" tidak ditemukan.`);

  let additionalProducts: { kode: string; nama: string }[] | undefined;
  if (input.additionalProductKodes?.length) {
    const { data: extras, error: extrasError } = await supabase
      .from("products")
      .select("kode, nama")
      .in("kode", input.additionalProductKodes);
    if (extrasError) throw new Error(extrasError.message);
    additionalProducts = extras ?? [];
  }

  const result = await falText(
    {
      prompt: buildCaptionPrompt({
        product: productContextFromRow(product),
        theme: input.theme,
        contentType: input.contentType,
        extraNotes: input.extraNotes,
        additionalProducts,
      }),
      systemPrompt: CAPTION_SYSTEM_PROMPT,
      temperature: 1,
      maxTokens: 600,
    },
    Deno.env.get("FAL_KEY"),
  );

  await logAiCost(getAdminClient() as unknown as CostLogClient, {
    feature: "text_gen_caption",
    model: result.model,
    costUsd: result.costUsd,
    note: input.productKode,
  });

  return parseCaptionOutput(result.output);
}

async function headline(supabase: SupabaseClient, raw: unknown) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");

  const input = parseHeadlineRequest(raw);
  const { data: product, error } = await supabase
    .from("products")
    .select("kode, nama, bahan, warna")
    .eq("kode", input.productKode)
    .single();
  if (error || !product) throw new Error(`Produk "${input.productKode}" tidak ditemukan.`);

  const result = await falText(
    {
      prompt: buildHeadlinePrompt({
        product: productContextFromRow(product),
        theme: input.theme,
        extraNotes: input.extraNotes,
      }),
      systemPrompt: HEADLINE_SYSTEM_PROMPT,
      temperature: 1,
      maxTokens: 400,
    },
    Deno.env.get("FAL_KEY"),
  );

  await logAiCost(getAdminClient() as unknown as CostLogClient, {
    feature: "text_gen_headline",
    model: result.model,
    costUsd: result.costUsd,
    note: input.productKode,
  });

  return parseHeadlineOutput(result.output);
}

async function bottomCaption(supabase: SupabaseClient, raw: unknown) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");

  const input = parseBottomCaptionRequest(raw);
  const { data: product, error } = await supabase
    .from("products")
    .select("kode, nama, bahan, warna")
    .eq("kode", input.productKode)
    .single();
  if (error || !product) throw new Error(`Produk "${input.productKode}" tidak ditemukan.`);

  const result = await falText(
    {
      prompt: buildBottomCaptionPrompt({
        product: productContextFromRow(product),
        theme: input.theme,
        extraNotes: input.extraNotes,
        headlineText: input.headlineText,
      }),
      systemPrompt: BOTTOM_CAPTION_SYSTEM_PROMPT,
      temperature: 1,
      maxTokens: 120,
    },
    Deno.env.get("FAL_KEY"),
  );

  await logAiCost(getAdminClient() as unknown as CostLogClient, {
    feature: "text_gen_bottom_caption",
    model: result.model,
    costUsd: result.costUsd,
    note: input.productKode,
  });

  return parseBottomCaptionOutput(result.output);
}

async function storyboard(supabase: SupabaseClient, raw: unknown) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");

  const input = parseStoryboardRequest(raw);
  const { data: product, error } = await supabase
    .from("products")
    .select("kode, nama, bahan, warna")
    .eq("kode", input.productKode)
    .single();
  if (error || !product) throw new Error(`Produk "${input.productKode}" tidak ditemukan.`);

  const result = await falText(
    {
      prompt: buildStoryboardPrompt({
        product: productContextFromRow(product),
        theme: input.theme,
        extraNotes: input.extraNotes,
        sceneCount: input.sceneCount,
      }),
      systemPrompt: STORYBOARD_SYSTEM_PROMPT,
      temperature: 1,
      maxTokens: 900,
    },
    Deno.env.get("FAL_KEY"),
  );

  await logAiCost(getAdminClient() as unknown as CostLogClient, {
    feature: "text_gen_storyboard",
    model: result.model,
    costUsd: result.costUsd,
    note: input.productKode,
  });

  return parseStoryboardOutput(result.output, input.sceneCount);
}

Deno.serve(
  createActionHandler(
    {
      caption: (input, { supabase }) => caption(supabase, input),
      headline: (input, { supabase }) => headline(supabase, input),
      bottomCaption: (input, { supabase }) => bottomCaption(supabase, input),
      storyboard: (input, { supabase }) => storyboard(supabase, input),
    },
    getClient,
  ),
);
