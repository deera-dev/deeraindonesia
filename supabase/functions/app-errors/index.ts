import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { browserName, fingerprintOf, parseReport } from "./report.ts";

function getClient(_req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

async function report(supabase: SupabaseClient, input: unknown, req: Request) {
  const parsed = parseReport(input);
  const { error } = await supabase.rpc("report_app_error", {
    p_app: parsed.app,
    p_fingerprint: await fingerprintOf(parsed),
    p_message: parsed.message,
    p_stack: parsed.stack,
    p_path: parsed.path,
    p_browser: browserName(req.headers.get("User-Agent")),
    p_source: parsed.source,
  });
  if (error) throw error;
  return { ok: true };
}

const handler = createActionHandler<SupabaseClient>(
  {
    report: (input, { supabase, req }) => report(supabase, input, req),
  },
  getClient,
);

Deno.serve(handler);
