import type { Product } from "@deera/shared/features/products/schema";
import { rowKey, selisihCls, selisihLabel } from "../utils";

export interface BukuRow {
  kode: string;
  size: string;
  warna: string;
}

export default function ProductBukuCard({
  product,
  rows,
  isOpen,
  onToggle,
  changed,
  expectedMap,
  actualMap,
  soldMap = {},
  dikirimMap = {},
  onChangeExpected,
}: {
  product: Pick<Product, "kode" | "nama">;
  rows: BukuRow[];
  isOpen: boolean;
  onToggle: (kode: string) => void;
  changed: Record<string, number>;
  expectedMap: Record<string, number>;
  actualMap: Record<string, number>;
  soldMap?: Record<string, number>;
  dikirimMap?: Record<string, number>;
  onChangeExpected: (kode: string, size: string, warna: string, val: string) => void;
}) {
  function getExpected(kode: string, size: string, warna: string) {
    const k = rowKey(kode, size, warna);
    return changed[k] ?? expectedMap[k] ?? 0;
  }

  function getActual(kode: string, size: string, warna: string) {
    return actualMap[rowKey(kode, size, warna)] ?? 0;
  }

  function getSold(kode: string, size: string, warna: string) {
    return soldMap[rowKey(kode, size, warna)] ?? 0;
  }

  function getDikirim(kode: string, size: string, warna: string) {
    return dikirimMap[rowKey(kode, size, warna)] ?? 0;
  }

  let totalExpected = 0,
    totalActual = 0,
    totalSold = 0,
    totalDikirim = 0;
  for (const r of rows) {
    totalExpected += getExpected(r.kode, r.size, r.warna);
    totalActual += getActual(r.kode, r.size, r.warna);
    totalSold += getSold(r.kode, r.size, r.warna);
    totalDikirim += getDikirim(r.kode, r.size, r.warna);
  }
  const totalAccounted = totalActual + totalDikirim + totalSold;
  const totalSelisih = totalAccounted - totalExpected;
  const hasChanged = rows.some((r) => changed[rowKey(r.kode, r.size, r.warna)] !== undefined);

  return (
    <div className="bg-aurum-surface border border-transparent overflow-hidden">
      <button
        onClick={() => onToggle(product.kode)}
        className="w-full min-h-[72px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-aurum-bg transition"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-bold text-aurum-text whitespace-nowrap">
              {product.kode}
            </span>
            {hasChanged && (
              <span className="text-[10px] px-1.5 py-0.5 bg-aurum-warning/15 text-aurum-warning border border-aurum-warning/40 font-bold tracking-wide">
                diubah
              </span>
            )}
            {totalSelisih !== 0 && !hasChanged && (
              <span
                className={`text-[10px] px-1.5 py-0.5 border font-bold tracking-wide ${
                  totalSelisih > 0
                    ? "bg-aurum-warning/10 text-aurum-warning border-aurum-warning/30"
                    : "bg-aurum-danger/10 text-aurum-danger border-aurum-danger/30"
                }`}
              >
                {selisihLabel(totalSelisih)}
              </span>
            )}
          </div>
          <p className="text-xs text-aurum-text-muted break-words mt-0.5">{product.nama}</p>
          <p className="text-xs text-aurum-text-muted mt-1">
            Target {totalExpected} · Terjual {totalSold} · Dikirim {totalDikirim} · Stok{" "}
            {totalActual}
          </p>
        </div>
        <span className="flex-shrink-0 text-xs text-aurum-text-muted">{isOpen ? "▲" : "▼"}</span>
      </button>

      {isOpen && (
        <div className="border-t border-aurum-border divide-y divide-aurum-border">
          {rows.length === 0 ? (
            <p className="px-4 py-3 text-sm text-aurum-text-muted/70 italic">
              Tidak ada data stok untuk produk ini.
            </p>
          ) : (
            <>
              {rows.map((row) => {
                const exp = getExpected(row.kode, row.size, row.warna);
                const act = getActual(row.kode, row.size, row.warna);
                const sold = getSold(row.kode, row.size, row.warna);
                const dikirim = getDikirim(row.kode, row.size, row.warna);
                const accounted = act + dikirim + sold;
                const selisih = accounted - exp;
                const isRowChanged = changed[rowKey(row.kode, row.size, row.warna)] !== undefined;

                return (
                  <div
                    key={rowKey(row.kode, row.size, row.warna)}
                    className={`px-4 py-3 ${isRowChanged ? "bg-aurum-warning/10" : ""}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-aurum-text">{row.size}</span>
                        {row.warna && row.warna !== "_" && (
                          <span className="text-xs text-aurum-text-muted">{row.warna}</span>
                        )}
                        {isRowChanged && (
                          <span className="text-[10px] px-1 py-0.5 bg-aurum-warning/15 text-aurum-warning border border-aurum-warning/40 font-bold tracking-wide">
                            diubah
                          </span>
                        )}
                      </div>
                      <span className={`text-sm ${selisihCls(selisih)}`}>
                        {exp === 0 && accounted === 0 ? "—" : selisihLabel(selisih)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <div className="flex-1 min-w-[80px]">
                        <label className="text-[10px] text-aurum-text-muted tracking-wide block mb-1">
                          Target produksi
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={exp || ""}
                          placeholder="0"
                          onChange={(e) =>
                            onChangeExpected(row.kode, row.size, row.warna, e.target.value)
                          }
                          className={`w-full text-right py-1.5 px-2 text-sm border focus:outline-none focus:border-aurum-accent transition bg-aurum-surface text-aurum-text ${
                            isRowChanged ? "border-aurum-warning" : "border-aurum-border"
                          }`}
                        />
                      </div>
                      <div className="flex-1 min-w-[80px]">
                        <label className="text-[10px] text-aurum-text-muted tracking-wide block mb-1">
                          Terjual
                        </label>
                        <div
                          className={`py-1.5 px-2 text-sm text-right font-semibold bg-aurum-bg border border-aurum-border ${sold === 0 ? "text-aurum-text-muted/70" : "text-aurum-text"}`}
                        >
                          {sold}
                        </div>
                      </div>
                      <div className="flex-1 min-w-[80px]">
                        <label className="text-[10px] text-aurum-text-muted tracking-wide block mb-1">
                          Dikirim
                        </label>
                        <div
                          className={`py-1.5 px-2 text-sm text-right font-semibold bg-aurum-bg border border-aurum-border ${dikirim === 0 ? "text-aurum-text-muted/70" : "text-aurum-text"}`}
                        >
                          {dikirim}
                        </div>
                      </div>
                      <div className="flex-1 min-w-[80px]">
                        <label className="text-[10px] text-aurum-text-muted tracking-wide block mb-1">
                          Sisa Stok
                        </label>
                        <div
                          className={`py-1.5 px-2 text-sm text-right font-semibold bg-aurum-bg border border-aurum-border ${act === 0 ? "text-aurum-text-muted/70" : "text-aurum-text"}`}
                        >
                          {act}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="px-4 py-2.5 bg-aurum-bg flex items-center justify-between flex-wrap gap-y-1">
                <span className="text-xs font-bold text-aurum-text tracking-wide">
                  Total Produk
                </span>
                <div className="flex items-center gap-4 text-xs text-aurum-text-muted">
                  <span>
                    Target <span className="font-bold text-aurum-text">{totalExpected}</span>
                  </span>
                  <span>
                    Terjual <span className="font-bold text-aurum-text">{totalSold}</span>
                  </span>
                  <span>
                    Dikirim <span className="font-bold text-aurum-text">{totalDikirim}</span>
                  </span>
                  <span>
                    Stok <span className="font-bold text-aurum-text">{totalActual}</span>
                  </span>
                  <span className={`text-sm ${selisihCls(totalSelisih)}`}>
                    {totalExpected === 0 && totalAccounted === 0 ? "—" : selisihLabel(totalSelisih)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
