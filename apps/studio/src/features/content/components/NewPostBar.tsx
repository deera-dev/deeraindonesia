import { Button, StickyActions } from "@deera/shared/components/aurum";

/** First the caption, then saving: nobody saves a caption they haven't seen. */
export function NewPostBar({
  missing,
  photoCount,
  hasCaption,
  generating,
  creating,
  onCaption,
  onSave,
}: {
  missing: string[];
  photoCount: number;
  hasCaption: boolean;
  generating: boolean;
  creating: boolean;
  onCaption: () => void;
  onSave: () => void;
}) {
  const busy = generating || creating;
  return (
    <StickyActions
      className="-mx-4 mt-4 sm:-mx-6 lg:mx-0 lg:rounded-t-[22px]"
      summary={
        missing.length > 0
          ? `Belum: ${missing.join(", ")}`
          : hasCaption
            ? "Cek dulu, terus simpan"
            : "Belum: caption"
      }
      total={photoCount > 0 ? `${photoCount} foto` : undefined}
    >
      {hasCaption ? (
        <Button
          variant="highlight"
          loading={creating}
          disabled={busy || missing.length > 0}
          onClick={onSave}
        >
          Simpan
        </Button>
      ) : (
        <Button
          variant="highlight"
          loading={generating}
          disabled={busy || photoCount === 0}
          onClick={onCaption}
        >
          Buat Caption
        </Button>
      )}
    </StickyActions>
  );
}
