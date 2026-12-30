import { Button, GroupLabel, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import type { LocalSale } from "../../../lib/db";
import type { ReturPart } from "../../penjualan";
import {
  type ReturDraft,
  returPartOf,
  startRetur,
  withAll,
  withQty,
  withWarnaQty,
} from "../returDraft";
import { saleTanggal } from "../utils";
import OtherSalesPicker from "./OtherSalesPicker";
import ReturItemRows from "./ReturItemRows";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;
const placeOf = (sale: LocalSale) => LABELS[sale.location] ?? sale.location ?? "—";

export default function ReturModal({
  sale,
  onClose,
  onConfirm,
  saving,
  canCombine = false,
}: {
  sale: LocalSale;
  onClose: () => void;
  onConfirm: (parts: ReturPart[]) => void;
  saving: boolean;
  /** Lets items from the buyer's other sales join this return. */
  canCombine?: boolean;
}) {
  useBackButtonClose(true, saving ? undefined : onClose);
  const wide = useWideScreen(TABLE_WIDTH);
  const [drafts, setDrafts] = useState<ReturDraft[]>(() => [startRetur(sale)]);
  const [picking, setPicking] = useState(false);
  const photoOf = useProductPhotos();

  const hasBuyer = !!sale.pelanggan_id || !!sale.buyer_name?.trim();
  const isCombined = drafts.length > 1;
  const places = [...new Set(drafts.map((d) => placeOf(d.sale)))];

  function change(draftIdx: number, next: (draft: ReturDraft) => ReturDraft) {
    setDrafts((prev) => prev.map((d, i) => (i === draftIdx ? next(d) : d)));
  }

  const priced = drafts.map(returPartOf);
  const parts = priced.filter((p) => p.items.length > 0);
  const sum = (of: (p: (typeof priced)[number]) => number) => parts.reduce((s, p) => s + of(p), 0);
  const total = sum((p) => p.total);
  const fullTotal = sum((p) => p.fullTotal);
  const hasDiscount = parts.some((p) => (p.originalSale.discount ?? 0) > 0);

  return (
    <>
      <Modal
        open
        compact
        size={wide ? "wide" : "default"}
        title="Retur Barang"
        subtitle={`Kembali ke ${places.join(", ")}`}
        onClose={() => !saving && onClose()}
        footer={
          <>
            <div role="status" className="flex-1 min-w-0 font-body">
              <span className="block text-sm font-semibold text-aurum-text-muted">
                Total retur, {sum((p) => p.pcs)} pcs
              </span>
              <span className="block text-[17px] font-extrabold leading-tight tabular-nums">
                Rp {formatHarga(total) || "0"}
              </span>
            </div>
            <Button
              variant="highlight"
              onClick={() =>
                parts.length > 0 &&
                onConfirm(
                  parts.map(({ originalSale, clientRef, items, total: partTotal }) => ({
                    originalSale,
                    clientRef,
                    items,
                    total: partTotal,
                  })),
                )
              }
              loading={saving}
              disabled={!parts.length}
            >
              Konfirmasi Retur
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {drafts.map((draft, draftIdx) => (
            <div key={draft.clientRef} className="space-y-4">
              {isCombined && (
                <GroupLabel
                  aside={
                    draftIdx > 0 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setDrafts((prev) => prev.filter((d) => d !== draft))}
                        aria-label={`Batalkan transaksi ${saleTanggal(draft.sale.date)}`}
                        className="min-h-11 px-3 font-body text-sm font-bold text-aurum-accent"
                      >
                        Batal
                      </button>
                    )
                  }
                >
                  {saleTanggal(draft.sale.date)} · {placeOf(draft.sale)}
                </GroupLabel>
              )}
              {draft.items.map((item, idx) => (
                <ReturItemRows
                  key={idx}
                  item={item}
                  photo={photoOf(item.kode)}
                  onWarnaQty={(warnaIdx, qty) =>
                    change(draftIdx, (d) => withWarnaQty(d, idx, warnaIdx, qty))
                  }
                  onQty={(qty) => change(draftIdx, (d) => withQty(d, idx, qty))}
                  onAll={(all) => change(draftIdx, (d) => withAll(d, idx, all))}
                />
              ))}
            </div>
          ))}
          {parts.length > 0 && hasDiscount && (
            <p className="font-body text-sm text-aurum-text-muted">
              Termasuk potongan diskon (harga penuh Rp {formatHarga(fullTotal)})
            </p>
          )}
          {canCombine && hasBuyer && (
            <Button
              variant="outline"
              className="w-full"
              disabled={saving}
              onClick={() => setPicking(true)}
            >
              Tambah dari transaksi lain
            </Button>
          )}
        </div>
      </Modal>
      {picking && (
        <OtherSalesPicker
          sale={sale}
          picked={drafts.map((d) => d.sale)}
          onClose={() => setPicking(false)}
          onPick={(other) => {
            setDrafts((prev) => [...prev, startRetur(other)]);
            setPicking(false);
          }}
        />
      )}
    </>
  );
}
