import { ChoiceChips, Modal } from "@deera/shared/components/aurum";
import { ListFilter } from "lucide-react";
import { useState } from "react";
import type { RiwayatCategory, RiwayatPreset } from "../schema";
import { CATEGORY_FILTERS, DATE_PRESETS } from "../utils";

export default function RiwayatFilters({
  preset,
  onPreset,
  category,
  onCategory,
}: {
  preset: RiwayatPreset;
  onPreset: (preset: RiwayatPreset) => void;
  category: RiwayatCategory;
  onCategory: (category: RiwayatCategory) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = category === "semua" ? null : CATEGORY_FILTERS.find((c) => c.value === category);

  return (
    <div className="px-4 pb-2 shrink-0 font-body">
      <div className="flex items-center gap-2">
        <div
          role="group"
          aria-label="Rentang waktu"
          className="flex-1 min-w-0 flex gap-1 p-1 rounded-full bg-aurum-surface"
        >
          {DATE_PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={preset === p.value}
              onClick={() => onPreset(p.value)}
              className={`flex-1 min-w-0 min-h-11 px-1 rounded-full text-sm font-bold whitespace-nowrap ${
                preset === p.value
                  ? "bg-aurum-accent text-aurum-on-accent"
                  : "text-aurum-text-muted hover:text-aurum-text"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Pilih jenis"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className={`shrink-0 w-11 h-11 flex items-center justify-center rounded-full ${
            active ? "bg-aurum-accent text-aurum-on-accent" : "bg-aurum-surface text-aurum-text"
          }`}
        >
          <ListFilter size={20} aria-hidden="true" />
        </button>
      </div>
      {active && (
        <button
          type="button"
          aria-label={`Hapus filter ${active.label}`}
          onClick={() => onCategory("semua")}
          className="mt-2 min-h-11 px-4 rounded-full bg-aurum-accent-soft text-sm font-bold text-aurum-accent"
        >
          {active.label} ×
        </button>
      )}
      <Modal open={open} compact closeOnBack title="Jenis perubahan" onClose={() => setOpen(false)}>
        <ChoiceChips
          label="Jenis perubahan"
          hideLabel
          options={CATEGORY_FILTERS}
          value={[category]}
          onToggle={(value) => {
            setOpen(false);
            onCategory(value);
          }}
        />
      </Modal>
    </div>
  );
}
