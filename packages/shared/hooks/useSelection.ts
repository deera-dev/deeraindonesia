import { useCallback, useMemo, useState } from "react";

export interface Selection {
  ids: string[];
  count: number;
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  /** Selects the given ids, or clears them when all are already selected. */
  toggleAll: (ids: string[]) => void;
  set: (ids: string[]) => void;
  clear: () => void;
}

export function useSelection(initial: string[] = []): Selection {
  const [ids, setIds] = useState<string[]>(initial);

  const toggle = useCallback(
    (id: string) =>
      setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [],
  );
  const toggleAll = useCallback(
    (all: string[]) =>
      setIds((prev) =>
        all.every((id) => prev.includes(id))
          ? prev.filter((id) => !all.includes(id))
          : [...new Set([...prev, ...all])],
      ),
    [],
  );
  const clear = useCallback(() => setIds([]), []);

  return useMemo(() => {
    const lookup = new Set(ids);
    return {
      ids,
      count: ids.length,
      has: (id: string) => lookup.has(id),
      toggle,
      toggleAll,
      set: setIds,
      clear,
    };
  }, [ids, toggle, toggleAll, clear]);
}
