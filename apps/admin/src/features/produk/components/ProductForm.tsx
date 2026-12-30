import {
  Button,
  fieldInputClass,
  fieldLabelClass,
  Modal,
  NumberField,
  OverflowMenu,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useEffect, useId, useRef, useState } from "react";
import { warnaName } from "../../../shared/warna";
import { type ProductFormProduct, useProductForm } from "../useProductForm";
import HppSection from "./HppSection";
import ImageSection from "./ImageSection";
import OrphanStokConfirmModal from "./OrphanStokConfirmModal";
import SizeSection from "./SizeSection";
import VideoSection from "./VideoSection";
import WarnaSection from "./WarnaSection";

export interface ProductFormProps {
  product: ProductFormProduct | null;
  onClose: () => void;
  onSaved: (message: string) => void;
  onDelete?: () => void;
  onToggleDiscontinued?: (next: boolean) => Promise<void> | void;
}

export default function ProductForm({
  product,
  onClose,
  onSaved,
  onDelete,
  onToggleDiscontinued,
}: ProductFormProps) {
  const formId = useId();
  const wide = useWideScreen(TABLE_WIDTH);
  const f = useProductForm(product, onSaved);
  const { isEdit, saving, activeSet, hargaMap } = f;
  const [toggling, setToggling] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (f.errMsg) errorRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [f.errMsg]);
  const discontinued = !!product?.discontinued;
  const kodeChanged = isEdit && !!f.generatedKode && f.generatedKode !== f.originalKode;

  async function toggleDiscontinued() {
    if (!onToggleDiscontinued) return;
    setToggling(true);
    f.setErrMsg("");
    try {
      await onToggleDiscontinued(!discontinued);
    } catch (err) {
      f.setErrMsg(`Gagal ubah status: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setToggling(false);
    }
  }

  const menu = [
    ...(isEdit && onToggleDiscontinued
      ? [
          {
            key: "soldout",
            label: discontinued ? "Aktifkan kembali" : "Tandai sold out permanen",
            onClick: toggleDiscontinued,
          },
        ]
      : []),
    ...(isEdit && onDelete
      ? [{ key: "hapus", label: "Hapus produk ini", onClick: onDelete, destructive: true }]
      : []),
  ];

  return (
    <>
      <Modal
        open
        size={wide ? "wide" : "default"}
        compact
        closeOnBack
        title={isEdit ? "Edit Produk" : "Tambah Produk"}
        subtitle={
          toggling ? "Memproses..." : isEdit && discontinued ? "Sold out permanen" : undefined
        }
        onClose={() => !saving && onClose()}
        footer={
          <>
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <Button
              type="submit"
              form={formId}
              className="flex-1 lg:flex-none lg:ml-auto lg:min-w-[220px]"
              disabled={toggling}
              loading={saving}
            >
              {saving ? "Menyimpan..." : isEdit ? "Simpan" : "Tambah Produk"}
            </Button>
          </>
        }
      >
        <form
          id={formId}
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6"
        >
          <div className="space-y-6">
            <div>
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <span className={fieldLabelClass}>Kode produk</span>
                  <div className="flex items-center gap-2 font-body text-base font-bold text-aurum-text-muted">
                    <span>D</span>
                    <NumberField
                      kind="digits"
                      aria-label="Nomor produk"
                      value={f.kodeAngka}
                      onChange={(v) => f.setKodeAngka(v.slice(0, 4))}
                      disabled={saving}
                      placeholder="72"
                      maxLength={4}
                      className={`${fieldInputClass} !w-24 text-center`}
                    />
                    <input
                      type="text"
                      aria-label="Kode bahan"
                      value={f.kodeBahan}
                      onChange={(e) =>
                        f.setKodeBahan(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))
                      }
                      disabled={saving}
                      placeholder="JTB"
                      maxLength={5}
                      className={`${fieldInputClass} !w-28 text-center`}
                    />
                  </div>
                </div>
                <OverflowMenu label="Menu produk" items={saving || toggling ? [] : menu} />
              </div>
              {f.generatedKode && (
                <p className="mt-2 font-body text-sm text-aurum-text-muted">
                  Kode: <strong className="text-aurum-text">{f.generatedKode}</strong>
                </p>
              )}
              {kodeChanged && (
                <p className="mt-1 font-body text-sm font-semibold text-aurum-warning">
                  Berubah dari {f.originalKode}, link lama tidak berlaku
                </p>
              )}
            </div>

            <label className="block">
              <span className={fieldLabelClass}>Bahan</span>
              <input
                type="text"
                value={f.bahan ?? ""}
                onChange={(e) => f.setBahan(e.target.value)}
                disabled={saving}
                placeholder="Aurora burkat mix jasmin"
                className={fieldInputClass}
              />
            </label>

            <WarnaSection
              warna={f.warna}
              onAdd={f.addWarna}
              onRemove={f.removeWarna}
              onRename={f.renameWarna}
              warnaHasStok={f.warnaHasStok}
              saving={saving}
            />
            {f.orphanNames.length > 0 && (
              <p className="p-4 rounded-2xl bg-aurum-warning-soft font-body text-sm font-semibold text-aurum-warning">
                Stok <strong>{f.orphanNames.length} warna yang sudah dihapus</strong> (
                {f.orphanNames.map(warnaName).join(", ")}) ikut dihapus waktu produk disimpan.
              </p>
            )}

            <SizeSection
              activeSet={activeSet}
              hargaMap={hargaMap}
              onToggle={f.toggleSize}
              onHarga={f.setHarga}
              saving={saving}
            />
            <HppSection
              hpp={f.hpp}
              onHpp={f.setHpp}
              activeSet={activeSet}
              hargaMap={hargaMap}
              saving={saving}
            />
          </div>
          <div className="space-y-6">
            <ImageSection {...f.images} saving={saving} />
            <VideoSection video={f.videoFile} onChange={f.setVideoFile} saving={saving} />
          </div>

          {f.errMsg && (
            <p
              ref={errorRef}
              role="alert"
              className="p-4 rounded-2xl bg-aurum-danger-soft font-body text-base text-aurum-danger lg:col-span-2"
            >
              {f.errMsg}
            </p>
          )}
        </form>
      </Modal>

      <OrphanStokConfirmModal
        entries={f.confirmsOrphans ? f.orphanEntries : []}
        onConfirm={f.confirmOrphans}
        onCancel={f.cancelOrphans}
        loading={saving}
      />
    </>
  );
}
