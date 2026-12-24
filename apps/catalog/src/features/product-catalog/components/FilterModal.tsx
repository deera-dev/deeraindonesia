import { Button, Modal } from "@deera/shared/components/aurum";
import type { ReactNode } from "react";
import type { Product } from "../../../shared/products/schema";
import { getFilterOptions } from "../utils";

interface ChipProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}

function Chip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        "px-3.5 py-2 font-body text-sm border transition " +
        (active
          ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
          : "border-aurum-border text-aurum-text-muted hover:border-aurum-border-strong hover:text-aurum-text")
      }
    >
      {children}
    </button>
  );
}

interface FilterModalProps {
  open: boolean;
  products: Product[] | null | undefined;
  bahan: string | null;
  ukuran: string | null;
  resultCount: number;
  onSetBahan: (bahan: string) => void;
  onSetUkuran: (ukuran: string) => void;
  onReset: () => void;
  onClose: () => void;
}

export default function FilterModal({
  open,
  products,
  bahan,
  ukuran,
  resultCount,
  onSetBahan,
  onSetUkuran,
  onReset,
  onClose,
}: FilterModalProps) {
  if (!open) return null;

  const { bahanList, ukuranList } = getFilterOptions(products);
  const hasActiveFilter = !!bahan || !!ukuran;

  return (
    <Modal
      open={open}
      title="Filter"
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <p className="font-body text-sm text-aurum-text-muted">{resultCount} produk cocok</p>
          <div className="flex items-center gap-2">
            {hasActiveFilter && (
              <Button variant="ghost" size="sm" onClick={onReset}>
                Reset
              </Button>
            )}
            <Button size="sm" onClick={onClose}>
              Terapkan
            </Button>
          </div>
        </div>
      }
    >
      {bahanList.length > 0 && (
        <div className="mb-8">
          <p className="font-body text-[11px] tracking-[0.25em] text-aurum-text-muted uppercase mb-3">
            Bahan
          </p>
          <div className="flex flex-wrap gap-2">
            {bahanList.map((b) => (
              <Chip key={b} active={bahan === b} onClick={() => onSetBahan(b)}>
                {b}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {ukuranList.length > 0 && (
        <div>
          <p className="font-body text-[11px] tracking-[0.25em] text-aurum-text-muted uppercase mb-3">
            Ukuran
          </p>
          <div className="flex flex-wrap gap-2">
            {ukuranList.map((u) => (
              <Chip key={u} active={ukuran === u} onClick={() => onSetUkuran(u)}>
                {u}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {bahanList.length === 0 && ukuranList.length === 0 && (
        <p className="font-body text-aurum-text-muted text-sm text-center py-8">
          Belum ada pilihan filter.
        </p>
      )}
    </Modal>
  );
}
