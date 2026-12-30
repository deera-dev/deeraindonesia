import {
  Button,
  ConfirmDialog,
  fieldInputClass,
  fieldLabelClass,
  Modal,
  NumberField,
} from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { useRef, useState } from "react";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import { useProducts } from "../../../hooks/useProducts";
import type { LocalPelanggan, LocalSale } from "../../../lib/db";
import type { PosLocation, PosProduct } from "../../../shared/types";
import BuyerInput from "../../kasir/components/BuyerInput";
import { diskonQuick, hargaQuick } from "../../kasir/suggest";
import { useRecentSales } from "../../penjualan";
import EditAddProduct from "./EditAddProduct";
import EditItemCard from "./EditItemCard";
import EditReasonField from "./EditReasonField";
import {
  type AddItemSpec,
  addItemToList,
  type EditItem,
  effectiveQty,
  maxQtyByLocation,
  type PendingRemove,
  pendingRemoveFor,
  withLocationQty,
  withoutPending,
} from "./editSaleUtils";

export default function EditSaleModal({
  sale,
  onClose,
  onSave,
}: {
  sale: LocalSale;
  onClose: () => void;
  onSave: (sale: LocalSale) => void | Promise<void>;
}) {
  useBackButtonClose(true, onClose);
  const [items, setItems] = useState<EditItem[]>(() =>
    ((sale.items ?? []) as EditItem[]).map((i) => ({ ...i })),
  );
  const [buyerName, setBuyerName] = useState<string>((sale.buyer_name as string | null) ?? "");
  const [buyerHp, setBuyerHp] = useState<string>((sale.buyer_hp as string | null) ?? "");
  const [pelangganId, setPelangganId] = useState<string | null>(
    (sale.pelanggan_id as string | null) ?? null,
  );
  const [discount, setDiscount] = useState(String(sale.discount ?? 0));
  const [editingHarga, setEditingHarga] = useState<number | null>(null);
  const [hargaInput, setHargaInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const [pendingRemove, setPendingRemove] = useState<PendingRemove | null>(null);
  useBackButtonClose(!!pendingRemove, () => setPendingRemove(null));
  const saleLocation: PosLocation = (sale.location as PosLocation | null) ?? "gudang";

  const { products: allProducts } = useProducts() as { products: PosProduct[] };
  const photoOf = useProductPhotos();
  const { recentSales } = useRecentSales();
  const wide = useWideScreen(TABLE_WIDTH);
  const reasonRef = useRef<HTMLDivElement>(null);
  const originalItems = (sale.items ?? []) as EditItem[];

  function maxByLocFor(kode: string, size: string, warnaName: string) {
    const product = allProducts.find((x) => x.kode === kode);
    return maxQtyByLocation(product, originalItems, kode, size, warnaName, saleLocation);
  }

  function updateLocQty(idx: number, warnaName: string | null, loc: string, qty: number) {
    const next = withLocationQty(items, idx, warnaName, loc, qty, saleLocation);
    if (next === "remove") setPendingRemove(pendingRemoveFor(items, idx, warnaName ?? undefined));
    else if (next) setItems(next);
  }

  function addItem(spec: AddItemSpec) {
    setItems((prev) => addItemToList(prev, spec, saleLocation));
  }

  const subtotal = items.reduce((s, item) => s + effectiveQty(item) * item.harga, 0);
  const discountNum = Math.min(parseInt(discount.replace(/\D/g, ""), 10) || 0, subtotal);
  const total = subtotal - discountNum;

  function confirmPendingRemove() {
    if (!pendingRemove) return;
    const pr = pendingRemove;
    setItems((prev) => {
      const next = withoutPending(prev, pr);
      if (next !== "last-item") return next;
      toast.warn("Transaksi harus berisi minimal 1 barang.");
      return prev;
    });
    setPendingRemove(null);
  }

  function startEditHarga(idx: number) {
    setEditingHarga(idx);
    setHargaInput(String(items[idx]!.harga));
  }

  function saveHarga(idx: number) {
    const val = parseInt(hargaInput.replace(/\D/g, ""), 10);
    if (!isNaN(val) && val > 0) {
      setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, harga: val } : item)));
    }
    setEditingHarga(null);
  }

  function handleBuyerSelect(p: LocalPelanggan) {
    setBuyerName(p.nama);
    setBuyerHp(p.no_hp ?? "");
    setPelangganId(p.id);
  }

  async function handleSave() {
    if (!note.trim()) {
      toast.warn("Isi alasan perubahan dulu sebelum menyimpan.");
      reasonRef.current?.scrollIntoView?.({ block: "nearest" });
      return;
    }
    setSaving(true);
    await onSave({
      ...sale,
      items,
      buyer_name: buyerName || null,
      buyer_hp: buyerHp || null,
      pelanggan_id: pelangganId || null,
      discount: discountNum,
      _editNote: note,
    });
    setSaving(false);
  }

  return (
    <>
      <Modal
        open
        compact
        size={wide ? "wide" : "default"}
        title="Ubah Transaksi"
        onClose={onClose}
        footer={
          <>
            <div role="status" className="flex-1 min-w-0 font-body">
              <span className="block text-sm font-semibold text-aurum-text-muted">Total</span>
              <span className="block text-[17px] font-extrabold leading-tight tabular-nums">
                Rp {formatHarga(total) || "0"}
              </span>
            </div>
            <Button variant="highlight" onClick={handleSave} loading={saving}>
              Simpan Perubahan
            </Button>
          </>
        }
      >
        <div className="space-y-5 font-body lg:grid lg:grid-cols-[minmax(0,1fr)_260px] lg:grid-rows-[auto_auto_1fr] lg:gap-5 lg:space-y-0">
          <div ref={reasonRef} className="lg:col-start-2">
            <EditReasonField note={note} onChange={setNote} />
          </div>

          <section className="lg:col-start-1 lg:row-start-1 lg:row-span-3">
            <h3 className={fieldLabelClass}>Barang</h3>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <EditItemCard
                  key={idx}
                  item={item}
                  photo={photoOf(item.kode)}
                  saleLocation={saleLocation}
                  maxByLocFor={(warnaName) => maxByLocFor(item.kode, item.size, warnaName)}
                  onRemoveItem={() => setPendingRemove(pendingRemoveFor(items, idx))}
                  onRemoveWarna={(warnaName) =>
                    setPendingRemove(pendingRemoveFor(items, idx, warnaName))
                  }
                  onWarnaLocQty={(warnaName, loc, qty) => updateLocQty(idx, warnaName, loc, qty)}
                  onSimpleLocQty={(loc, qty) => updateLocQty(idx, null, loc, qty)}
                  editingHarga={editingHarga === idx}
                  hargaInput={hargaInput}
                  hargaQuick={
                    editingHarga === idx
                      ? hargaQuick(item, {
                          sales: recentSales.filter((s) => s.id !== sale.id),
                          buyerName,
                          pelangganId,
                          hargaDaftar: allProducts
                            .find((p) => p.kode === item.kode)
                            ?.variants?.find((v) => v.size === item.size)?.harga,
                        })
                      : undefined
                  }
                  onHargaInput={setHargaInput}
                  onStartEditHarga={() => startEditHarga(idx)}
                  onSaveHarga={() => saveHarga(idx)}
                  onCancelEditHarga={() => setEditingHarga(null)}
                />
              ))}
            </div>
            <EditAddProduct products={allProducts} saleLocation={saleLocation} onAdd={addItem} />
          </section>

          <section className="space-y-2 lg:col-start-2">
            <h3 className={fieldLabelClass}>Pembeli</h3>
            <BuyerInput
              value={buyerName}
              onChange={(v) => {
                setBuyerName(v);
                setPelangganId(null);
              }}
              onSelect={handleBuyerSelect}
              disabled={saving}
              recentSales={recentSales}
            />
            <input
              type="text"
              inputMode="tel"
              aria-label="No HP pembeli"
              value={buyerHp}
              onChange={(e) => setBuyerHp(e.target.value)}
              placeholder="No HP (opsional)"
              className={fieldInputClass}
            />
          </section>

          <section className="lg:col-start-2">
            <label htmlFor="edit-sale-discount" className={fieldLabelClass}>
              Diskon (Rp)
            </label>
            <NumberField
              id="edit-sale-discount"
              kind="money"
              value={discount}
              onChange={setDiscount}
              quick={diskonQuick(subtotal)}
              placeholder="0"
              className={fieldInputClass}
            />
            {discountNum > 0 && (
              <p className="flex justify-between gap-3 pt-2 text-sm font-semibold tabular-nums text-aurum-text-muted">
                <span>Subtotal Rp {formatHarga(subtotal)}</span>
                <span>- Rp {formatHarga(discountNum)}</span>
              </p>
            )}
          </section>
        </div>
      </Modal>
      <ConfirmDialog
        open={!!pendingRemove}
        title={pendingRemove?.kind === "warna" ? "Hapus warna?" : "Hapus produk?"}
        message={
          pendingRemove?.kind === "warna"
            ? `Warna ${pendingRemove.label} akan dihapus dari barang ini.`
            : `${pendingRemove?.label ?? ""} akan dihapus dari transaksi ini.`
        }
        confirmLabel="Ya, Hapus"
        danger
        onConfirm={confirmPendingRemove}
        onCancel={() => setPendingRemove(null)}
      />
    </>
  );
}
