import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import {
  calendarProducts,
  contentPosts,
  contentProducts,
  createPost,
  dashboard,
  deletePost,
  ensureProductSet,
  freeformHistory,
  generateProducts,
  generationSet,
  generationSets,
  productPhotos,
  transferTargets,
  ungeneratedProducts,
  updatePost,
} from "./data.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    dashboard: (input, { supabase }) => dashboard(supabase, input),
    generateProducts: (input, { supabase }) => generateProducts(supabase, input),
    contentProducts: (input, { supabase }) => contentProducts(supabase, input),
    calendarProducts: (input, { supabase }) => calendarProducts(supabase, input),
    transferTargets: (input, { supabase }) => transferTargets(supabase, input),
    productPhotos: (input, { supabase }) => productPhotos(supabase, input),
    ungeneratedProducts: (_input, { supabase }) => ungeneratedProducts(supabase),
    generationSets: (input, { supabase }) => generationSets(supabase, input),
    generationSet: (input, { supabase }) => generationSet(supabase, input),
    ensureProductSet: (input, { supabase }) => ensureProductSet(supabase, input),
    freeformHistory: (input, { supabase }) => freeformHistory(supabase, input),
    contentPosts: (input, { supabase }) => contentPosts(supabase, input),
    updatePost: (input, { supabase }) => updatePost(supabase, input),
    deletePost: (input, { supabase }) => deletePost(supabase, input),
    createPost: (input, { supabase, req }) => createPost(supabase, input, req),
  },
  getClient,
);

Deno.serve(handler);
