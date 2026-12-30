import { Button, EmptyState, Modal, PhotoGrid } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { Plus } from "lucide-react";
import { type ReactNode, useState } from "react";

/** Photos first; the form to add one opens from the + button. */
export function PresetSection({
  noun,
  summary,
  loading,
  empty,
  form,
  children,
}: {
  noun: string;
  summary: string;
  loading: boolean;
  empty: boolean;
  form: (close: () => void) => ReactNode;
  children: ReactNode;
}) {
  const wide = useWideScreen(TABLE_WIDTH);
  const [adding, setAdding] = useState(false);
  return (
    <section aria-label={noun}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-aurum-text-muted">
          {empty ? summary : `${summary}. Tap buat ubah.`}
        </p>
        <Button variant="highlight" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {noun}
        </Button>
      </div>
      {loading ? (
        <p className="text-sm text-aurum-text-muted">Memuat...</p>
      ) : empty ? (
        <EmptyState message={`Belum ada ${noun.toLowerCase()}.`} />
      ) : (
        <PhotoGrid columns={2}>{children}</PhotoGrid>
      )}
      <Modal
        open={adding}
        size={wide ? "wide" : "default"}
        compact
        closeOnBack
        title={`Tambah ${noun}`}
        onClose={() => setAdding(false)}
      >
        {form(() => setAdding(false))}
      </Modal>
    </section>
  );
}
