import { Fold } from "@deera/shared/components/aurum";
import { type ComponentProps, useEffect, useState } from "react";
import { fmtRp } from "../../../shared/lib/format";
import { type RingkasanValues, useAutosaveTambahan } from "../hooks";
import { sumTambahan } from "../utils";
import TambahanPanel from "./TambahanPanel";

function Body({ onShow, ...panel }: ComponentProps<typeof TambahanPanel> & { onShow: () => void }) {
  useEffect(() => onShow(), [onShow]);
  return <TambahanPanel {...panel} inCard />;
}

/** Gas, ATK and other extras on the first page of a week, closed until someone needs them. */
export default function WeekExtras({ gajianId, v }: { gajianId: string; v: RingkasanValues }) {
  // Typing left on this phone is only sent once its fields have been seen.
  const [seen, setSeen] = useState(false);
  const [show] = useState(() => () => setSeen(true));
  const autosave = useAutosaveTambahan(gajianId, v, !seen);
  const sum = sumTambahan(v.fullTambahan);
  return (
    <Fold title="Gas, ATK, dan tambahan" summary={sum === 0 ? "Belum ada" : fmtRp(sum)}>
      <Body v={v} autosave={autosave} onShow={show} />
    </Fold>
  );
}
