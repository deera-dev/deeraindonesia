import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import {
  approveTransfer,
  type CreateInput,
  createTransfer,
  deleteTransfer,
  type ListInput,
  listTransfers,
  pendingCount,
  rejectTransfer,
  type UpdateInput,
  updateTransfer,
} from "./transfers.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    list: (input, { supabase }) => listTransfers(supabase, input as ListInput),
    "pending-count": (_input, { supabase }) => pendingCount(supabase),
    create: (input, { supabase }) => createTransfer(supabase, input as CreateInput),
    approve: (input, { supabase }) => approveTransfer(supabase, input as { transferId: string }),
    reject: (input, { supabase }) =>
      rejectTransfer(supabase, input as { transferId: string; reason?: string }),
    delete: (input, { supabase }) => deleteTransfer(supabase, input as { transferId: string }),
    update: (input, { supabase }) => updateTransfer(supabase, input as UpdateInput),
  },
  getClient,
);

Deno.serve(handler);
