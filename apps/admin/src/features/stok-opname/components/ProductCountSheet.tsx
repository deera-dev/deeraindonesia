import { Button, Modal } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useEffect, useRef, useState } from "react";
import type { BukuPotonganData, ChangedMap, LocKey, OverflowPlan, StokWarnaRow } from "../schema";
import {
  buildChanged,
  bukuCompare,
  computeSizeCount,
  dikerjakanKey,
  LOCS,
  SIZE_ORDER,
  signed,
} from "../utils";
import OverflowInfo from "./OverflowInfo";
import PhotoLink from "./PhotoLink";
import SizeCountSection from "./SizeCountSection";

const sideBySide = "grid grid-cols-2 gap-x-8 items-start";
const wideFooter = "flex justify-end gap-2 [&>*]:flex-none [&>*]:min-w-[180px]";

export default function ProductCountSheet({
  product,
  rows,
  loc,
  dikerjakanMap = {},
  buku,
  onClose,
  onSubmit,
  onPreviewOverflow,
  hasNext,
}: {
  product: Pick<Product, "kode" | "image">;
  rows: StokWarnaRow[];
  loc: LocKey;
  dikerjakanMap?: Record<string, number>;
  buku?: BukuPotonganData;
  onClose: () => void;
  onSubmit: (payload: { changed: ChangedMap; selisih: number; next: boolean }) => Promise<void>;
  onPreviewOverflow?: (changed: ChangedMap) => Promise<OverflowPlan | null | undefined>;
  hasNext?: boolean;
}) {
  useBackButtonClose(true, () => tryClose());
  const [entries, setEntries] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [overflowPlan, setOverflowPlan] = useState<OverflowPlan | null>(null);

  const locLabel = LOCS.find((l) => l.key === loc)?.label ?? loc;
  const sizes = [...new Set(rows.map((r) => r.size))].sort(
    (a, b) => (SIZE_ORDER[a] ?? 99) - (SIZE_ORDER[b] ?? 99),
  );
  /** Several sizes stand side by side; the colors of a single size fill two columns. */
  const twoColumns = useWideScreen(TABLE_WIDTH) && (sizes.length > 1 || rows.length > 6);
  const bySize = (size: string) => rows.filter((r) => r.size === size);
  const results = sizes.map((size) =>
    computeSizeCount({
      kode: product.kode,
      size,
      sizeRows: bySize(size),
      loc,
      entries,
      totalRaw: totals[size] ?? "",
    }),
  );
  const changes = results.flatMap((r) => r.changes);
  const selisih = changes.reduce((s, c) => s + (c.next - c.old), 0);
  const dirty =
    Object.values(entries).some((v) => v !== "") || Object.values(totals).some((v) => v !== "");
  const anyOver = results.some((r) => r.over);
  const cmp = bukuCompare(buku, product.kode, rows, selisih);

  const changesKey = JSON.stringify(changes.map((c) => [c.row.id, c.next]));
  useEffect(() => {
    let cancelled = false;
    if (!onPreviewOverflow || changes.length === 0 || anyOver) {
      setOverflowPlan(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      onPreviewOverflow(buildChanged(changes, loc))
        .then((plan) => !cancelled && setOverflowPlan(plan?.overflow ? plan : null))
        .catch(() => !cancelled && setOverflowPlan(null));
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changesKey, loc, anyOver]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (e.key !== "Enter" || target.tagName !== "INPUT" || !bodyRef.current) return;
    e.preventDefault();
    const inputs = [...bodyRef.current.querySelectorAll<HTMLInputElement>("[data-number-field]")];
    inputs[inputs.indexOf(target as HTMLInputElement) + 1]?.focus();
  }

  function tryClose() {
    if (dirty && !confirmClose) setConfirmClose(true);
    else onClose();
  }

  async function submit(next: boolean) {
    setSaving(true);
    try {
      await onSubmit({ changed: buildChanged(changes, loc), selisih, next });
    } finally {
      setSaving(false);
    }
  }

  const footer = confirmClose ? (
    <div className="w-full space-y-2">
      <p role="alert" className="text-sm font-bold text-aurum-warning text-center">
        Hitungan di layar ini belum disimpan.
      </p>
      <div className="flex gap-2">
        <Button variant="danger" className="flex-1" onClick={onClose}>
          Tutup tanpa simpan
        </Button>
        <Button className="flex-1" onClick={() => setConfirmClose(false)}>
          Lanjut hitung
        </Button>
      </div>
    </div>
  ) : (
    <div className="w-full space-y-2 font-body text-sm font-semibold">
      {changes.length > 0 && (
        <p className="text-aurum-text text-center">
          Stok {locLabel} berubah: <b className="font-extrabold">{signed(selisih)} pcs</b>
        </p>
      )}
      {overflowPlan && <OverflowInfo plan={overflowPlan} />}
      {changes.length > 0 && cmp && (
        <p
          data-testid="buku-compare"
          className={`text-center px-3 py-1.5 rounded-2xl ${
            cmp.selisih === 0
              ? "text-aurum-success bg-aurum-success-soft"
              : "text-aurum-warning bg-aurum-warning-soft"
          }`}
        >
          {cmp.selisih === 0
            ? `✓ Cocok dengan buku potongan: total semua lokasi ${cmp.stok} pcs`
            : `Total semua lokasi jadi ${cmp.stok} pcs, buku potongan ${cmp.seharusnya} pcs, ${cmp.selisih > 0 ? "lebih" : "kurang"} ${Math.abs(cmp.selisih)}. Cek lokasi lain yang belum dihitung.`}
        </p>
      )}
      <div className={twoColumns ? wideFooter : "flex gap-2"}>
        <Button
          variant={hasNext ? "outline" : "highlight"}
          className="flex-1"
          onClick={() => submit(false)}
          loading={saving}
          disabled={anyOver}
        >
          Simpan
        </Button>
        {hasNext && (
          <Button
            variant="highlight"
            className="flex-[1.4]"
            onClick={() => submit(true)}
            disabled={saving || anyOver}
          >
            Simpan & Lanjut
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      open
      size={twoColumns ? "wide" : "default"}
      compact
      photo={product.image ?? null}
      title={product.kode}
      subtitle={locLabel}
      onClose={tryClose}
      footer={footer}
    >
      <div ref={bodyRef} onKeyDown={handleKeyDown}>
        <PhotoLink image={product.image} kode={product.kode} />
        {sizes.length === 0 ? (
          <p className="py-6 font-body text-sm text-aurum-text-muted">
            Belum ada data stok untuk produk ini.
          </p>
        ) : (
          <div className={twoColumns && sizes.length > 1 ? sideBySide : undefined}>
            {sizes.map((size) => (
              <SizeCountSection
                key={size}
                kode={product.kode}
                size={size}
                sizeRows={bySize(size)}
                loc={loc}
                entries={entries}
                totalRaw={totals[size] ?? ""}
                dikerjakan={dikerjakanMap[dikerjakanKey(product.kode, size)] ?? 0}
                buku={buku}
                onEntry={(id, v) => setEntries((p) => ({ ...p, [String(id)]: v }))}
                onTotal={(sz, v) => setTotals((p) => ({ ...p, [sz]: v }))}
                twoColumns={twoColumns && sizes.length === 1}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
