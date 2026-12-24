import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { effectiveQty } from "../../../shared/lib/salesUtils";
import type { SaleItem, WarnaQty } from "../../../shared/types";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

type ReturWarna = WarnaQty & { returQty: number };

interface ReturItem {
  kode: string;
  size?: string;
  harga?: number;
  qty?: number | null;
  warna?: ReturWarna[] | null;
  returQty?: number;
  [key: string]: unknown;
}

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
  const [returItems, setReturItems] = useState<ReturItem[]>(() =>
    (sale.items ?? []).map(
      (item) =>
        ((item.warna?.length ?? 0) > 0
          ? { ...item, warna: (item.warna as WarnaQty[]).map((w) => ({ ...w, returQty: 0 })) }
          : { ...item, returQty: 0 }) as ReturItem,
    ),
  );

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

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-aurum-surface w-full max-w-sm h-[100dvh] md:h-auto md:max-h-[90dvh] border-t-2 md:border-2 border-aurum-border shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b-2 border-aurum-border flex-shrink-0 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-2xl text-aurum-text">Retur Barang</h3>
            <p className="text-sm text-aurum-text mt-1">
              Stok kembali ke <strong className="text-aurum-text">{locLabel}</strong> · Pilih qty
              yang dikembalikan
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            className="w-10 h-10 flex items-center justify-center text-aurum-text-muted hover:text-aurum-text text-2xl flex-shrink-0 disabled:opacity-40"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {returItems.map((item, itemIdx) => (
            <div key={itemIdx} className="border border-aurum-border p-4">
              <p className="text-base font-semibold text-aurum-text">
                {item.kode} — {item.size}
              </p>
              <p className="text-sm text-aurum-text mb-3">@ Rp {formatHarga(item.harga)}</p>

              {item.warna ? (
                <div className="space-y-3">
                  {item.warna.map((w, warnaIdx) => (
                    <div key={warnaIdx} className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <span className="text-base text-aurum-text font-medium">{w.nama}</span>
                        <span className="text-sm text-aurum-text-muted ml-2">(maks {w.qty})</span>
                      </div>
                      <QtyControl
                        value={w.returQty}
                        max={w.qty}
                        onChange={(val) => setWarnaQty(itemIdx, warnaIdx, val)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="text-base text-aurum-text">Qty</span>
                    <span className="text-sm text-aurum-text-muted ml-2">
                      (maks {item.qty ?? 0})
                    </span>
                  </div>
                  <QtyControl
                    value={item.returQty ?? 0}
                    max={item.qty ?? 0}
                    onChange={(val) => setSimpleQty(itemIdx, val)}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="border-t-2 border-aurum-border px-5 py-4 flex-shrink-0 space-y-3">
          {payloadItems.length > 0 && (
            <div>
              <div className="flex justify-between items-baseline">
                <span className="text-base text-aurum-text">Total retur</span>
                <span className="text-xl font-semibold text-orange-500">
                  Rp {formatHarga(returTotal)}
                </span>
              </div>
              {discountRatio > 0 && (
                <p className="text-xs text-aurum-text-muted mt-1">
                  Sudah dikurangi proporsi diskon transaksi asal (Rp {formatHarga(sale.discount)}) —
                  bukan harga penuh Rp{" "}
                  {formatHarga(
                    rawPayloadItems.reduce((s, item) => {
                      const qty = item.warna
                        ? item.warna.reduce((ss, w) => ss + w.qty, 0)
                        : (item.qty ?? 0);
                      return s + qty * item.harga;
                    }, 0),
                  )}
                  .
                </p>
              )}
            </div>
          )}
          <div className="flex gap-3">
            <button
              onClick={() =>
                payloadItems.length > 0 && onConfirm(payloadItems as SaleItem[], returTotal)
              }
              disabled={!payloadItems.length || saving}
              className="flex-1 py-5 bg-orange-500 text-white text-base tracking-[0.12em] uppercase hover:bg-orange-600 transition disabled:opacity-40 font-semibold"
            >
              {saving ? "Memproses..." : "Konfirmasi Retur"}
            </button>
            <button
              onClick={onClose}
              disabled={saving}
              className="px-6 py-5 border-2 border-aurum-border text-base text-aurum-text uppercase hover:border-aurum-text transition disabled:opacity-40"
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function QtyControl({
  value,
  max,
  onChange,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(value - 1)}
        disabled={value <= 0}
        className="w-11 h-11 border-2 border-aurum-border text-xl text-aurum-text hover:bg-aurum-bg disabled:opacity-30 flex items-center justify-center"
        aria-label="Kurangi"
      >
        −
      </button>
      <span className="w-8 text-center text-lg font-bold text-aurum-text">{value}</span>
      <button
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        className="w-11 h-11 border-2 border-aurum-border text-xl text-aurum-text hover:bg-aurum-bg disabled:opacity-30 flex items-center justify-center"
        aria-label="Tambah"
      >
        +
      </button>
    </div>
  );
}
