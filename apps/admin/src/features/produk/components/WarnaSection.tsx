import { Button, fieldInputClass, fieldLabelClass } from "@deera/shared/components/aurum";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { matchWords } from "@deera/shared/lib/suggest";
import { Check, Pencil, X } from "lucide-react";
import { useState } from "react";
import { useKnownWarna } from "../../../shared/hooks/useKnownWarna";
import { warnaName } from "../../../shared/warna";

const iconBtn =
  "w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full text-aurum-text-muted hover:text-aurum-text disabled:opacity-30";

export interface WarnaSectionProps {
  warna: string[];
  onAdd: (warna: string) => void;
  onRemove: (warna: string) => void;
  onRename?: (oldWarna: string, newWarna: string) => void;
  warnaHasStok: (warna: string) => boolean;
  saving: boolean;
}

export default function WarnaSection({
  warna,
  onAdd,
  onRemove,
  onRename = () => {},
  warnaHasStok,
  saving,
}: WarnaSectionProps) {
  const [warnaInput, setWarnaInput] = useState("");
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editError, setEditError] = useState("");

  const known = useKnownWarna().filter((w) => !warna.includes(w));
  const inputRef = useFieldPicks(
    matchWords(known, warnaInput).map((w) => ({
      label: w,
      onPick: () => {
        onAdd(w);
        setWarnaInput("");
      },
    })),
  );

  function doAdd() {
    const v = warnaInput.trim().toUpperCase();
    if (v && !warna.includes(v)) onAdd(v);
    setWarnaInput("");
  }

  function startRename(i: number, w: string) {
    setEditingIdx(i);
    setEditValue(w);
    setEditError("");
  }

  function cancelRename() {
    setEditingIdx(null);
    setEditValue("");
    setEditError("");
  }

  function commitRename(i: number) {
    const old = warna[i]!;
    const v = editValue.trim().toUpperCase();
    if (!v) {
      setEditError("Nama warna tidak boleh kosong");
      return;
    }
    if (v === old) {
      cancelRename();
      return;
    }
    const dup = warna.some((w, idx) => idx !== i && w === v);
    if (dup) {
      setEditError("Nama warna sudah dipakai warna lain di produk ini");
      return;
    }
    onRename(old, v);
    cancelRename();
  }

  return (
    <div>
      <span className={fieldLabelClass}>Warna dalam seri ({warna.length} warna)</span>

      {warna.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {warna.map((w, i) =>
            editingIdx === i ? (
              <span
                key={i}
                className="inline-flex items-center pl-4 rounded-full border-2 border-aurum-accent bg-aurum-surface"
              >
                <input
                  autoFocus
                  aria-label={`Nama baru ${warnaName(w)}`}
                  value={editValue}
                  onChange={(e) => {
                    setEditValue(e.target.value);
                    setEditError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitRename(i);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      cancelRename();
                    }
                  }}
                  className="w-28 bg-transparent font-body text-base text-aurum-text focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => commitRename(i)}
                  title="Simpan nama warna"
                  aria-label="Simpan nama warna"
                  className={iconBtn}
                >
                  <Check size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={cancelRename}
                  title="Batal ganti nama"
                  aria-label="Batal ganti nama"
                  className={iconBtn}
                >
                  <X size={18} aria-hidden />
                </button>
              </span>
            ) : (
              <span
                key={i}
                className="inline-flex items-center pl-4 rounded-full bg-aurum-surface-raised font-body text-[15px] font-bold text-aurum-text"
              >
                {warnaName(w)}
                <button
                  type="button"
                  onClick={() => startRename(i, w)}
                  disabled={saving}
                  title="Ganti nama warna"
                  aria-label={`Ganti nama ${warnaName(w)}`}
                  className={iconBtn}
                >
                  <Pencil size={16} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(w)}
                  disabled={saving || warnaHasStok(w)}
                  title={warnaHasStok(w) ? "Tidak bisa dihapus, masih ada stok" : "Hapus warna"}
                  aria-label={`Hapus ${warnaName(w)}`}
                  className={`${iconBtn} -ml-2`}
                >
                  <X size={16} aria-hidden />
                </button>
              </span>
            ),
          )}
        </div>
      )}
      {editingIdx !== null && editError && (
        <p role="alert" className="mb-2 font-body text-sm font-semibold text-aurum-danger">
          {editError}
        </p>
      )}

      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          aria-label="Warna baru"
          value={warnaInput}
          onChange={(e) => setWarnaInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              doAdd();
            }
          }}
          disabled={saving}
          placeholder="Hitam, Putih, Navy"
          className={fieldInputClass}
        />
        <Button
          variant="outline"
          disabled={saving || !warnaInput.trim() || warna.includes(warnaInput.trim())}
          onClick={doAdd}
        >
          Tambah
        </Button>
      </div>
    </div>
  );
}
