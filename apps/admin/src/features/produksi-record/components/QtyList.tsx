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
          <div key={entry._key} className="border border-skin-bdr-lt pb-3">
            <div className="flex items-center justify-between px-3 pt-3 pb-2">
              <p className="text-sm font-semibold text-skin-text">{kode || `Produk ${idx + 1}`}</p>
              {totalK > 0 && (
                <span className="text-xs text-skin-accent-text font-medium">{totalK} baju</span>
              )}
            </div>

            <div className="px-3 space-y-3">
              {activeV.map((v) => (
                <div key={v.size}>
                  <p className="text-xs font-semibold text-skin-text2 mb-2">{v.size}</p>
                  <div className="space-y-2">
                    {effWarna.map((w) => (
                      <div key={w} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 text-sm text-skin-text3">
                          {w === "_" ? "— (tanpa warna)" : w}
                        </span>
                        <input
                          type="number"
                          min="0"
                          className={inputCls}
                          placeholder="0"
                          value={entry.qtyMap[v.size]?.[w] ?? ""}
                          onChange={(e) => onSetQty(idx, v.size, w, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {entry.template === false && (
                <p className="text-[10px] text-amber-500 bg-amber-500/10 px-2 py-1.5 leading-snug">
                  Pemakaian bahan produk ini TIDAK akan tercatat di Stok Bahan sampai Template HPP
                  dibuat (menu Produksi HPP). Batch tetap bisa disimpan.
                </p>
              )}

              {entry.template && (
                <div className="bg-skin-card border border-skin-bdr p-3 space-y-2">
                  <p className="text-xs font-editorial tracking-[0.15em] uppercase text-skin-text3">
                    HPP & Bahan
                  </p>
                  <div className="flex justify-between text-sm">
                    <span className="text-skin-text3">HPP per baju</span>
                    <span className="font-bold text-skin-accent-text">
                      {fmtRp(entry.template.total_hpp)}
                    </span>
                  </div>
                  {(entry.template.bahan_items?.length ?? 0) > 0 && (
                    <div className="space-y-1 pt-1 border-t border-skin-bdr-lt">
                      {entry.template.bahan_items.some((b) => !(Number(b.qty_per_baju) > 0)) && (
                        <p className="text-[10px] text-amber-500 bg-amber-500/10 px-2 py-1">
                          ⚠ Ada bahan dengan qty/baju = 0. Simpan ulang Template HPP agar pemakaian
                          bahan tercatat.
                        </p>
                      )}
                      {entry.template.bahan_items.map((b, i) => (
                        <div key={`${b.nama_bahan}-${i}`} className="flex justify-between text-xs">
                          <span
                            className={`${!(Number(b.qty_per_baju) > 0) ? "text-amber-500" : "text-skin-text3"}`}
                          >
                            {b.nama_bahan}
                          </span>
                          <span className="text-skin-text2">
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
