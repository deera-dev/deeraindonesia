import { Button } from "@deera/shared/components/aurum";
import { useState } from "react";
import { useReuseTargets } from "../hooks";
import { ReuseSheet } from "./ReuseSheet";

/** On a finished set: gives its photos to another code too. */
export function ReuseForOtherCode({ setId }: { setId: string }) {
  const [open, setOpen] = useState(false);
  const { source } = useReuseTargets(setId);
  if (!source) return null;

  return (
    <>
      <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
        Pakai foto ini buat kode lain
      </Button>
      {open && <ReuseSheet setId={setId} onClose={() => setOpen(false)} />}
    </>
  );
}
