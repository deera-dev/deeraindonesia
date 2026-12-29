import {
  Button,
  ChoiceChips,
  Fold,
  fieldInputClass,
  fieldLabelClass,
  Modal,
  NumberField,
} from "@deera/shared/components/aurum";
import type { ReactNode } from "react";
import type { BatchFilter } from "../schema";
import { BAHAN_STATUS_OPTIONS, SORT_OPTIONS } from "../utils";

function Range({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className={fieldLabelClass}>{label}</p>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </div>
  );
}

const NUMBER_RANGES = [
  { label: "Jumlah potong", kind: "integer", min: "potongMin", max: "potongMax" },
  { label: "HPP per potong", kind: "money", min: "hppMin", max: "hppMax" },
  { label: "Upah jahit per potong", kind: "money", min: "upahJahitMin", max: "upahJahitMax" },
] as const;

export default function BatchFilterModal({
  draft,
  onChange,
  previewCount,
  onApply,
  onReset,
  onClose,
}: {
  draft: BatchFilter;
  onChange: (patch: Partial<BatchFilter>) => void;
  previewCount: number;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open
      compact
      closeOnBack
      title="Urutkan dan saring"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onReset}>
            Hapus semua
          </Button>
          <Button className="flex-1" onClick={onApply}>
            Lihat {previewCount} batch
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <ChoiceChips
          label="Urutkan"
          options={SORT_OPTIONS}
          value={[draft.sort]}
          onToggle={(sort) => onChange({ sort })}
        />
        <ChoiceChips
          label="Pemakaian bahan"
          options={BAHAN_STATUS_OPTIONS}
          value={[draft.bahanStatus]}
          onToggle={(bahanStatus) => onChange({ bahanStatus })}
        />
        <Range label="Tanggal potong">
          <input
            type="date"
            aria-label="Dari tanggal"
            value={draft.tanggalMin}
            onChange={(e) => onChange({ tanggalMin: e.target.value })}
            className={fieldInputClass}
          />
          <input
            type="date"
            aria-label="Sampai tanggal"
            value={draft.tanggalMax}
            onChange={(e) => onChange({ tanggalMax: e.target.value })}
            className={fieldInputClass}
          />
        </Range>
        <Fold title="Saring pakai angka">
          <div className="space-y-5">
            {NUMBER_RANGES.map((r) => (
              <Range key={r.min} label={r.label}>
                <NumberField
                  kind={r.kind}
                  placeholder="Dari"
                  aria-label={`${r.label}, dari`}
                  value={draft[r.min]}
                  onChange={(v) => onChange({ [r.min]: v })}
                  className={fieldInputClass}
                />
                <NumberField
                  kind={r.kind}
                  placeholder="Sampai"
                  aria-label={`${r.label}, sampai`}
                  value={draft[r.max]}
                  onChange={(v) => onChange({ [r.max]: v })}
                  className={fieldInputClass}
                />
              </Range>
            ))}
          </div>
        </Fold>
      </div>
    </Modal>
  );
}
