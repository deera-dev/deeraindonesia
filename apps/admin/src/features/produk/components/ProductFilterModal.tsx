import {
  Button,
  ChipSelect,
  ChoiceChips,
  Fold,
  fieldInputClass,
  fieldLabelClass,
  Modal,
  NumberField,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { warnaName } from "../../../shared/warna";
import {
  FOTO_OPTIONS,
  LOKASI_OPTIONS,
  type Option,
  PASAR_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  STOK_OPTIONS,
} from "../filterOptions";
import type { ProductFilter } from "../store";

const SIZE_OPTIONS: Option[] = [
  { value: "", label: "Semua" },
  ...SIZE_PRESETS.map((p: { size: string }) => ({ value: p.size, label: p.size })),
];

export interface ProductFilterModalProps {
  draft: ProductFilter;
  onChange: (patch: Partial<ProductFilter>) => void;
  allWarna: string[];
  previewCount: number;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
}

export default function ProductFilterModal({
  draft,
  onChange,
  allWarna,
  previewCount,
  onApply,
  onReset,
  onClose,
}: ProductFilterModalProps) {
  const choice = (label: string, key: keyof ProductFilter, options: Option[]) => (
    <ChoiceChips
      label={label}
      options={options}
      value={[draft[key]]}
      onToggle={(v) => onChange({ [key]: v })}
    />
  );
  const range = (label: string, min: "hargaMin" | "hppMin", max: "hargaMax" | "hppMax") => (
    <div role="group" aria-label={label}>
      <span aria-hidden="true" className={fieldLabelClass}>
        {label}
      </span>
      <div className="grid grid-cols-2 gap-2">
        <NumberField
          kind="money"
          aria-label={`${label} paling rendah`}
          placeholder="Dari"
          value={draft[min]}
          onChange={(v) => onChange({ [min]: v })}
          className={fieldInputClass}
        />
        <NumberField
          kind="money"
          aria-label={`${label} paling tinggi`}
          placeholder="Sampai"
          value={draft[max]}
          onChange={(v) => onChange({ [max]: v })}
          className={fieldInputClass}
        />
      </div>
    </div>
  );
  const wide = useWideScreen(TABLE_WIDTH);
  const hasRange = !!(draft.hargaMin || draft.hargaMax || draft.hppMin || draft.hppMax);

  return (
    <Modal
      open
      size={wide ? "wide" : "default"}
      compact
      closeOnBack
      title="Filter Produk"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onReset}>
            Reset
          </Button>
          <Button className="flex-1 lg:flex-none lg:ml-auto lg:min-w-[220px]" onClick={onApply}>
            Lihat {previewCount} produk
          </Button>
        </>
      }
    >
      <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6 lg:gap-y-5">
        {choice("Urutkan", "sort", SORT_OPTIONS)}
        {choice("Ukuran", "size", SIZE_OPTIONS)}
        {allWarna.length > 0 && (
          <div className="lg:min-w-0">
            <span aria-hidden="true" className={fieldLabelClass}>
              Warna
            </span>
            <ChipSelect
              label="Warna"
              value={draft.warna}
              onChange={(warna) => onChange({ warna })}
              items={[
                { value: "", label: "Semua" },
                ...allWarna.map((w) => ({ value: w, label: warnaName(w) })),
              ]}
            />
          </div>
        )}
        {choice("Ada stok di", "lokasi", LOKASI_OPTIONS)}
        {choice("Status stok", "stokStatus", STOK_OPTIONS)}
        {choice("Belum pernah ke pasar", "belumKePasar", PASAR_OPTIONS)}
        {choice("Status produk", "statusProduk", STATUS_OPTIONS)}
        {choice("Foto", "foto", FOTO_OPTIONS)}
        <Fold title="Harga dan HPP" defaultOpen={wide || hasRange}>
          <div className="space-y-4">
            {range("Harga jual", "hargaMin", "hargaMax")}
            {range("HPP", "hppMin", "hppMax")}
          </div>
        </Fold>
      </div>
    </Modal>
  );
}
