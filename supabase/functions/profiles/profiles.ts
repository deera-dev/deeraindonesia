import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export async function listProfiles(db: SupabaseClient) {
  const { data, error } = await db
    .from("profiles")
    .select("id, email, full_name")
    .order("full_name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function upsertOwnProfile(db: SupabaseClient, input: unknown) {
  const { data } = await db.auth.getUser();
  const user = data.user;
  if (!user?.id || !user.email) throw new Error("Belum masuk.");
  const fullName = (input as { full_name?: unknown } | null)?.full_name;

  const { error } = await db.from("profiles").upsert(
    {
      id: user.id,
      email: user.email,
      full_name:
        (typeof fullName === "string" && fullName) || user.user_metadata?.full_name || user.email,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (error) throw error;
  return { ok: true };
}
