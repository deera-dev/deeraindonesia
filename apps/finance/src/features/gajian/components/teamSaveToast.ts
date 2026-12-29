import { toast } from "@deera/shared/features/toast/hooks";
import { errorText } from "../../../shared/lib/errors";

/** Says who is in and who is not, so a half-saved list is never a surprise. */
export function reportSaved({
  saved,
  failed,
}: {
  saved: string[];
  failed: { nama: string; error: unknown }[];
}) {
  if (saved.length > 0) toast.success(`${saved.length} orang masuk gajian.`);
  const first = failed[0];
  if (first) {
    toast.error(
      errorText(`${failed.map((f) => f.nama).join(", ")} belum masuk gajian.`, first.error),
    );
  }
}
