import { NumberField, PhotoThumb, TableItem } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { Fragment, type ReactNode } from "react";
import { type BukuLine, colorLabel, lineLabel, selisihCls, sumLines } from "../utils";

const HEADS = ["Target", "Terjual", "Dikirim", "Reject", "Stok", "Warna beda", "Selisih"];
const cellCls = "px-3 py-1.5 last:pr-4 text-right font-semibold leading-snug";

const countBeda = (lines: BukuLine[]) => lines.filter((l) => l.selisih !== 0).length;

/** The seven number cells, the same for a product, a size and a color. */
function Numbers({
  line,
  target,
  beda,
  selisih,
}: {
  line: Pick<BukuLine, "target" | "terjual" | "dikirim" | "reject" | "stok" | "selisih">;
  target?: ReactNode;
  beda?: number;
  selisih?: ReactNode;
}) {
  return (
    <>
      <td className={cellCls}>{target ?? line.target}</td>
      <td className={cellCls}>{line.terjual}</td>
      <td className={cellCls}>{line.dikirim}</td>
      <td className={cellCls}>{line.reject || ""}</td>
      <td className={cellCls}>{line.stok}</td>
      <td className={cellCls}>{beda || ""}</td>
      <td className={`${cellCls} font-extrabold`}>
        <span className={selisihCls(line.selisih)}>{selisih ?? lineLabel(line)}</span>
      </td>
    </>
  );
}

/** Target against stock for every product. A click opens its colors in the same columns. */
export default function BukuTable({
  items,
  expanded,
  onToggle,
  onChangeExpected,
}: {
  items: { product: Pick<Product, "kode" | "image">; lines: BukuLine[] }[];
  expanded: Record<string, boolean>;
  onToggle: (kode: string) => void;
  onChangeExpected: (kode: string, size: string, warna: string, val: string) => void;
}) {
  return (
    <div className="aurum-table rounded-[22px] bg-aurum-surface">
      <table className="w-full border-collapse font-body text-[15px] tabular-nums text-aurum-text">
        <caption className="sr-only">Target produksi dan stok</caption>
        <thead>
          <tr className="text-[13px] font-bold text-aurum-text-muted">
            <th scope="col" className="h-10 w-full px-4 text-left font-bold">
              Kode
            </th>
            {HEADS.map((h) => (
              <th
                key={h}
                scope="col"
                className="h-10 px-3 last:pr-4 text-right font-bold whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        {items.map(({ product, lines }) => {
          const { kode } = product;
          const isOpen = !!expanded[kode];
          const total = sumLines(lines);
          const beda = countBeda(lines);
          const sizes = [...new Set(lines.map((l) => l.size))];
          return (
            <tbody key={kode}>
              <tr
                onClick={() => onToggle(kode)}
                className="cursor-pointer border-t border-aurum-border hover:bg-aurum-surface-raised/70"
              >
                <td className="h-14 px-4 py-1.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={`${isOpen ? "Tutup" : "Buka"} ${kode}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggle(kode);
                    }}
                    className="block w-full text-left"
                  >
                    <TableItem
                      photo={<PhotoThumb photo={product.image} tiny />}
                      note={lines.some((l) => l.changed) ? "diubah" : undefined}
                    >
                      <span className="whitespace-nowrap">{kode}</span>
                    </TableItem>
                  </button>
                </td>
                <Numbers
                  line={total}
                  beda={beda}
                  selisih={beda > 0 && total.selisih === 0 ? "0" : undefined}
                />
              </tr>
              {isOpen && lines.length === 0 && (
                <tr>
                  <td
                    colSpan={HEADS.length + 1}
                    className="px-4 pb-3 text-sm text-aurum-text-muted"
                  >
                    Tidak ada data stok untuk produk ini.
                  </td>
                </tr>
              )}
              {isOpen &&
                sizes.map((size) => {
                  const rows = lines.filter((l) => l.size === size);
                  return (
                    <Fragment key={size}>
                      <tr className="border-t border-aurum-border bg-aurum-surface-raised/60">
                        <th scope="row" className="px-4 py-1.5 text-left font-extrabold">
                          {size}
                        </th>
                        <Numbers line={sumLines(rows)} beda={countBeda(rows)} />
                      </tr>
                      {rows.map((l) => (
                        <tr key={l.key} className="border-t border-aurum-border">
                          <th scope="row" className="py-1.5 pl-[62px] pr-3 text-left font-semibold">
                            {colorLabel(l.warna)}
                          </th>
                          <Numbers
                            line={l}
                            target={
                              <NumberField
                                kind="integer"
                                min={0}
                                aria-label={`Target ${colorLabel(l.warna)} ${size}`}
                                value={l.target || ""}
                                placeholder="0"
                                onChange={(v) => onChangeExpected(l.kode, l.size, l.warna, v)}
                                className={`w-16 h-10 px-2 rounded-xl border bg-aurum-surface-raised text-right font-body text-[15px] font-bold tabular-nums text-aurum-text focus:outline-none focus:border-aurum-accent ${
                                  l.changed ? "border-aurum-warning" : "border-transparent"
                                }`}
                              />
                            }
                          />
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
