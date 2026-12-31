import { Button, InfoTip, Modal, NumberField } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useEffect, useState } from "react";
import { warnaName } from "../../../shared/warna";
import type {
  ChangedMap,
  CheckedVariant,
  CheckStokSemuaResult,
  LocKey,
  OverItem,
  StokWarnaRow,
} from "../schema";
import type { FullStokRow, MissingAnswer } from "../utils";
import {
  blockingOver,
  buildAllLocChanged,
  changedToFullRows,
  checkedVariant,
  LOCS,
  newPieceCount,
  SIZE_ORDER,
  signed,
} from "../utils";
import MissingPieces from "./MissingPieces";
import PhotoLink from "./PhotoLink";

const LOC_SHORT: Record<string, string> = { tegalgubug: "Tegal" };
const grid = "grid grid-cols-[minmax(0,1fr)_repeat(4,54px)] gap-1.5 items-center";

/** One block per size. A single long size is cut in two, so a wide sheet shows every color. */
function countBlocks(sizes: string[], rows: StokWarnaRow[], wide: boolean) {
  const blocks = sizes.map((size) => ({
    key: size,
    size,
    rows: rows.filter((r) => r.size === size),
  }));
  const only = blocks[0];
  if (!wide || blocks.length !== 1 || !only || only.rows.length <= 6) return blocks;
  const half = Math.ceil(only.rows.length / 2);
  return [
    { ...only, rows: only.rows.slice(0, half) },
    { ...only, key: `${only.key}-2`, rows: only.rows.slice(half) },
  ];
}

