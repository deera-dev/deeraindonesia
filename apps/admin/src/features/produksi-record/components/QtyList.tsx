import { NumberField } from "@deera/shared/components/aurum";
import { buildKode, type DraftEntry, entryTotalKain, fmtRp, inputCls } from "../utils";

interface QtyListProps {
  entries: DraftEntry[];
  onSetQty: (idx: number, size: string, warna: string, value: string) => void;
}

export default function QtyList({ entries, onSetQty }: QtyListProps) {
  return (
    <div className="space-y-5">
      {entries.map((entry, idx) => {
        const activeV = entry.variants.filter((v) => v.aktif);
        if (activeV.length === 0) return null;

        const kode = buildKode(entry.kodeAngka, entry.kodeBahan);
        const effWarna = entry.warnaList.length > 0 ? entry.warnaList : ["_"];
        const totalK = entryTotalKain(entry);

        return (
          <div key={entry._key} className="border border-aurum-border pb-3">
            <div className="flex items-center justify-between px-3 pt-3 pb-2">
              <p className="text-sm font-semibold text-aurum-text">{kode || `Produk ${idx + 1}`}</p>
              {totalK > 0 && (
                <span className="text-xs text-aurum-accent font-medium">{totalK} baju</span>
              )}
            </div>

            <div className="px-3 space-y-3">
              {activeV.map((v) => (
                <div key={v.size}>
                  <p className="text-xs font-semibold text-aurum-text mb-2">{v.size}</p>
                  <div className="space-y-2">
                    {effWarna.map((w) => (
                      <div key={w} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 text-sm text-aurum-text-muted">
                          {w === "_" ? "— (tanpa warna)" : w}
                        </span>
                        <NumberField
                          kind="integer"
                          min={0}
                          className={inputCls}
                          placeholder="0"
                          value={entry.qtyMap[v.size]?.[w] ?? ""}
                          onChange={(qty) => onSetQty(idx, v.size, w, qty)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {entry.template === false && (
                <p className="text-[10px] text-aurum-warning bg-aurum-warning/10 px-2 py-1.5 leading-snug">
                  Pemakaian bahan produk ini TIDAK akan tercatat di Stok Bahan sampai Template HPP
                  dibuat (menu Produksi HPP). Batch tetap bisa disimpan.
                </p>
              )}

              {entry.template && (
                <div className="bg-aurum-surface border border-transparent p-3 space-y-2">
                  <p className="text-xs font-body text-aurum-text-muted">HPP & Bahan</p>
                  <div className="flex justify-between text-sm">
                    <span className="text-aurum-text-muted">HPP per baju</span>
                    <span className="font-bold text-aurum-accent">
                      {fmtRp(entry.template.total_hpp)}
                    </span>
                  </div>
                  {(entry.template.bahan_items?.length ?? 0) > 0 && (
                    <div className="space-y-1 pt-1 border-t border-aurum-border">
                      {entry.template.bahan_items.some((b) => !(Number(b.qty_per_baju) > 0)) && (
                        <p className="text-[10px] text-aurum-warning bg-aurum-warning/10 px-2 py-1">
                          ⚠ Ada bahan dengan qty/baju = 0. Simpan ulang Template HPP agar pemakaian
                          bahan tercatat.
                        </p>
                      )}
                      {entry.template.bahan_items.map((b, i) => (
                        <div key={`${b.nama_bahan}-${i}`} className="flex justify-between text-xs">
                          <span
                            className={`${!(Number(b.qty_per_baju) > 0) ? "text-aurum-warning" : "text-aurum-text-muted"}`}
                          >
                            {b.nama_bahan}
                          </span>
                          <span className="text-aurum-text">
                            {totalK > 0
                              ? `${((Number(b.qty_per_baju) || 0) * totalK).toFixed(2)} ${b.satuan} total`
                              : `${b.qty_per_baju || 0} ${b.satuan}/baju`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
