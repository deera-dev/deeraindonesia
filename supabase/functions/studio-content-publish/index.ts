import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import {
  checkReel,
  connectionInfo,
  graphClient,
  instagramConfig,
  NOT_CONNECTED,
  type PostRow,
  parseContainerId,
  parsePostId,
  planPublish,
  startPublish,
} from "./instagram.ts";

const POST_COLUMNS = "id, status, content_type, caption, hashtags, image_urls, video_url";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

function config() {
  return instagramConfig((key) => Deno.env.get(key));
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");
}

async function loadPost(supabase: SupabaseClient, id: string): Promise<PostRow> {
  const { data, error } = await supabase
    .from("content_posts")
    .select(POST_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Konten tidak ditemukan.");
  return data as PostRow;
}

async function markPublished(supabase: SupabaseClient, id: string, mediaId: string) {
  await supabase
    .from("content_posts")
    .update({
      status: "published",
      instagram_media_id: mediaId,
      published_at: new Date().toISOString(),
      error_message: null,
    })
    .eq("id", id);
}

async function markFailed(supabase: SupabaseClient, id: string, err: unknown): Promise<never> {
  const message = err instanceof Error ? err.message : "Publish ke Instagram gagal.";
  await supabase
    .from("content_posts")
    .update({ status: "failed", error_message: message })
    .eq("id", id);
  throw new Error(message);
}

async function status(supabase: SupabaseClient) {
  await requireUser(supabase);
  return connectionInfo(config());
}

async function publish(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const cfg = config();
  if (!cfg) throw new Error(NOT_CONNECTED);
  const id = parsePostId(raw);
  const plan = planPublish(await loadPost(supabase, id));
  try {
    const result = await startPublish(graphClient(cfg), cfg.accountId, plan);
    if (result.status === "published") await markPublished(supabase, id, result.mediaId);
    return result;
  } catch (err) {
    return markFailed(supabase, id, err);
  }
}

async function publishCheck(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const cfg = config();
  if (!cfg) throw new Error(NOT_CONNECTED);
  const id = parsePostId(raw);
  const containerId = parseContainerId(raw);
  try {
    const result = await checkReel(graphClient(cfg), cfg.accountId, containerId);
    if (result.status === "published") await markPublished(supabase, id, result.mediaId);
    return result;
  } catch (err) {
    return markFailed(supabase, id, err);
  }
}

Deno.serve(
  createActionHandler(
    {
      status: (_input, { supabase }) => status(supabase),
      publish: (input, { supabase }) => publish(supabase, input),
      publishCheck: (input, { supabase }) => publishCheck(supabase, input),
    },
    getClient,
  ),
);
