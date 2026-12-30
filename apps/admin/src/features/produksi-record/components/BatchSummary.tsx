import { Button, DenseTable, Modal } from "@deera/shared/components/aurum";
import type { ProduksiBatch } from "../schema";
import { fmtDate, fmtRp, initWarnaList } from "../utils";

const headingCls = "mb-2 font-body text-base font-extrabold text-aurum-text";
const labelOf = (warna: string) => (warna === "_" ? "Tanpa warna" : warna);

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="font-semibold text-aurum-text-muted">{label}</dt>
      <dd className="text-right font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function QtyTable({ batch }: { batch: ProduksiBatch }) {
  const sizes = batch.sizes ?? [];
  const named = initWarnaList(sizes);
  const hasPlain = sizes.some((s) => (s.warna ?? []).some((w) => w.warna === "_"));
  const colors = hasPlain ? [...named, "_"] : named;
  const qty = (size: string | null, warna: string | null) =>
    sizes
      .filter((s) => size === null || s.size === size)
      .flatMap((s) => s.warna ?? [])
      .filter((w) => warna === null || w.warna === warna)
      .reduce((n, w) => n + (Number(w.qty) || 0), 0);
  const cells = (warna: string | null) => ({
    ...Object.fromEntries(sizes.map((s) => [s.size, qty(s.size, warna)])),
    total: qty(null, warna),
  });

  return (
    <DenseTable
      caption={`Jumlah potongan ${batch.kode_produk}`}
      firstLabel="Warna"
      columns={[
        ...sizes.map((s) => ({ key: s.size, label: s.size })),
        { key: "total", label: "Total" },
      ]}
      rows={colors.map((w) => ({ key: w, label: labelOf(w), cells: cells(w) }))}
      total={colors.length > 1 ? { key: "total", label: "Total", cells: cells(null) } : undefined}
    />
  );
}

/**
 * One batch beside the list on a laptop, to read only. The form opens on its own,
 * so a click on another row never throws away what was typed.
 */
export default function BatchSummary({
  batch,
  photo,
  onEdit,
  onClose,
}: {
  batch: ProduksiBatch;
  photo?: string | null;
  onEdit: () => void;
  onClose: () => void;
}) {
  const bahan = batch.bahan_dipakai ?? [];
  return (
    <Modal
      open
      dock
      compact
      closeOnBack
      title={batch.kode_produk}
      subtitle={`${batch.batch_no} · ${fmtDate(batch.tanggal_produksi)}`}
      photo={photo ?? null}
      onClose={onClose}
      footer={<Button onClick={onEdit}>Ubah jumlah</Button>}
    >
      <div className="space-y-5">
        <QtyTable batch={batch} />
        <dl className="space-y-1.5 font-body text-[15px]">
          {batch.hpp_per_item > 0 && <Line label="HPP" value={fmtRp(batch.hpp_per_item)} />}
          {Number(batch.upah_jahit) > 0 && (
            <Line label="Upah jahit" value={fmtRp(batch.upah_jahit)} />
          )}
          {batch.tukang_potong_nama && (
            <Line label="Tukang potong" value={batch.tukang_potong_nama} />
          )}
        </dl>
        {bahan.length > 0 && (
          <section aria-label="Bahan yang kepakai">
            <h3 className={headingCls}>Bahan yang kepakai</h3>
            <dl className="space-y-1.5 font-body text-[15px]">
              {bahan.map((b) => (
                <Line
                  key={`${b.nama_bahan}-${b.kode_bahan}`}
                  label={b.nama_bahan}
                  value={`${b.jumlah} ${b.satuan}`}
                />
              ))}
            </dl>
          </section>
        )}
        {batch.catatan && (
          <p className="font-body text-sm italic text-aurum-text-muted">{batch.catatan}</p>
        )}
      </div>
    </Modal>
  );
}
