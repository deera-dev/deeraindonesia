import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { markInternalDevice } from "../../lib/internalDevice";
import { supabase } from "../../lib/supabase";
import { upsertProfile } from "./api";

export { displayName, getCurrentUser, signIn, signOut, verifyPassword } from "./api";

type AuthUser = User | null | undefined;

let currentUser: AuthUser;
let syncedProfileId: string | null = null;
let unsubscribeAuth: (() => void) | null = null;
const listeners = new Set<() => void>();

function setUser(user: User | null) {
  currentUser = user;
  if (user?.id && user.id !== syncedProfileId) {
    syncedProfileId = user.id;
    upsertProfile(user);
    markInternalDevice();
  }
  if (!user) syncedProfileId = null;
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!unsubscribeAuth) {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    unsubscribeAuth = () => subscription.unsubscribe();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && unsubscribeAuth) {
      unsubscribeAuth();
      unsubscribeAuth = null;
    }
  };
}

function getSnapshot(): AuthUser {
  return currentUser;
}

export function useAuth() {
  const user = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { user, loading: user === undefined };
}
