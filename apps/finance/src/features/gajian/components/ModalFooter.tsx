import { Button } from "@deera/shared/components/aurum";
import type { FormEvent } from "react";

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
}: {
  formId: string;
  onCancel: () => void;
  saving: boolean;
  saveLabel?: string;
  withNext?: boolean;
}) {
  return (
    <>
      {withNext ? (
        <Button
          type="submit"
          form={formId}
          variant="outline"
          className="flex-1"
          data-next="1"
          disabled={saving}
        >
          Simpan & tambah lagi
        </Button>
      ) : (
        <Button variant="outline" className="flex-1" onClick={onCancel} disabled={saving}>
          Batal
        </Button>
      )}
      <Button type="submit" form={formId} className="flex-1" loading={saving}>
        {saving ? "Menyimpan..." : saveLabel}
      </Button>
    </>
  );
}
