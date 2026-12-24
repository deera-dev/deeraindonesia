import { useState } from "react";

export default function PriceEditor({
  harga,
  onSave,
  onCancel,
}: {
  harga: number;
  onSave: (harga: number) => void;
  onCancel: () => void;
}) {
  const [val, setVal] = useState(String(harga));

  function save() {
    const parsed = parseInt(val.replace(/\D/g, ""), 10);
    onSave(parsed > 0 ? parsed : harga);
  }

  return (
    <div className="flex items-center gap-2 mt-1">
      <span className="text-sm text-aurum-text flex-shrink-0">Rp</span>
      <input
        type="text"
        inputMode="numeric"
        value={val}
        onChange={(e) => setVal(e.target.value.replace(/\D/g, ""))}
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") onCancel();
        }}
        className="flex-1 min-w-0 border-2 border-aurum-accent bg-aurum-surface px-3 py-2 text-base text-aurum-text text-right focus:outline-none"
      />
      <button
        onClick={save}
        className="h-11 w-11 bg-aurum-accent text-aurum-on-accent text-xl font-bold flex-shrink-0 flex items-center justify-center"
        aria-label="Simpan harga"
      >
        ✓
      </button>
      <button
        onClick={onCancel}
        className="h-11 w-11 border-2 border-aurum-border text-xl text-aurum-text flex-shrink-0 flex items-center justify-center"
        aria-label="Batal"
      >
        ✕
      </button>
    </div>
  );
}
