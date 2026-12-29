import { toast } from "@deera/shared/features/toast/hooks";
import { errorText } from "../../../shared/lib/errors";
import type { SkippedCards } from "../jahitTeamFresh";

/** Says who is in and who is not, so a half-saved list is never a surprise. */
export function reportSaved({
  saved,
  failed,
  skipped = [],
}: {
  saved: string[];
  failed: { nama: string; error: unknown }[];
  skipped?: SkippedCards[];
}) {
  if (saved.length > 0) toast.success(`${saved.length} orang masuk gajian.`);
  if (skipped.length > 0) {
    const cards = skipped.reduce((s, x) => s + x.cards, 0);
    toast.warn(
      `${cards} kartu dilewati karena sudah digaji atau berubah di tempat lain: ${skipped.map((x) => x.nama).join(", ")}.`,
    );
  }
  const first = failed[0];
  if (first) {
    toast.error(
      errorText(`${failed.map((f) => f.nama).join(", ")} belum masuk gajian.`, first.error),
    );
  }
}
