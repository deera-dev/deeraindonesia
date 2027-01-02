import { DenseTable, NumberField, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { type BukuLine, colorLabel, lineLabel, selisihCls, sumLines } from "../utils";

const COLUMNS = [
  { key: "target", label: "Target" },
  { key: "terjual", label: "Jual" },
  { key: "dikirim", label: "Kirim" },
  { key: "reject", label: "Reject" },
  { key: "stok", label: "Stok" },
  { key: "selisih", label: "Selisih" },
];

export default function ProductBukuCard({
  product,
  lines,
  isOpen,
  onToggle,
  onChangeExpected,
}: {
  product: Pick<Product, "kode" | "image">;
  lines: BukuLine[];
  isOpen: boolean;
  onToggle: (kode: string) => void;
  onChangeExpected: (kode: string, size: string, warna: string, val: string) => void;
}) {
  const total = sumLines(lines);
  const beda = lines.filter((l) => l.selisih !== 0).length;
  const sizes = [...new Set(lines.map((l) => l.size))];

  return (
    <PhotoRow
      photo={product.image}
      title={product.kode}
      note={lines.some((l) => l.changed) ? "diubah" : undefined}
      aside={
        <span className={`text-xl ${total.selisih === 0 ? "" : selisihCls(total.selisih)}`}>
          {beda > 0 && total.selisih === 0 ? "0" : lineLabel(total)}
        </span>
      }
      onOpen={() => onToggle(product.kode)}
      openLabel={`${isOpen ? "Tutup" : "Buka"} ${product.kode}`}
      footer={
        isOpen && (
          <div className="pt-2 space-y-3">
            {lines.length === 0 && <RowMeta>Tidak ada data stok untuk produk ini.</RowMeta>}
            {sizes.map((size) => {
              const rows = lines.filter((l) => l.size === size);
              const sum = sumLines(rows);
              return (
                <section key={size}>
                  <h3 className="font-body text-sm font-extrabold text-aurum-text">{size}</h3>
                  <DenseTable
                    caption={`Target dan stok ${product.kode} ${size} per warna`}
                    firstLabel="Warna"
                    columns={COLUMNS.filter((c) => c.key !== "reject" || sum.reject > 0)}
                    rows={rows.map((l) => ({
                      key: l.key,
                      label: colorLabel(l.warna),
                      cells: {
                        terjual: l.terjual,
                        dikirim: l.dikirim,
                        reject: l.reject,
                        stok: l.stok,
                        target: (
                          <NumberField
                            kind="integer"
                            min={0}
                            aria-label={`Target ${colorLabel(l.warna)} ${size}`}
                            value={l.target || ""}
                            placeholder="0"
                            onChange={(v) => onChangeExpected(l.kode, l.size, l.warna, v)}
                            className={`w-14 h-11 px-1.5 rounded-xl border bg-aurum-surface-raised text-right font-body text-[15px] font-bold tabular-nums text-aurum-text focus:outline-none focus:border-aurum-accent ${
                              l.changed ? "border-aurum-warning" : "border-transparent"
                            }`}
                          />
                        ),
                        selisih: <span className={selisihCls(l.selisih)}>{lineLabel(l)}</span>,
                      },
                    }))}
                    total={{
                      key: "total",
                      label: "Total",
                      cells: {
                        ...sum,
                        selisih: <span className={selisihCls(sum.selisih)}>{lineLabel(sum)}</span>,
                      },
                    }}
                  />
                </section>
              );
            })}
          </div>
        )
      }
    >
      <RowMeta>
        Target {total.target} · Terjual {total.terjual} · Dikirim {total.dikirim}
        {total.reject > 0 && ` · Reject ${total.reject}`} · Stok {total.stok}
      </RowMeta>
      <RowMeta tone="strong">
        <span className="underline underline-offset-4">
          {isOpen ? "Tutup" : beda > 0 ? `${beda} warna beda` : "Lihat per warna"}
        </span>
      </RowMeta>
    </PhotoRow>
  );
}
