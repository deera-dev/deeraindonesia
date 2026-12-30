import { useEffect, useRef } from "react";
import { type FieldPick, setFieldPicks } from "../lib/fieldPicks";

/** Offers choices above the text keyboard. Put the returned ref on the input. */
export function useFieldPicks<T extends HTMLElement = HTMLInputElement>(
  picks: (string | FieldPick)[],
) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!ref.current) return;
    setFieldPicks(
      ref.current,
      picks.map((p) => (typeof p === "string" ? { label: p } : p)),
    );
  });
  return ref;
}
