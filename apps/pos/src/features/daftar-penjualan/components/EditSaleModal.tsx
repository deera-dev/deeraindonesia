import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { useState } from "react";
import { useProducts } from "../../../hooks/useProducts";
import type { LocalPelanggan, LocalSale } from "../../../lib/db";
import type { PosLocation, PosProduct } from "../../../shared/types";
import BuyerInput from "../../kasir/components/BuyerInput";
import EditAddProduct from "./EditAddProduct";
import EditItemCard from "./EditItemCard";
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

  const discountNum = parseInt(discount.replace(/\D/g, ""), 10) || 0;
  const subtotal = items.reduce((s, item) => s + effectiveQty(item) * item.harga, 0);
  const total = Math.max(0, subtotal - discountNum);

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
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-aurum-surface w-full max-w-md mx-auto border-t-2 md:border-2 border-aurum-border shadow-2xl flex flex-col max-h-[92dvh]">
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-aurum-border flex-shrink-0">
          <h3 className="text-xl text-aurum-text font-semibold">Edit Transaksi</h3>
          <button
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl leading-none"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-5">
          <section>
            <p className="text-sm text-aurum-text-muted uppercase tracking-[0.12em] font-semibold mb-3">
              Produk
            </p>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <EditItemCard
                  key={idx}
                  item={item}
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
                  onHargaInput={setHargaInput}
                  onStartEditHarga={() => startEditHarga(idx)}
                  onSaveHarga={() => saveHarga(idx)}
                  onCancelEditHarga={() => setEditingHarga(null)}
                />
              ))}
            </div>

            <EditAddProduct products={allProducts} saleLocation={saleLocation} onAdd={addItem} />
          </section>

          <section>
            <p className="text-sm text-aurum-text-muted uppercase tracking-[0.12em] font-semibold mb-3">
              Pembeli
            </p>
            <div className="space-y-2">
              <BuyerInput
                value={buyerName}
                onChange={(v) => {
                  setBuyerName(v);
                  setPelangganId(null);
                }}
                onSelect={handleBuyerSelect}
                disabled={saving}
              />
              <input
                type="tel"
                value={buyerHp}
                onChange={(e) => setBuyerHp(e.target.value)}
                placeholder="No HP (opsional)"
                className="w-full bg-aurum-bg border-2 border-aurum-border px-4 py-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70"
              />
            </div>
          </section>

          <section>
            <p className="text-sm text-aurum-text-muted uppercase tracking-[0.12em] font-semibold mb-3">
              Diskon
            </p>
            <div className="flex items-center gap-2">
              <span className="text-base text-aurum-text">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={discount}
                onChange={(e) => setDiscount(e.target.value.replace(/\D/g, ""))}
                placeholder="0"
                className="flex-1 bg-aurum-bg border-2 border-aurum-border px-4 py-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70"
              />
            </div>
          </section>

          <section className="bg-aurum-bg border-2 border-aurum-border p-4 space-y-2">
            <div className="flex justify-between text-base text-aurum-text">
              <span>Subtotal</span>
              <span>Rp {formatHarga(subtotal)}</span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between text-base text-aurum-text">
                <span>Diskon</span>
                <span>- Rp {formatHarga(discountNum)}</span>
              </div>
            )}
            <div className="flex justify-between text-xl font-bold text-aurum-text pt-2 border-t border-aurum-border">
              <span>Total</span>
              <span>Rp {formatHarga(total)}</span>
            </div>
          </section>

          <section>
            <p className="text-sm text-aurum-text-muted uppercase tracking-[0.12em] font-semibold mb-2">
              Alasan Edit <span className="text-aurum-danger">*</span>
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: salah input harga, koreksi jumlah barang..."
              rows={2}
              className="w-full bg-aurum-bg border-2 border-aurum-border px-4 py-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition resize-none placeholder:text-aurum-text-muted/70"
            />
            <p className="text-xs text-aurum-text-muted mt-1">
              Catatan ini disimpan sebagai riwayat audit.
            </p>
          </section>
        </div>

        <div className="flex gap-3 p-4 border-t-2 border-aurum-border flex-shrink-0">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-4 bg-aurum-accent text-aurum-on-accent text-base tracking-[0.1em] uppercase font-semibold hover:bg-aurum-accent-hover transition disabled:opacity-40"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button
            onClick={onClose}
            className="px-5 py-4 border-2 border-aurum-border text-aurum-text text-base uppercase hover:border-aurum-text transition"
          >
            Batal
          </button>
        </div>
      </div>

      {pendingRemove && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="absolute inset-0" onClick={() => setPendingRemove(null)} />
          <div className="relative bg-aurum-surface border-2 border-aurum-danger/40 w-full max-w-sm p-6 space-y-4">
            <p className="text-sm text-aurum-danger uppercase tracking-[0.12em] font-semibold">
              {pendingRemove.kind === "item" ? "Hapus Produk?" : "Hapus Warna?"}
            </p>
            <p className="text-base text-aurum-text">
              {pendingRemove.kind === "item"
                ? `${pendingRemove.label} akan dihapus dari transaksi ini.`
                : `Warna ${pendingRemove.label} akan dihapus dari item ini.`}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setPendingRemove(null)}
                className="flex-1 py-3 border-2 border-aurum-border text-aurum-text text-sm uppercase tracking-[0.1em] hover:border-aurum-text transition"
              >
                Batal
              </button>
              <button
                onClick={confirmPendingRemove}
                className="flex-1 py-3 bg-aurum-danger text-white text-sm uppercase tracking-[0.1em] font-semibold hover:bg-aurum-danger/90 transition"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
