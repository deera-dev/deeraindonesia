import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export async function requireUser(db: SupabaseClient) {
  const { data } = await db.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Keluar lalu masuk lagi.");
}

type Run = (db: SupabaseClient, input: unknown) => unknown;

export function signedIn(run: Run) {
  return async (input: unknown, { supabase }: { supabase: SupabaseClient }) => {
    await requireUser(supabase);
    return run(supabase, input);
  };
}
