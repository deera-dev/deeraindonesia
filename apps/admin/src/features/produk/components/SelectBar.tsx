import { Button, StickyActions } from "@deera/shared/components/aurum";
import type { SelectMode } from "../useSelectMode";

export default function SelectBar({ select }: { select: SelectMode }) {
  const { count, busy, sending, exporting, progress, exportKode } = select;
  return (
    <>
      <StickyActions
        summary={
          exporting
            ? `Memproses ${progress.current}/${progress.total}`
            : count > 0
              ? "Dipilih"
              : "Tap fotonya"
        }
        total={exporting ? (exportKode ?? "…") : count > 0 ? `${count} produk` : undefined}
      >
        <Button
          variant="outline"
          disabled={count === 0 || busy}
          loading={exporting}
          onClick={select.download}
        >
          Unduh
        </Button>
        <Button
          variant="highlight"
          disabled={count === 0 || busy}
          loading={sending}
          onClick={select.share}
        >
          Bagikan
        </Button>
      </StickyActions>
      {select.stage}
    </>
  );
}