export default function AllLocCountSheet({
  product,
  rows,
  unchecked = {},
  onClose,
  onSubmit,
  onCheck,
}: {
  product: Pick<Product, "kode" | "image">;
  rows: StokWarnaRow[];
  unchecked?: Record<string, number>;
  onClose: () => void;
  onSubmit: (payload: { changed: ChangedMap; checked: CheckedVariant[] }) => Promise<void>;
  onCheck?: (rows: FullStokRow[]) => Promise<CheckStokSemuaResult | null | undefined>;
}) {
  useBackButtonClose(true, onClose);
  const [entries, setEntries] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [missing, setMissing] = useState<MissingAnswer>(null);
  const [over, setOver] = useState<OverItem[]>([]);
  // `checkedKey` menandai perubahan terakhir yang sudah dapat hasil cek dari
  // server — selama belum sama dengan `key` saat ini, tombol Simpan ditahan
  // ("Memeriksa…") supaya peringatan "over" yang ditampilkan tidak basi dari
  // ketikan sebelumnya. Opname TIDAK PERNAH diblokir simpannya — produksi
  // adalah angka turunan, stok opname adalah kebenaran lapangan.
  const [checkedKey, setCheckedKey] = useState<string | null>(null);

  const sizes = [...new Set(rows.map((r) => r.size))].sort(
    (a, b) => (SIZE_ORDER[a] ?? 99) - (SIZE_ORDER[b] ?? 99),
  );
  const wide = useWideScreen(TABLE_WIDTH);
  const blocks = countBlocks(sizes, rows, wide);
  const twoColumns = wide && blocks.length > 1;
  const changed = buildAllLocChanged(entries, rows);
  const checked: CheckedVariant[] = [];
  let missingPcs = 0;
  for (const row of rows) {
    const values = changed[String(row.id)];
    const isNew = unchecked[String(row.id)];
    if (!isNew || values?.gudang === undefined) continue;
    const count = newPieceCount(row.gudang, values.gudang, isNew, missing);
    missingPcs += count.missing;
    if (count.missing === 0 || missing !== "sewing") checked.push(checkedVariant(row));
    if (count.next === row.gudang) delete values.gudang;
    else values.gudang = count.next;
    if (Object.keys(values).length === 0) delete changed[String(row.id)];
  }
  const changedCount = Object.keys(changed).length;
  const delta = Object.entries(changed).reduce<Record<string, number>>((acc, [id, vals]) => {
    const row = rows.find((r) => String(r.id) === id);
    for (const [loc, n] of Object.entries(vals)) {
      acc[loc] = (acc[loc] ?? 0) + ((n ?? 0) - (row?.[loc as LocKey] ?? 0));
    }
    return acc;
  }, {});
  const key = JSON.stringify(changed);
  const blocked = blockingOver(over, changed, rows);
  const checkPending = changedCount > 0 && !!onCheck && checkedKey !== key;

  useEffect(() => {
    let cancelled = false;
    if (changedCount === 0 || !onCheck) {
      setOver([]);
      setCheckedKey(key);
      return undefined;
    }
    onCheck(changedToFullRows(changed, rows))
      .then((r) => {
        if (cancelled) return;
        setOver(r?.over ?? []);
        setCheckedKey(key);
      })
      .catch(() => {
        if (cancelled) return;
        setOver([]);
        setCheckedKey(key);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  async function save() {
    setSaving(true);
    try {
      await onSubmit({ changed, checked });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      size={twoColumns ? "wide" : "default"}
      compact
      photo={product.image ?? null}
      title={product.kode}
      subtitle="Semua lokasi"
      onClose={onClose}
      footer={
        <div className="w-full space-y-2 font-body text-sm font-semibold">
          {changedCount > 0 && (
            <p className="text-aurum-text text-center" data-testid="all-summary">
              {LOCS.map((l) => `${l.label} ${signed(delta[l.key] ?? 0)}`).join(" · ")}
            </p>
          )}
          {missingPcs > 0 && (
            <MissingPieces pcs={missingPcs} answer={missing} onAnswer={setMissing} />
          )}
          {over.length > 0 && (
            <div
              data-testid="all-over"
              className="px-3 py-2 rounded-2xl bg-aurum-danger-soft text-aurum-danger"
            >
              {over.map((o) => (
                <p key={o.size}>
                  {o.size}: stok jadi {o.total_after} + terjual {o.sold} melebihi produksi{" "}
                  {o.produced} (lebih {o.excess}).
                </p>
              ))}
            </div>
          )}
          {blocked.length > 0 && (
            <p className="text-aurum-danger" data-testid="all-blocked">
              Perhatian: stok + terjual melebihi produksi tercatat. Tetap bisa disimpan, cek data
              produksi atau buku potongan.
            </p>
          )}
          <div className={twoColumns ? "flex justify-end gap-2" : "flex gap-2"}>
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <Button
              variant="highlight"
              className={twoColumns ? "min-w-[220px]" : "flex-1"}
              onClick={save}
              loading={saving}
              disabled={
                (changedCount === 0 && missingPcs === 0) ||
                (missingPcs > 0 && !missing) ||
                checkPending
              }
            >
              {checkPending && !saving ? "Memeriksa…" : "Simpan"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex items-center justify-between gap-2">
        <PhotoLink image={product.image} kode={product.kode} />
        <span className="inline-flex items-center gap-1 font-body text-sm font-semibold text-aurum-text-muted">
          Kosong = tidak diubah
          <InfoTip text="Untuk laporan jarak jauh lewat telepon atau WA dari lokasi lain, bukan hitung fisik langsung. Isi angka baru di lokasi yang berubah saja." />
        </span>
      </div>
      <div className={twoColumns ? "grid grid-cols-2 gap-x-8 items-start" : undefined}>
        {blocks.map(({ key, size, rows: list }) => (
          <section key={key} className="pb-3">
            <div
              className={`${grid} sticky top-0 z-10 min-h-9 bg-aurum-surface font-body text-[13px] font-bold text-aurum-text-muted`}
            >
              <h3 className="text-base font-extrabold text-aurum-text">{size}</h3>
              {LOCS.map((l) => (
                <span key={l.key} className="text-center">
                  {LOC_SHORT[l.key] ?? l.label}
                </span>
              ))}
            </div>
            {list.map((r) => (
              <div key={r.id} className={`${grid} py-0.5`}>
                <span className="font-body text-[15px] font-semibold leading-tight break-words">
                  {warnaName(r.warna)}
                </span>
                {LOCS.map((l) => (
                  <NumberField
                    kind="integer"
                    key={l.key}
                    min={0}
                    aria-label={`${r.warna}, ${size}, ${l.label}`}
                    placeholder={String(r[l.key as LocKey] ?? 0)}
                    value={entries[`${r.id}:${l.key}`] ?? ""}
                    onChange={(v) => setEntries((p) => ({ ...p, [`${r.id}:${l.key}`]: v }))}
                    className="w-full h-11 rounded-xl bg-aurum-surface-raised border border-transparent text-center font-body text-base font-bold tabular-nums text-aurum-text focus:outline-none focus:border-aurum-accent placeholder:text-aurum-text-muted"
                  />
                ))}
              </div>
            ))}
          </section>
        ))}
      </div>
      {sizes.length === 0 && (
        <p className="py-6 font-body text-sm text-aurum-text-muted">
          Belum ada data stok untuk produk ini.
        </p>
      )}
    </Modal>
  );
}
