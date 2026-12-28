import { useCallback, useEffect, useRef, useState } from "react";
import { useSaveWoDraftMutation } from "./queries";
import type { Sampel, ZonaCatatan, ZonaCrop, ZonaEntry } from "./schema";
import { useWoDraftStore } from "./store";
import { onlyMarked } from "./utils";

export type SaveState = "saved" | "saving" | "failed";

export const AUTOSAVE_MS = 900;

const EMPTY: ZonaEntry = { catatan: "", crop: null, motif: null, aktif: true };

export function useWorkOrder(sampel: Sampel) {
  const { mutateAsync } = useSaveWoDraftMutation();
  const keepLocal = useWoDraftStore((s) => s.saveDraft);
  const dropLocal = useWoDraftStore((s) => s.clearDraft);
  const [draft] = useState(() => useWoDraftStore.getState().drafts[sampel.id]);
  const [sizes, setSizesState] = useState<string[]>(draft?.sizes ?? sampel.wo_sizes ?? []);
  const [zona, setZonaState] = useState<ZonaCatatan>(() =>
    onlyMarked(draft?.zonaCatatan ?? sampel.wo_catatan_zona),
  );
  const [state, setState] = useState<SaveState>(draft ? "saving" : "saved");
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const latest = useRef({ sampel, sizes, zona });
  latest.current.sampel = sampel;
  const version = useRef(draft ? 1 : 0);
  const saved = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const save = useRef(mutateAsync);
  save.current = mutateAsync;

  const queue = useRef<Promise<boolean>>(Promise.resolve(true));

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (version.current === saved.current) return queue.current;
    const run = async () => {
      const v = version.current;
      if (v === saved.current) return true;
      const { sampel: s, sizes: sz, zona: z } = latest.current;
      try {
        await save.current({ sampel: s, sizes: sz, zonaCatatan: z });
        saved.current = v;
        if (v === version.current) {
          dropLocal(s.id);
          setState("saved");
          setSavedAt(new Date());
        }
        return true;
      } catch {
        if (v === version.current) setState("failed");
        return false;
      }
    };
    queue.current = queue.current.then(run);
    return queue.current;
  }, [dropLocal]);

  const change = useCallback(
    (next: { sizes?: string[]; zona?: ZonaCatatan }) => {
      if (next.sizes) {
        latest.current.sizes = next.sizes;
        setSizesState(next.sizes);
      }
      if (next.zona) {
        latest.current.zona = next.zona;
        setZonaState(next.zona);
      }
      version.current += 1;
      setState("saving");
      const { sampel: s, sizes: sz, zona: z } = latest.current;
      keepLocal(s.id, { sizes: sz, zonaCatatan: z });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
    },
    [flush, keepLocal],
  );

  useEffect(() => {
    void flush();
    return () => void flush();
  }, [flush]);

  const patchPart = (key: string, patch: Partial<ZonaEntry>) => {
    const zona = latest.current.zona;
    change({ zona: { ...zona, [key]: { ...EMPTY, ...zona[key], ...patch } } });
  };

  return {
    sizes,
    zona,
    state,
    savedAt,
    flush,
    setSizes: (next: string[]) => change({ sizes: next }),
    patchPart,
    markPart: (key: string, crop: ZonaCrop | null) => patchPart(key, crop ? { crop } : {}),
    setZona: (next: ZonaCatatan) => change({ zona: next }),
    removePart: (key: string) => {
      const { [key]: _removed, ...rest } = latest.current.zona;
      change({ zona: rest });
    },
  };
}
