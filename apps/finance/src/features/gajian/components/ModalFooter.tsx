import { Button } from "@deera/shared/components/aurum";

export function ModalFooter({
  formId,
  onCancel,
  saving,
  saveLabel = "Simpan",
}: {
  formId: string;
  onCancel: () => void;
  saving: boolean;
  saveLabel?: string;
}) {
  return (
    <>
      <Button variant="outline" className="flex-1" onClick={onCancel} disabled={saving}>
        Batal
      </Button>
      <Button type="submit" form={formId} className="flex-1" loading={saving}>
        {saving ? "Menyimpan..." : saveLabel}
      </Button>
    </>
  );
}
