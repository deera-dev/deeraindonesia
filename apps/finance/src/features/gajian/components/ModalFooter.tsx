import { Button } from "@deera/shared/components/aurum";
import type { FormEvent } from "react";
import { fmtRp } from "../../../shared/lib/format";

export function wantsNext(e: FormEvent): boolean {
  const submitter = (e.nativeEvent as SubmitEvent).submitter;
  return submitter?.getAttribute("data-next") === "1";
}

export function ModalFooter({
  formId,
  onCancel,
  saving,
  saveLabel = "Simpan",
  withNext = false,
  total,
}: {
  formId: string;
  onCancel: () => void;
  saving: boolean;
  saveLabel?: string;
  withNext?: boolean;
  /** Pay in this form, always in view above the buttons. */
  total?: number;
}) {
  return (
    <div className="w-full space-y-2">
      {total !== undefined && (
        <p role="status" className="flex items-baseline justify-between gap-3 font-body">
          <span className="text-sm font-semibold text-aurum-text-muted">Total upah</span>
          <span className="text-[19px] font-extrabold tabular-nums text-aurum-text">
            {fmtRp(total)}
          </span>
        </p>
      )}
      <div className="flex gap-2">
        {withNext ? (
          <Button
            type="submit"
            form={formId}
            variant="outline"
            className="flex-1"
            data-next="1"
            disabled={saving}
          >
            Simpan & Lanjut
          </Button>
        ) : (
          <Button variant="outline" className="flex-1" onClick={onCancel} disabled={saving}>
            Batal
          </Button>
        )}
        <Button type="submit" form={formId} variant="highlight" className="flex-1" loading={saving}>
          {saving ? "Menyimpan..." : saveLabel}
        </Button>
      </div>
    </div>
  );
}
