import type { User } from "@supabase/supabase-js";
import { invokeEdgeFunction } from "../../lib/edgeFunction";
import { supabase } from "../../lib/supabase";

const DOMAIN = "@deera.id";

function toEmail(username: string): string {
  return username.trim().toLowerCase() + DOMAIN;
}

function toUsername(email: string | undefined | null): string {
  if (!email) return "-";
  return email.endsWith(DOMAIN) ? email.slice(0, -DOMAIN.length) : email;
}

/**
 * BUG FIX (November 2026) - laporan admin: toggle "tampilkan password"
 * (PasswordInput) masih bikin keyboard mobile kapital-in huruf pertama/
 * setelah spasi (autoCapitalize="none" di input-nya sendiri ternyata tidak
 * cukup mencegah ini di semua device/browser). Semua password akun Deera
 * memang selalu lowercase (konvensi internal tim), jadi solusi admin:
 * lowercase paksa password sebelum dikirim ke API - tidak peduli apa yang
 * sebenarnya ditik/dikapitalkan keyboard, hasil akhirnya tetap benar.
 */
export async function signIn(username: string, password: string) {
  return supabase.auth.signInWithPassword({
    email: toEmail(username),
    password: password.toLowerCase(),
  });
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function verifyPassword(email: string, password: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: password.toLowerCase(),
  });
  return !error;
}

export async function getCurrentUser(): Promise<User | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function upsertProfile(user: User | null | undefined): Promise<void> {
  if (!user?.id || !user?.email) return;
  try {
    await invokeEdgeFunction("profiles", "upsert", {
      full_name: user.user_metadata?.full_name || toUsername(user.email),
    });
  } catch {}
}

export function displayName(user: User | null | undefined): string {
  if (!user) return "-";
  const name = user.user_metadata?.full_name || toUsername(user.email);
  return name ? name.toUpperCase() : "-";
}
