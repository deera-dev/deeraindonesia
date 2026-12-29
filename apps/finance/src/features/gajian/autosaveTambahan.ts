import { toast } from "@deera/shared/features/toast/hooks";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "../../shared/lib/errors";
import { type RingkasanValues, useSaveGajianRequest } from "./hooks";
import { buildKasbonDeductionsPayload, cleanTambahan } from "./utils";

const SAVE_AFTER_MS = 1200;

/** Saves the extras and the kasbon deductions a moment after the last change. */
export function useAutosaveTambahan(gajianId: string, v: RingkasanValues, paused = false) {
  const saveGajianRequest = useSaveGajianRequest();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const running = useRef<Promise<void> | null>(null);
  const { hasDraft, isFinal, draftSnapshot, clearDraftIfUnchanged } = v;

  const payload = {
    pettycash: Number(v.pettycash) || 0,
    tambahan: cleanTambahan(v.fullTambahan),
    kasbonDeductions: buildKasbonDeductionsPayload(v.kasbon, v.kasbonDeds),
    totalRequest: v.totalRequest,
  };
  const payloadKey = JSON.stringify(payload);
  const latest = useRef(payload);
  latest.current = payload;

  async function save() {
    const snapshot = draftSnapshot();
    setState("saving");
    try {
      await saveGajianRequest(gajianId, latest.current);
      clearDraftIfUnchanged(snapshot);
      setState("saved");
    } catch (err) {
      setState("error");
      toast.error(errorText("Tambahan belum tersimpan.", err));
    }
  }
  const saveRef = useRef(save);
  saveRef.current = save;

  const saveNow = useCallback(() => {
    running.current = saveRef.current();
    return running.current;
  }, []);

  useEffect(() => {
    if (!hasDraft || isFinal || paused || !payloadKey) return;
    const t = setTimeout(saveNow, SAVE_AFTER_MS);
    return () => clearTimeout(t);
  }, [payloadKey, hasDraft, isFinal, paused, saveNow]);

  return {
    /** What locking sends too, so both always agree. */
    payload,
    status: (state === "saving" || (hasDraft && state !== "error") ? "saving" : state) as
      | "idle"
      | "saving"
      | "saved"
      | "error",
    saveNow,
    /** Waits for a save that is on its way, so it can't land after the lock. */
    settle: () => running.current ?? Promise.resolve(),
  };
}
