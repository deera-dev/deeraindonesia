import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useMemo, useState } from "react";
import { useKolaseByKode } from "../hooks";
import type { ShareableProduct } from "../utils";
import { DEFAULT_BULK_FILTER, filterAndSortBulkProducts, shareProductsViaWA } from "../utils";
import BulkProductFilters from "./BulkProductFilters";

type StokMap = Record<
  string,
  { gudang?: number; cideng?: number; tegalgubug?: number; ngorder?: number }
>;

export interface BulkShareModalProps {
  products: (ShareableProduct & { variants?: Array<{ size: string; harga: number }> })[];
  stokMap?: StokMap;
  soldQtyMap?: Record<string, number>;
  onClose: () => void;
  onShared?: (count: number) => void;
}

export default function BulkShareModal({
  products,
  stokMap = {},
  soldQtyMap = {},
  onClose,
  onShared,
}: BulkShareModalProps) {
  useBackButtonClose(true, onClose);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { kolaseByKode } = useKolaseByKode();
  const [filter, setFilter] = useState(DEFAULT_BULK_FILTER);

  const filtered = useMemo(
    () =>
      filterAndSortBulkProducts(products, filter, { kolaseByKode, stokMap, soldQtyMap, search }),
    [products, filter, kolaseByKode, stokMap, soldQtyMap, search],
  );

  function toggle(kode: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(kode)) next.delete(kode);
      else next.add(kode);
      return next;
    });
  }

  function selectAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      filtered.forEach((p) => next.add(p.kode));
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
  }

  async function handleSend() {
    if (selected.size === 0 || sending) return;
    setSending(true);
    setError("");
    try {
      const selectedProducts = (products ?? []).filter((p) => selected.has(p.kode));
      const { method } = await shareProductsViaWA(selectedProducts, { kolaseByKode });
      if (method === "aborted") {
        return;
      }
      if (method === "busy") {
        setError("Masih ada proses share yang berjalan, coba lagi sebentar.");
        return;
      }
      onShared?.(selectedProducts.length);
      onClose();
    } finally {
      setSending(false);
    }
  }

  const allVisibleSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.kode));

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={sending ? undefined : onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            Bagikan Banyak Produk
          </h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            disabled={sending}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex items-center justify-center disabled:opacity-40"
          >
            ×
          </button>
        </div>

        <div className="px-4 pt-3 pb-2 border-b border-aurum-border flex-shrink-0 space-y-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama produk..."
            className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70"
          />
          <BulkProductFilters
            filter={filter}
            onChange={(patch) => setFilter((f) => ({ ...f, ...patch }))}
            products={products}
            disabled={sending}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-aurum-text-muted font-body">
              {selected.size} produk dipilih
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={allVisibleSelected ? clearSelection : selectAllVisible}
                className="text-xs font-body tracking-[0.08em] uppercase text-aurum-accent hover:text-aurum-accent underline"
              >
                {allVisibleSelected ? "Batal Pilih Semua" : "Pilih Semua"}
              </button>
              {selected.size > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-xs font-body tracking-[0.08em] uppercase text-aurum-text-muted hover:text-aurum-danger underline"
                >
                  Hapus Pilihan
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-aurum-border">
          {filtered.length === 0 && (
            <p className="text-center text-sm text-aurum-text-muted/70 py-12">
              Tidak ada produk cocok
            </p>
          )}
          {filtered.map((p) => {
            const isSelected = selected.has(p.kode);
            const kolase = kolaseByKode[p.kode];
            return (
              <button
                key={p.kode}
                type="button"
                onClick={() => toggle(p.kode)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                  isSelected ? "bg-aurum-accent/10" : "hover:bg-aurum-bg"
                }`}
              >
                <span
                  className={`flex-shrink-0 w-5 h-5 border-2 flex items-center justify-center text-xs font-bold ${
                    isSelected
                      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                      : "border-aurum-border text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span className="flex-shrink-0 w-10 h-10 bg-aurum-surface-raised overflow-hidden">
                  {kolase || p.image ? (
                    <img
                      src={kolase ? kolase.thumb : (cldUrl(p.image, { width: 80 }) ?? undefined)}
                      alt={p.kode}
                      loading="lazy"
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <span className="w-full h-full flex items-center justify-center text-aurum-text-muted/70 text-xs">
                      —
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-aurum-text truncate">
                    {p.kode}
                  </span>
                  <span className="block text-xs text-aurum-text-muted truncate">{p.nama}</span>
                  <span className="block text-[10px] text-aurum-text-muted/70 font-body">
                    {kolase
                      ? "Foto kolase"
                      : p.seri_warna
                        ? "Foto seri warna"
                        : p.image
                          ? "Foto utama"
                          : "Tanpa foto"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 space-y-2">
          {error && <p className="text-xs text-aurum-danger font-body">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              disabled={sending}
              className="flex-1 py-3 font-body text-sm tracking-[0.2em] uppercase border-2 border-aurum-border text-aurum-text transition disabled:opacity-40"
            >
              Batal
            </button>
            <button
              onClick={handleSend}
              disabled={selected.size === 0 || sending}
              className="flex-1 py-3 font-body text-sm tracking-[0.2em] uppercase text-white bg-[#25D366] hover:bg-[#20bb5a] transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {sending ? "Mengirim..." : `Kirim ke WhatsApp (${selected.size})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
