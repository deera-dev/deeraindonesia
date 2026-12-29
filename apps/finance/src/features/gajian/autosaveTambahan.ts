import { toast } from "@deera/shared/features/toast/hooks";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "../../shared/lib/errors";
import { type RingkasanValues, useRefreshGajian, useSaveGajianRequest } from "./hooks";

const SAVE_AFTER_MS = 1200;
/** Nobody knows what a failed save left on the server, so nothing equals it. */
const UNKNOWN = "?";

/** Saves the extras and the kasbon deductions a moment after the last change. */
export function useAutosaveTambahan(gajianId: string, v: RingkasanValues, paused = false) {
  const saveGajianRequest = useSaveGajianRequest();
  const refreshGajian = useRefreshGajian(gajianId);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  /** What the server holds while the week on screen is still older. */
  const [sentKey, setSentKey] = useState<string | null>(null);
  const running = useRef<Promise<void> | null>(null);
  const { hasDraft, isFinal, ready, draftSnapshot, clearDraftIfUnchanged, request: payload } = v;

  const payloadKey = JSON.stringify(payload);
  /** Saved, and only waiting for the week to load again. */
  const waitingForWeek = sentKey === payloadKey;
  const dirty = hasDraft && payloadKey !== (sentKey ?? JSON.stringify(v.savedRequest));

  async function save() {
    if (!ready) return;
    const snapshot = draftSnapshot();
    setState("saving");
    try {
      await saveGajianRequest(gajianId, payload);
    } catch (err) {
      setSentKey(UNKNOWN);
      setState("error");
      toast.error(errorText("Tambahan belum tersimpan.", err));
      return;
    }
    setSentKey(payloadKey);
    // The draft stays until the week holds these numbers; a change made now builds on it.
    if ((await refreshGajian()) && clearDraftIfUnchanged(snapshot)) setSentKey(null);
    setState("saved");
  }
  const saveRef = useRef(save);
  saveRef.current = save;

  const saveNow = useCallback(() => {
    running.current = saveRef.current();
    return running.current;
  }, []);

  useEffect(() => {
    if (!hasDraft || isFinal || paused || !ready || waitingForWeek || !payloadKey) return;
    const t = setTimeout(
      () => (dirty ? saveNow() : clearDraftIfUnchanged(draftSnapshot())),
      SAVE_AFTER_MS,
    );
    return () => clearTimeout(t);
  }, [
    payloadKey,
    dirty,
    waitingForWeek,
    hasDraft,
    isFinal,
    paused,
    ready,
    saveNow,
    clearDraftIfUnchanged,
    draftSnapshot,
  ]);

  const busy = state === "saving" || (dirty && state !== "error");
  return {
    /** What locking sends too, so both always agree. */
    payload,
    status: (hasDraft && !ready ? "waiting" : busy ? "saving" : state) as
      | "idle"
      | "waiting"
      | "saving"
      | "saved"
      | "error",
    saveNow,
    /** Waits for a save that is on its way, so it can't land after the lock. */
    settle: () => running.current ?? Promise.resolve(),
  };
}
