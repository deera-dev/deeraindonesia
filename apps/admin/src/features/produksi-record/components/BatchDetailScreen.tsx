import {
  Button,
  ChoiceChips,
  Fold,
  fieldInputClass,
  fieldLabelClass,
  GroupLabel,
  OverflowMenu,
} from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import { type ProductKode, useBatchEdit } from "../hooks";
import type { ProduksiBatch } from "../schema";
import { fmtDate, fmtRp } from "../utils";
import {
  BahanField,
  cardCls,
  NomorTanggalFields,
  TukangField,
  UpahField,
  WarnaField,
} from "./BatchFields";
import EntryCard from "./EntryCard";
import QtyGrid from "./QtyGrid";

export default function BatchDetailScreen({
  batch,
  onSaved,
  onDelete,
  onClose,
}: {
  batch: ProduksiBatch;
  onSaved: () => unknown;
  onDelete: (batch: ProduksiBatch) => void;
  onClose: () => void;
}) {
  const products = (useProducts().products ?? []) as unknown as ProductKode[];
  const edit = useBatchEdit({ initial: batch, products, onSaved });
  const { info, extra, kode, kodeParts } = edit;
  const [isAdding, setIsAdding] = useState(false);
  const total = edit.total + extra.total;
  const isWide = useWideScreen(TABLE_WIDTH);

  function addCode() {
    setIsAdding(true);
    extra.add();
  }

  return (
    <TaskScreen
      title={batch.kode_produk}
      note={[
        batch.batch_no,
        fmtDate(batch.tanggal_produksi),
        batch.hpp_per_item > 0 && `HPP ${fmtRp(batch.hpp_per_item)}`,
      ]
        .filter(Boolean)
        .join(" · ")}
      onBack={onClose}
      action={
        <OverflowMenu
          label={`Aksi lain untuk ${batch.kode_produk}`}
          items={[
            { key: "tambah", label: "Tambah kode ke batch ini", onClick: addCode },
            {
              key: "hapus",
              label: "Hapus batch dan produk",
              destructive: true,
              onClick: () => onDelete(batch),
            },
          ]}
        />
      }
      summary={batch.total_kain === total ? "Total potongan" : `Tadinya ${batch.total_kain} pcs`}
      total={`${total} pcs`}
      error={edit.error}
      footer={
        <Button variant="highlight" loading={edit.saving} onClick={() => void edit.save()}>
          Simpan {total} pcs
        </Button>
      }
    >
      <div className="max-w-5xl lg:max-w-none space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 2xl:grid-cols-3 lg:gap-4 lg:items-start">
        <div className="space-y-3">
          <section aria-label="Jumlah potongan" className={cardCls}>
            <QtyGrid
              sizes={edit.activeSizes}
              columns={edit.warna.columns}
              qty={edit.qtyMap}
              total={edit.total}
              onChange={edit.setQtyMap}
            />
            <ChoiceChips
              label="Ukuran"
              options={edit.variants.map((v) => ({ value: v.size, label: v.size }))}
              value={edit.activeSizes}
              onToggle={edit.toggleSize}
            />
            <WarnaField warna={edit.warna} label="Warna" />
          </section>
        </div>

        <div className="space-y-3 2xl:col-span-2 2xl:space-y-0 2xl:grid 2xl:grid-cols-2 2xl:gap-4 2xl:items-start">
          <section aria-label="Tukang dan upah" className={cardCls}>
            <TukangField info={info} />
            <UpahField value={edit.upah} onChange={edit.setUpah} />
          </section>
          <Fold
            title="Kode, nomor, tanggal"
            defaultOpen={isWide}
            summary={kode === batch.kode_produk ? kode : `${kode}, diganti`}
          >
            <div className="space-y-4">
              <div>
                <p className={fieldLabelClass}>Kode produk</p>
                <div className="flex items-center gap-2 font-body font-bold">
                  <span>D</span>
                  <input
                    value={kodeParts.angka}
                    aria-label="Nomor kode"
                    onChange={(e) => edit.setKodeParts({ ...kodeParts, angka: e.target.value })}
                    className={`${fieldInputClass} !w-24`}
                  />
                  <input
                    value={kodeParts.bahan}
                    aria-label="Huruf bahan"
                    onChange={(e) =>
                      edit.setKodeParts({ ...kodeParts, bahan: e.target.value.toUpperCase() })
                    }
                    className={`${fieldInputClass} !w-28`}
                  />
                </div>
                {kode !== batch.kode_produk && (
                  <p className="mt-2 font-body text-sm font-semibold text-aurum-warning">
                    Kodenya berubah dari {batch.kode_produk}.
                  </p>
                )}
              </div>
              <NomorTanggalFields info={info} />
            </div>
          </Fold>
          <section
            aria-label="HPP dan bahan"
            className={`${cardCls} !space-y-1 font-body text-sm font-semibold text-aurum-text-muted`}
          >
            <h2 className="text-base font-extrabold text-aurum-text">Bahan yang kepakai</h2>
            {(batch.bahan_dipakai ?? []).map((b) => (
              <p key={`${b.nama_bahan}-${b.kode_bahan}`}>
                {b.nama_bahan}: {b.jumlah} {b.satuan}
              </p>
            ))}
            {edit.loadingTemplate && <p>Ngecek HPP...</p>}
            {!edit.loadingTemplate && !edit.template && (
              <p className="text-aurum-warning">
                {kode} belum ada HPP, jadi pemakaian bahan batch ini nggak dihitung ulang.
              </p>
            )}
            {batch.catatan && <p className="italic">{batch.catatan}</p>}
          </section>
        </div>

        {isAdding && (
          <div className="space-y-3 lg:col-span-full lg:space-y-0 lg:grid lg:grid-cols-2 2xl:grid-cols-3 lg:gap-4 lg:items-start lg:[&>*:first-child]:col-span-full">
            <GroupLabel>Kode tambahan di batch ini</GroupLabel>
            <section aria-label="Bahan dan warna kode tambahan" className={cardCls}>
              <BahanField draft={extra} />
              <WarnaField warna={extra.warna} label="Warna kode tambahan, pisah pakai koma" />
              <UpahField
                value={extra.upah}
                onChange={extra.setUpah}
                label="Upah jahit kode tambahan"
              />
            </section>
            {extra.entries.map((entry, i) => (
              <EntryCard
                key={entry._key}
                entry={entry}
                index={i}
                draft={extra}
                products={products}
                ownWage
                canRemove
              />
            ))}
            <Button variant="outline" className="w-full" onClick={extra.add}>
              + Kode lain
            </Button>
          </div>
        )}
      </div>
    </TaskScreen>
  );
}
