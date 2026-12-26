import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { CATALOG_RPCS, catalogRpc, listPublicProducts } from "./catalog.ts";
import { listProducts } from "./list.ts";

function getClient(_req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
}

function userClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    list: (_input, { req }) => listProducts(userClient(req)),
    listPublic: (_input, { supabase }) => listPublicProducts(supabase),
    soldOut: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.soldOut),
    limitedStok: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.limitedStok),
    baru: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.baru),
    terlaris: (_input, { supabase }) => catalogRpc(supabase, CATALOG_RPCS.terlaris),
  },
  getClient,
);

Deno.serve(handler);
