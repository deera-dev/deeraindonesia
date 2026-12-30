import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { useState } from "react";
import { useReuseSources } from "../hooks";
import { ReuseSheet } from "./ReuseSheet";

/** On Generate: this code can take the photos of a code that is already done, for free. */
export function ReuseCard({ kode }: { kode: string }) {
  const [open, setOpen] = useState(false);
  const { target, sources, ready } = useReuseSources(kode);
  if (!ready || !target || sources.length === 0) return null;
  const twins = sources.filter((s) => s.twin);
  const [twin] = twins;

  return (
    <>
      {twin ? (
        <PhotoRow
          photo={twin.image}
          title={
            <>
              Modelnya sama kayak <span className="whitespace-nowrap">{twin.kode}?</span>
            </>
          }
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              Pakai
            </Button>
          }
        >
          <RowMeta>Pakai fotonya aja, gratis</RowMeta>
        </PhotoRow>
      ) : (
        <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
          Pakai foto dari kode lain
        </Button>
      )}
      {open && (
        <ReuseSheet
          kode={kode}
          start={twins.length === 1 && twin ? { source: twin, target } : undefined}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
