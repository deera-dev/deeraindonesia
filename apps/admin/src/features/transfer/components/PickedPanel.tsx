import { Button } from "@deera/shared/components/aurum";
import type { ReactNode } from "react";
import type { TransferFormState } from "../useTransferForm";
import TransferContents from "./TransferContents";

/** What is picked so far, beside the products on a wide screen, with the button that saves it. */
export default function PickedPanel({
  form,
  onPick,
  alerts,
}: {
  form: Pick<TransferFormState, "items" | "totalQty" | "submit" | "canSave" | "saving" | "isEdit">;
  onPick: (kode: string) => void;
  alerts: ReactNode;
}) {
  const { items, totalQty } = form;
  const kodeCount = new Set(items.map((i) => i.kode)).size;
  return (
    <aside
      aria-label="Isi transfer"
      className="w-[340px] 2xl:w-[440px] shrink-0 flex flex-col border-l border-aurum-border bg-aurum-surface"
    >
      <h3 className="shrink-0 px-4 pt-4 pb-2 font-body text-base font-extrabold">Isi transfer</h3>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4">
        {items.length > 0 ? (
          <TransferContents items={items} onPick={onPick} />
        ) : (
          <p className="py-10 text-center font-body text-sm text-aurum-text-muted">
            Belum ada barang.
          </p>
        )}
      </div>
      {alerts}
      <div className="shrink-0 flex items-center gap-3 px-4 py-3 border-t border-aurum-border font-body">
        <p role="status" className="flex-1 min-w-0">
          <span className="block text-sm font-semibold text-aurum-text-muted">
            {kodeCount > 0 ? `${kodeCount} kode` : "Belum ada barang"}
          </span>
          {kodeCount > 0 && (
            <span className="block text-xl font-extrabold leading-tight tabular-nums">
              {totalQty} pcs
            </span>
          )}
        </p>
        <Button
          variant="highlight"
          onClick={form.submit}
          disabled={!form.canSave}
          loading={form.saving}
        >
          {form.isEdit ? "Perbarui" : "Buat Surat Jalan"}
        </Button>
      </div>
    </aside>
  );
}
