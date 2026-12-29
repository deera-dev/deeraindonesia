import { Button, NumberField } from "@deera/shared/components/aurum";
import { inputCls, labelCls } from "../../../shared/lib/format";
import type { PermakDraft } from "../jahitDraft";
import { newPermak } from "../utils";

interface PermakListProps {
  permaks: PermakDraft[];
  onChange: (next: PermakDraft[]) => void;
}

export default function PermakList({ permaks, onChange }: PermakListProps) {
  const set = (i: number, k: "keterangan" | "jumlah" | "upah", v: string) =>
    onChange(permaks.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));

  return (
    <section className="space-y-3">
      {permaks.length > 0 && <h3 className={labelCls}>Permak</h3>}
      {permaks.map((it, i) => (
        <div key={i} className="space-y-3 border-t border-aurum-border pt-3">
          <input
            type="text"
            aria-label="Keterangan permak"
            value={it.keterangan}
            onChange={(e) => set(i, "keterangan", e.target.value)}
            placeholder={it._o?.keterangan || "Permak apa?"}
            className={inputCls}
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1.5">
              <span className={labelCls}>Jumlah</span>
              <NumberField
                kind="integer"
                min={0}
                value={it.jumlah}
                onChange={(v) => set(i, "jumlah", v)}
                placeholder={it._o?.jumlah != null ? String(it._o.jumlah) : "0"}
                className={inputCls}
              />
            </label>
            <label className="space-y-1.5">
              <span className={labelCls}>Upah per item</span>
              <NumberField
                kind="money"
                min={0}
                value={it.upah}
                onChange={(v) => set(i, "upah", v)}
                placeholder={it._o?.upah != null ? String(it._o.upah) : "0"}
                className={inputCls}
              />
            </label>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-aurum-danger"
            onClick={() => onChange(permaks.filter((_, idx) => idx !== i))}
          >
            Hapus permak
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...permaks, newPermak()])}>
        + Permak
      </Button>
    </section>
  );
}
