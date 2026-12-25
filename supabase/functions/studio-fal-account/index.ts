import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { fetchFalBalance, fetchFalCost, jakartaMonthStart } from "../_shared/fal-billing.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

async function summary(supabase: SupabaseClient) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");
  const key = Deno.env.get("FAL_BILLING_KEY");
  const now = new Date();
  const [balance, monthCostUsd] = await Promise.all([
    fetchFalBalance(key),
    fetchFalCost(key, { start: jakartaMonthStart(now), end: now.toISOString() }),
  ]);
  return { ...balance, monthCostUsd, checkedAt: now.toISOString() };
}

Deno.serve(
  createActionHandler(
    {
      summary: (_input, { supabase }) => summary(supabase),
    },
    getClient,
  ),
);
