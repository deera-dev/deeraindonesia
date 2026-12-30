import { useState } from "react";
import type { ProductInfo, SourceSet } from "../hooks";
import { CheckStep } from "./CheckStep";
import { PickSource } from "./PickSource";
import { PickTarget } from "./PickTarget";

export interface Pair {
  source: SourceSet;
  target: ProductInfo & { hasPhotos?: boolean };
}

type Props = { onClose: () => void; start?: Pair } & (
  | { kode: string; setId?: undefined }
  | { setId: string; kode?: undefined }
);

/** Two steps: choose the other code by its photo, then check the colours. */
export function ReuseSheet({ kode, setId, start, onClose }: Props) {
  const [pair, setPair] = useState<Pair | null>(start ?? null);
  if (pair) {
    return (
      <CheckStep
        key={`${pair.source.id}-${pair.target.kode}`}
        pair={pair}
        onBack={() => setPair(null)}
        onClose={onClose}
      />
    );
  }
  return kode ? (
    <PickSource kode={kode} onPick={setPair} onClose={onClose} />
  ) : (
    <PickTarget setId={setId as string} onPick={setPair} onClose={onClose} />
  );
}
