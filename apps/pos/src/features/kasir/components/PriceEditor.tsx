import {
  Button,
  fieldInputClass,
  NumberField,
  type QuickNumber,
} from "@deera/shared/components/aurum";
import { useState } from "react";

export default function PriceEditor({
  harga,
  quick,
  onSave,
  onCancel,
}: {
  harga: number;
  quick?: QuickNumber[];
  onSave: (harga: number) => void;
  onCancel: () => void;
}) {
  const [val, setVal] = useState(String(harga));

  function save() {
    const parsed = parseInt(val.replace(/\D/g, ""), 10);
    onSave(parsed > 0 ? parsed : harga);
  }

  return (
    <div className="flex items-center gap-2 pt-2">
      <NumberField
        kind="money"
        aria-label="Harga per pcs"
        value={val}
        onChange={setVal}
        quick={quick}
        autoFocus
        onDone={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") onCancel();
        }}
        className={`${fieldInputClass} flex-1 min-w-0 text-right font-bold tabular-nums`}
      />
      <Button size="sm" onClick={save} aria-label="Simpan harga">
        Simpan
      </Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>
        Batal
      </Button>
    </div>
  );
}
