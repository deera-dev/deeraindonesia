import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { BukuPotonganData, LocKey, StokWarnaRow } from "../schema";
import {
  bukuCompare,
  type DueItem,
  dueLabel,
  pendingWarnaPcs,
  productLocTotal,
  signed,
} from "../utils";

export default function CountRow({
  product,
  rows,
  loc,
  buku,
  due,
  unchecked = 0,
  done,
  busy,
  onOpen,
  onMatch,
}: {
  product: { kode: string; image?: string | null };
  rows: StokWarnaRow[];
  loc: string;
  buku: BukuPotonganData;
  due?: DueItem;
  unchecked?: number;
  done: boolean;
  busy: boolean;
  onOpen: () => void;
  /** Left out where a one-tap confirm makes no sense. */
  onMatch?: () => void;
}) {
  const uncolored = pendingWarnaPcs(rows, loc as LocKey);
  const book = bukuCompare(buku, product.kode, rows);
  return (
    <PhotoRow
      photo={product.image ?? null}
      title={product.kode}
      onOpen={onOpen}
      openLabel={`Isi jumlah ${product.kode}`}
      action={
        done ? (
          <span className="px-2 font-body text-sm font-bold text-aurum-success">✓ Sudah</span>
        ) : onMatch ? (
          <Button
            size="sm"
            variant="outline"
            loading={busy}
            onClick={onMatch}
            aria-label={`${product.kode} cocok`}
          >
            Cocok
          </Button>
        ) : undefined
      }
    >
      <RowMeta>
        <strong className="font-extrabold text-aurum-text">{productLocTotal(rows, loc)} pcs</strong>{" "}
        di catatan
      </RowMeta>
      {book && book.selisih !== 0 && (
        <RowMeta tone="warning">
          Buku {book.seharusnya}, beda {signed(book.selisih)}
        </RowMeta>
      )}
      {unchecked > 0 && <RowMeta>{unchecked} pcs produksi baru belum dicek</RowMeta>}
      {uncolored > 0 && <RowMeta tone="danger">{uncolored} pcs belum ada warna</RowMeta>}
      {due && <RowMeta tone="warning">{dueLabel(due)}</RowMeta>}
      <span className="block font-body text-sm font-bold text-aurum-text underline underline-offset-4">
        Isi jumlah
      </span>
    </PhotoRow>
  );
}
