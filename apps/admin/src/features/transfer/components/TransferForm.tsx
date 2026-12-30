import { Button, StickyActions } from "@deera/shared/components/aurum";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { byUse, matchWords } from "@deera/shared/lib/suggest";
import { useMemo, useState } from "react";
import { warnaName } from "../../../shared/warna";
import { type TransferSeed, useTransferForm } from "../useTransferForm";
import { locLabel } from "../utils";
import ColorSheet from "./ColorSheet";
import LocationChangeConfirmModal from "./LocationChangeConfirmModal";
import PickedPanel from "./PickedPanel";
import ProductLines from "./ProductLines";
import RecapSheet from "./RecapSheet";
import RouteBlock from "./RouteBlock";

const note =
  "flex items-center justify-between gap-3 px-3 py-2 rounded-2xl font-body text-sm font-semibold";
const alert =
  "shrink-0 px-4 py-2 bg-aurum-danger-soft font-body text-sm font-semibold text-aurum-danger";
const quiet = "py-10 text-center font-body text-sm text-aurum-text-muted";

export default function TransferForm({
  onClose,
  onSaved,
  initialData = null,
  duplicateData = null,
}: {
  onClose: () => void;
  onSaved: (transfer: Transfer) => void;
  initialData?: Transfer | null;
  duplicateData?: TransferSeed | null;
}) {
  useBackButtonClose(true, onClose);
  const form = useTransferForm({ initialData, duplicateData, onSaved });
  const [colorKode, setColorKode] = useState<string | null>(null);
  const [showsRecap, setShowsRecap] = useState(false);
  /** The picked list stands beside the products instead of behind the bottom bar. */
  const beside = useWideScreen();
  const { loc, products, pendingLocChange } = form;
  const byKode = useMemo(() => new Map((products ?? []).map((p) => [p.kode, p])), [products]);
  const kodeCount = new Set(form.items.map((i) => i.kode)).size;
  const colorItem = form.lines.find((l) => l.kode === colorKode);
  const over = form.over[0];
  const words = useMemo(
    () => [
      ...form.lines.map((l) => l.kode),
      ...byUse(form.lines.flatMap((l) => l.sizes.flatMap((s) => s.colors.map((c) => c.warna)))),
    ],
    [form.lines],
  );
  const searchRef = useFieldPicks(matchWords(words, form.search));
  const title = form.isEdit
    ? "Edit Transfer"
    : form.isDuplicate
      ? "Salin & Balik Transfer"
      : "Buat Transfer Stok";

  const alerts = (
    <>
      {over && (
        <p role="alert" className={alert}>
          {over.kode} {over.size}
          {over.warna && ` ${warnaName(over.warna)}`} dipilih {over.qty} pcs, stok di{" "}
          {locLabel(loc)} cuma {over.stok}. Kurangi dulu.
        </p>
      )}
      {form.error && (
        <p role="alert" className={alert}>
          {form.error}
        </p>
      )}
    </>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div data-testid="backdrop" className="absolute inset-0" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full h-full md:max-w-5xl md:h-[95dvh] md:rounded-[22px] xl:max-w-none xl:h-full xl:rounded-none overflow-hidden flex flex-col bg-aurum-bg text-aurum-text"
      >
        <div className="shrink-0 flex items-center gap-2 pl-4 pr-2 min-h-14">
          <h2 className="flex-1 min-w-0 font-display text-[19px] leading-tight">{title}</h2>
          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="w-11 h-11 rounded-full text-lg text-aurum-text-muted hover:bg-aurum-surface-raised"
          >
            ✕
          </button>
        </div>

        <div className="contents xl:flex xl:flex-1 xl:min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 xl:min-w-0">
            <div className="space-y-2">
              {form.isDuplicate && (
                <p className={`${note} bg-aurum-accent-soft`}>
                  <span>
                    Jumlahnya disesuaikan dengan stok yang ada sekarang di {locLabel(loc)}.
                    {!!form.duplicateDropped &&
                      ` ${form.duplicateDropped} item tidak disertakan karena stoknya sudah kosong.`}
                  </span>
                </p>
              )}
              {form.hasDraft && (
                <div className={`${note} bg-aurum-warning-soft text-aurum-warning`}>
                  <span>Draft tersimpan dipulihkan.</span>
                  <button
                    type="button"
                    onClick={form.dropDraft}
                    className="shrink-0 min-h-11 font-bold underline underline-offset-4"
                  >
                    Hapus draft
                  </button>
                </div>
              )}
              <RouteBlock form={form} />
              {form.lost > 0 && (
                <p className={`${note} bg-aurum-warning-soft text-aurum-warning`}>
                  {form.lost} warna tidak ikut, stoknya sudah kosong di {locLabel(loc)}.
                </p>
              )}
            </div>

            <div className="sticky top-0 z-20 -mx-4 px-4 py-2 bg-aurum-bg">
              <input
                ref={searchRef}
                type="search"
                value={form.search}
                onChange={(e) => form.setSearch(e.target.value)}
                placeholder="Cari kode, ukuran, atau warna"
                aria-label="Cari barang"
                className="w-full h-12 px-5 rounded-full border border-transparent bg-aurum-surface font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent xl:max-w-lg"
              />
            </div>

            {!loc ? (
              <p className={quiet}>Pilih lokasi asal dulu.</p>
            ) : form.stockLoading ? (
              <p className={quiet}>Memuat stok...</p>
            ) : form.listed.length === 0 ? (
              <p className={quiet}>
                {form.hasStock ? "Tidak ada hasil pencarian" : `Tidak ada stok di ${locLabel(loc)}`}
              </p>
            ) : (
              <div className="grid gap-2 items-start grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] xl:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]">
                {form.listed.map((item) => (
                  <ProductLines
                    key={item.kode}
                    item={item}
                    photo={byKode.get(item.kode)?.image}
                    colorTotal={byKode.get(item.kode)?.warna?.length ?? 0}
                    form={form}
                    onColors={() => setColorKode(item.kode)}
                  />
                ))}
              </div>
            )}
          </div>

          {beside && <PickedPanel form={form} onPick={setColorKode} alerts={alerts} />}
        </div>

        {!beside && alerts}
        {!beside && (
          <StickyActions
            className="!static shrink-0"
            summary={
              kodeCount > 0 ? (
                <span className="underline underline-offset-4">{kodeCount} kode, lihat isi</span>
              ) : (
                "Belum ada barang"
              )
            }
            total={kodeCount > 0 ? `${form.totalQty} pcs` : undefined}
            onSummary={kodeCount > 0 ? () => setShowsRecap(true) : undefined}
          >
            <Button
              variant="highlight"
              onClick={form.submit}
              disabled={!form.canSave}
              loading={form.saving}
            >
              {form.isEdit ? "Perbarui" : "Buat Surat Jalan"}
            </Button>
          </StickyActions>
        )}
      </div>

      {showsRecap && !beside && (
        <RecapSheet
          items={form.items}
          total={form.totalQty}
          onPick={(kode) => setColorKode(kode)}
          onClose={() => setShowsRecap(false)}
        />
      )}
      {colorItem && (
        <ColorSheet
          item={colorItem}
          photo={byKode.get(colorItem.kode)?.image}
          from={locLabel(loc)}
          to={locLabel(form.toName)}
          form={form}
          onClose={() => setColorKode(null)}
        />
      )}
      {pendingLocChange && (
        <LocationChangeConfirmModal
          title={pendingLocChange.title}
          description={pendingLocChange.description}
          onConfirm={() => {
            pendingLocChange.apply();
            form.setPendingLocChange(null);
          }}
          onCancel={() => form.setPendingLocChange(null)}
        />
      )}
    </div>
  );
}
