import {
  Button,
  ChoiceChips,
  fieldInputClass,
  fieldLabelClass,
  Modal,
  NumberField,
} from "@deera/shared/components/aurum";
import type { HppFilter } from "../schema";
import { SORT_OPTIONS } from "../utils";

export default function HPPFilterModal({
  draft,
  onChange,
  previewCount,
  onApply,
  onReset,
  onClose,
}: {
  draft: HppFilter;
  onChange: (patch: Partial<HppFilter>) => void;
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
            Lihat {previewCount} HPP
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
        <div role="group" aria-label="HPP per baju">
          <p className={fieldLabelClass}>HPP per baju</p>
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              kind="money"
              placeholder="Dari"
              aria-label="HPP per baju, dari"
              value={draft.hppMin}
              onChange={(hppMin) => onChange({ hppMin })}
              className={fieldInputClass}
            />
            <NumberField
              kind="money"
              placeholder="Sampai"
              aria-label="HPP per baju, sampai"
              value={draft.hppMax}
              onChange={(hppMax) => onChange({ hppMax })}
              className={fieldInputClass}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
