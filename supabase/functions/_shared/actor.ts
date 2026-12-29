import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

const DOMAIN = "@deera.id";

export function displayName(fullName: string | undefined, email: string | undefined | null) {
  const username = email?.endsWith(DOMAIN) ? email.slice(0, -DOMAIN.length) : email;
  const name = fullName || username;
  return name ? name.toUpperCase() : "-";
}

export async function getActor(db: SupabaseClient) {
  const { data } = await db.auth.getUser();
  const user = data.user;
  return {
    email: user?.email ?? null,
    name: displayName(user?.user_metadata?.full_name, user?.email),
  };
}
