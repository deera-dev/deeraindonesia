import { Button } from "@deera/shared/components/aurum";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Input } from "./Field";

export function AddWarna({
  label,
  taken,
  disabled = false,
  onAdd,
}: {
  label: string;
  /** Colours that already have a row. */
  taken: string[];
  disabled?: boolean;
  onAdd: (warna: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [warna, setWarna] = useState("");
  const name = warna.trim().toUpperCase();
  const blocked = disabled || !name || taken.some((w) => w.trim().toUpperCase() === name);

  function add() {
    if (blocked) return;
    onAdd(warna);
    setWarna("");
    setOpen(false);
  }

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Warna lain
      </Button>
    );
  }
  return (
    <div className="flex max-w-sm gap-2 py-1.5">
      <Input
        aria-label={label}
        placeholder="Contoh: MAROON"
        autoFocus
        value={warna}
        onChange={(e) => setWarna(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
      />
      <Button variant="outline" disabled={blocked} onClick={add}>
        Tambah
      </Button>
    </div>
  );
}
