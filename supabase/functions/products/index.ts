/**
 * products — Supabase Edge Function
 *
 * "list" fronts packages/shared/features/products/api.ts's fetchProducts().
 * Catalog (anon) uses "listPublic" (products_public view, no hpp) and the
 * four badge RPCs ("soldOut", "limitedStok", "baru", "terlaris").
 *
 * Uses the anon key (same as the direct calls it replaces), so access is
 * exactly what anon already has. "list" still returns `hpp`; Catalog never
 * calls it (PR-009 in docs/product/pr-plan.md tracks closing that).
 */
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { CATALOG_RPCS, catalogRpc, listPublicProducts } from "./catalog.ts";

function getClient(_req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
}

async function listProducts(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false })
    .order("nama", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

const handler = createActionHandler(
  {
    list: (_input, { supabase }) => listProducts(supabase),
    listPublic: (_input, { supabase }) => listPublicProducts(supabase),
    soldOut: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.soldOut),
    limitedStok: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.limitedStok),
    baru: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.baru),
    terlaris: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.terlaris),
  },
  getClient,
);

Deno.serve(handler);
