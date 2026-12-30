import { Button, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import type { LocalSale } from "../../../lib/db";
import { effectiveQty } from "../../../shared/lib/salesUtils";
import type { SaleItem, WarnaQty } from "../../../shared/types";
import ReturItemRows, { type ReturItem, type ReturWarna } from "./ReturItemRows";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

interface PayloadItem {
  kode: string;
  size?: string;
  harga: number;
  qty?: number | null;
  warna?: WarnaQty[] | null;
  [key: string]: unknown;
}

export default function ReturModal({
  sale,
  onClose,
  onConfirm,
  saving,
}: {
  sale: Pick<LocalSale, "items" | "location" | "discount">;
  onClose: () => void;
  onConfirm: (items: SaleItem[], total: number) => void;
  saving: boolean;
}) {
  useBackButtonClose(true, saving ? undefined : onClose);
  const wide = useWideScreen(TABLE_WIDTH);
  const [returItems, setReturItems] = useState<ReturItem[]>(() => {
    const items = sale.items ?? [];
    const pre = items.reduce((s, item) => s + effectiveQty(item), 0) === 1 ? 1 : 0;
    return items.map(
      (item) =>
        ((item.warna?.length ?? 0) > 0
          ? {
              ...item,
              warna: (item.warna as WarnaQty[]).map((w) => ({
                ...w,
                returQty: Math.min(pre, w.qty),
              })),
            }
          : { ...item, returQty: Math.min(pre, item.qty ?? 0) }) as ReturItem,
    );
  });

  const photoOf = useProductPhotos();
  const locLabel = LABELS[sale.location] ?? sale.location ?? "—";

  const originalSubtotal = (sale.items ?? []).reduce(
    (s, item) => s + effectiveQty(item) * (item.harga ?? 0),
    0,
  );
  const discountRatio =
    originalSubtotal > 0 ? Math.min(1, (sale.discount ?? 0) / originalSubtotal) : 0;

  function clamp(val: number, max: number) {
    return Math.max(0, Math.min(max, Number(val) || 0));
  }

  function setWarnaQty(itemIdx: number, warnaIdx: number, val: number) {
    setReturItems((prev) =>
      prev.map((item, i) => {
        if (i !== itemIdx) return item;
        return {
          ...item,
          warna: (item.warna as ReturWarna[]).map((w, j) =>
            j !== warnaIdx ? w : { ...w, returQty: clamp(val, w.qty) },
          ),
        };
      }),
    );
  }

  function setSimpleQty(itemIdx: number, val: number) {
    setReturItems((prev) =>
      prev.map((item, i) =>
        i !== itemIdx ? item : { ...item, returQty: clamp(val, item.qty ?? 0) },
      ),
    );
  }

  function setAll(itemIdx: number, all: boolean) {
    setReturItems((prev) =>
      prev.map((item, i) => {
        if (i !== itemIdx) return item;
        return item.warna
          ? { ...item, warna: item.warna.map((w) => ({ ...w, returQty: all ? w.qty : 0 })) }
          : { ...item, returQty: all ? (item.qty ?? 0) : 0 };
      }),
    );
  }

  const rawPayloadItems = returItems.flatMap((item): PayloadItem[] => {
    if (item.warna) {
      const warnaFiltered = item.warna
        .filter((w) => w.returQty > 0)
        .map((w) => ({ nama: w.nama, qty: w.returQty }));
      return warnaFiltered.length ? [{ ...item, warna: warnaFiltered } as PayloadItem] : [];
    }
    return (item.returQty ?? 0) > 0 ? [{ ...item, qty: item.returQty } as PayloadItem] : [];
  });

  const payloadItems = rawPayloadItems.map(
    (item): PayloadItem => ({
      ...item,
      harga: Math.round((item.harga ?? 0) * (1 - discountRatio)),
    }),
  );

  const returTotal = payloadItems.reduce((s, item) => {
    const qty = item.warna ? item.warna.reduce((ss, w) => ss + w.qty, 0) : (item.qty ?? 0);
    return s + qty * item.harga;
  }, 0);

  const fullTotal = rawPayloadItems.reduce((s, item) => {
    const qty = item.warna ? item.warna.reduce((ss, w) => ss + w.qty, 0) : (item.qty ?? 0);
    return s + qty * item.harga;
  }, 0);

  const returPcs = payloadItems.reduce((s, item) => s + effectiveQty(item), 0);

  return (
    <Modal
      open
      compact
      size={wide ? "wide" : "default"}
      title="Retur Barang"
      subtitle={`Kembali ke ${locLabel}`}
      onClose={() => !saving && onClose()}
      footer={
        <>
          <div role="status" className="flex-1 min-w-0 font-body">
            <span className="block text-sm font-semibold text-aurum-text-muted">
              Total retur, {returPcs} pcs
            </span>
            <span className="block text-[17px] font-extrabold leading-tight tabular-nums">
              Rp {formatHarga(returTotal) || "0"}
            </span>
          </div>
          <Button
            variant="highlight"
            onClick={() =>
              payloadItems.length > 0 && onConfirm(payloadItems as SaleItem[], returTotal)
            }
            loading={saving}
            disabled={!payloadItems.length}
          >
            Konfirmasi Retur
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {returItems.map((item, itemIdx) => (
          <ReturItemRows
            key={itemIdx}
            item={item}
            photo={photoOf(item.kode)}
            onWarnaQty={(warnaIdx, qty) => setWarnaQty(itemIdx, warnaIdx, qty)}
            onQty={(qty) => setSimpleQty(itemIdx, qty)}
            onAll={(all) => setAll(itemIdx, all)}
          />
        ))}
        {payloadItems.length > 0 && discountRatio > 0 && (
          <p className="font-body text-sm text-aurum-text-muted">
            Termasuk potongan diskon (harga penuh Rp {formatHarga(fullTotal)})
          </p>
        )}
      </div>
    </Modal>
  );
}
