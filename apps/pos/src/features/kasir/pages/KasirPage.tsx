import { Button, OneLineActions } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import { ShoppingBag } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useProducts } from "../../../hooks/useProducts";
import type { LocalPelanggan } from "../../../lib/db";
import Struk from "../../../shared/components/Struk";
import { hasSavedPrinter } from "../../../shared/lib/printerSettings";
import type { PosLocation, PosProduct } from "../../../shared/types";
import {
  KeepListModal,
  KeepLocationModal,
  keepToCartItems,
  keepUsesOtherLocations,
  useKeepCheckout,
  useKeepOrdersQuery,
} from "../../keep";
import type { KeepOrder, KeepStruk } from "../../keep/schema";
import CartPanel from "../components/CartPanel";
import ClearCartConfirm from "../components/ClearCartConfirm";
import ProductList from "../components/ProductList";
import TukarTambahModal from "../components/TukarTambahModal";
import WarnaPanel from "../components/WarnaPanel";
import { useCart, useCheckout, useExchange } from "../hooks";
import type { KasirStruk } from "../schema";

export default function Kasir({
  location,
  onLocationChange,
  onSaleCreated,
}: {
  location: PosLocation;
  onLocationChange: (location: PosLocation) => void;
  onSaleCreated?: () => void;
}) {
  const { products, loading, syncError } = useProducts() as {
    products: (PosProduct & { created_at?: string | null })[];
    loading: boolean;
    syncError: string | null;
  };
  const productListRef = useRef<HTMLDivElement>(null);
  const cart = useCart(location);
  const { exchange, startExchange, clearExchange } = useExchange();

  const [search, setSearch] = useState("");
  useSearchTarget("/", ({ q }) => {
    if (!q) return;
    cart.setShowCart(false);
    setSearch(q);
  });
  const [showPhotos, setShowPhotos] = useState(false);
  const draftBuyer = cart.editingKeep ?? exchange?.originalSale;
  const [buyerName, setBuyerName] = useState(() => draftBuyer?.buyer_name ?? "");
  const [buyerHp, setBuyerHp] = useState(() => draftBuyer?.buyer_hp ?? "");
  const [pelangganId, setPelangganId] = useState<string | null>(
    () => draftBuyer?.pelanggan_id ?? null,
  );
  const [struk, setStruk] = useState<KasirStruk | KeepStruk | null>(null);
  const [strukAutoPrint, setStrukAutoPrint] = useState(false);

  const [showTukarTambah, setShowTukarTambah] = useState(false);

  const [confirmClear, setConfirmClear] = useState(false);

  const [showKeepList, setShowKeepList] = useState(false);
  const [confirmKeepLocation, setConfirmKeepLocation] = useState(false);
  const { data: keepList } = useKeepOrdersQuery();

  const { bayar, saving } = useCheckout({
    cart,
    location,
    buyerName,
    buyerHp,
    pelangganId,
    setPelangganId,
    exchange,
    onExchangeApplied: clearExchange,
  });

  const {
    simpanKeep,
    tandaiKeepLunas,
    saving: savingKeep,
  } = useKeepCheckout({
    cart,
    location,
    buyerName,
    buyerHp,
    pelangganId,
    setPelangganId,
    editingKeep: cart.editingKeep,
  });

  const netTotal = exchange ? cart.total - exchange.total : cart.total;
  const autoPrint = hasSavedPrinter();

  const filtered = useMemo(() => {
    const sorted = [...products].sort((a, b) =>
      (b.created_at ?? "").localeCompare(a.created_at ?? ""),
    );
    if (!search.trim()) return sorted;
    const q = search.toLowerCase();
    return sorted.filter(
      (p) =>
        p.kode.toLowerCase().includes(q) ||
        (p.bahan ?? "").toLowerCase().includes(q) ||
        (p.warna ?? []).some((w) => w.toLowerCase().includes(q)),
    );
  }, [products, search]);

  function clearBuyer() {
    setBuyerName("");
    setBuyerHp("");
    setPelangganId(null);
  }

  async function handleBayar() {
    const keepId = cart.editingKeep?.id;
    const result = await bayar();
    if (result) {
      if (keepId) await tandaiKeepLunas(keepId);
      setStrukAutoPrint(autoPrint);
      setStruk(result);
      setBuyerName("");
      setBuyerHp("");
      setPelangganId(null);
      onSaleCreated?.();
    }
  }

  async function handleKeep() {
    if (cart.editingKeep) {
      await doSimpanKeep();
      return;
    }
    if (location === getMarketLocation()) {
      await doSimpanKeep(location);
      return;
    }
    setConfirmKeepLocation(true);
  }

  async function doSimpanKeep(locationOverride?: PosLocation) {
    const result = await simpanKeep(locationOverride ? { location: locationOverride } : undefined);
    if (result) {
      setStrukAutoPrint(false);
      setStruk(result);
      setBuyerName("");
      setBuyerHp("");
      setPelangganId(null);
    }
  }

  async function handleConfirmKeepLocation(loc: PosLocation) {
    setConfirmKeepLocation(false);
    await doSimpanKeep(loc);
  }

  function handleEditKeep(k: KeepOrder) {
    cart.loadKeep({
      keep: k,
      items: keepToCartItems(k.items, products),
      gabungan: keepUsesOtherLocations(k),
    });
    setBuyerName(k.buyer_name ?? "");
    setBuyerHp(k.buyer_hp ?? "");
    setPelangganId(k.pelanggan_id ?? null);
    clearExchange();
    if (k.location && k.location !== location) onLocationChange?.(k.location);
    setShowKeepList(false);
  }

  function handleCancelEditKeep() {
    cart.resetCart();
    clearBuyer();
  }

  function handleBuyerSelect(p: LocalPelanggan) {
    setBuyerName(p.nama);
    setBuyerHp(p.no_hp ?? "");
    setPelangganId(p.id);
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden relative">
      {syncError && navigator.onLine && (
        <div className="bg-aurum-danger-soft border-b border-aurum-danger/40 px-4 py-2 flex-shrink-0">
          <p className="text-sm text-aurum-danger">Stok belum terbaru, mungkin kurang akurat.</p>
        </div>
      )}

      <div className="bg-aurum-bg px-3 pt-1 pb-1 flex items-center gap-2 flex-shrink-0">
        <div className="flex-1 min-w-0">
          <OneLineActions
            label="Aksi kasir"
            items={[
              ...(!cart.editingKeep && !exchange
                ? [
                    {
                      key: "keep",
                      label: "Keep",
                      count: keepList?.length ?? 0,
                      testId: "open-keep-btn",
                      onClick: () => setShowKeepList(true),
                    },
                    {
                      key: "tukar",
                      label: "Tukar Tambah",
                      testId: "start-tukar-tambah-btn",
                      onClick: () => setShowTukarTambah(true),
                    },
                  ]
                : []),
              {
                key: "gabungan",
                label: "Stok Semua Lokasi",
                pressed: cart.gabungan,
                onClick: cart.toggleGabungan,
              },
            ]}
          />
        </div>
        <div
          className="flex-none flex gap-0.5 bg-aurum-surface p-1 rounded-full"
          role="group"
          aria-label="Tampilan produk"
        >
          <button
            type="button"
            aria-pressed={!showPhotos}
            onClick={() => setShowPhotos(false)}
            className={`min-h-[36px] px-3 text-sm font-semibold rounded-full transition ${
              !showPhotos
                ? "bg-aurum-accent text-aurum-on-accent"
                : "text-aurum-text-muted hover:text-aurum-text"
            }`}
          >
            Teks
          </button>
          <button
            type="button"
            aria-pressed={showPhotos}
            onClick={() => setShowPhotos(true)}
            className={`min-h-[36px] px-3 text-sm font-semibold rounded-full transition ${
              showPhotos
                ? "bg-aurum-accent text-aurum-on-accent"
                : "text-aurum-text-muted hover:text-aurum-text"
            }`}
          >
            Foto
          </button>
        </div>
      </div>

      {cart.editingKeep ? (
        <div className="bg-aurum-accent-soft border-b border-aurum-accent/40 px-3 py-2 flex-shrink-0 flex items-center justify-between gap-2">
          <span className="text-sm text-aurum-accent min-w-0 truncate">
            Ubah keep {cart.editingKeep.buyer_name || "(tanpa nama)"}
          </span>
          <button
            type="button"
            data-testid="cancel-edit-keep-btn"
            onClick={handleCancelEditKeep}
            className="flex-shrink-0 min-h-[36px] px-2 text-sm font-semibold text-aurum-accent hover:underline"
          >
            Batal Ubah
          </button>
        </div>
      ) : exchange ? (
        <div className="bg-aurum-warning-soft border-b border-aurum-warning/40 px-3 py-2 flex-shrink-0 flex items-center justify-between gap-2">
          <span className="text-sm text-aurum-warning min-w-0 truncate">
            Tukar Tambah: retur {exchange.originalSale?.buyer_name || "(tanpa nama)"} · Rp{" "}
            {formatHarga(exchange.total)}
          </span>
          <button
            type="button"
            data-testid="cancel-exchange-btn"
            onClick={clearExchange}
            className="flex-shrink-0 min-h-[36px] px-2 text-sm font-semibold text-aurum-warning hover:underline"
          >
            Batal
          </button>
        </div>
      ) : null}

      <div className="flex flex-1 overflow-hidden">
        <div
          className={`flex flex-col flex-1 min-w-0 ${cart.showCart ? "hidden md:flex" : "flex"}`}
        >
          <div className="px-3 pt-3 pb-1 bg-aurum-bg flex-shrink-0">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, bahan, warna..."
              className="w-full bg-aurum-surface rounded-full px-5 py-3 min-h-12 text-base text-aurum-text focus:outline-none focus:ring-2 focus:ring-aurum-accent transition placeholder:text-aurum-text-muted"
            />
          </div>
          <div ref={productListRef} className="flex-1 overflow-y-auto">
            <ProductList
              products={filtered}
              showPhotos={showPhotos}
              location={location}
              loading={loading}
              gabungan={cart.gabungan}
              onAddItem={cart.openWarnaPanel}
            />
          </div>
        </div>

        <div
          className={`flex flex-col w-full md:w-80 lg:w-96 md:border-l border-aurum-border flex-shrink-0 ${
            cart.showCart ? "flex" : "hidden md:flex"
          }`}
        >
          <CartPanel
            cart={cart.cart}
            subtotal={cart.subtotal}
            diskon={cart.diskon}
            total={netTotal}
            totalItems={cart.totalItems}
            editingPrice={cart.editingPrice}
            buyerName={buyerName}
            buyerHp={buyerHp}
            pelangganId={pelangganId}
            onBuyerNameChange={(v) => {
              setBuyerName(v);
              setPelangganId(null);
            }}
            onBuyerSelect={handleBuyerSelect}
            showDiskon={cart.showDiskon}
            diskonInput={cart.diskonInput}
            diskonMode={cart.diskonMode}
            onToggleDiskon={() => cart.setShowDiskon(true)}
            onRemoveDiskon={cart.removeDiskon}
            onDiskonInputChange={cart.setDiskonInput}
            onDiskonModeChange={cart.setDiskonMode}
            onSetEditingPrice={cart.setEditingPrice}
            onSavePrice={cart.setItemHarga}
            onUpdateQty={(key, delta) => cart.updateQty(key, delta, products)}
            onRemoveItem={cart.removeItem}
            onEditWarnaItem={(item) => cart.editWarnaItem(item, products)}
            onReset={() => setConfirmClear(true)}
            onClose={() => cart.setShowCart(false)}
            saving={saving}
            onBayar={handleBayar}
            onKeep={handleKeep}
            savingKeep={savingKeep}
            keepLabel={cart.editingKeep ? "Simpan Keep" : "Keep"}
            bayarLabel={autoPrint ? "Bayar & Print" : "Bayar"}
            exchange={exchange}
          />
        </div>
      </div>

      {!cart.showCart && cart.totalItems > 0 && (
        <div className="md:hidden fixed inset-x-3 bottom-20 z-40 flex items-stretch gap-2">
          <button
            type="button"
            data-testid="open-cart-btn"
            aria-label="Buka keranjang"
            onClick={() => cart.setShowCart(true)}
            className="flex-1 min-w-0 min-h-[56px] rounded-full bg-aurum-dock text-white px-4 shadow-xl flex items-center gap-2 text-left"
          >
            <ShoppingBag size={20} aria-hidden="true" className="flex-shrink-0 text-aurum-lime" />
            <span className="bg-aurum-lime text-aurum-on-tile font-bold px-2 py-0.5 rounded-full text-sm flex-shrink-0">
              {cart.totalItems}
            </span>
            <span className="text-base font-semibold truncate">
              Rp {formatHarga(netTotal) || "0"}
            </span>
          </button>
          {!cart.editingKeep && !exchange && (
            <Button
              size="lg"
              variant="highlight"
              data-testid="quick-bayar-btn"
              onClick={handleBayar}
              loading={saving}
              className="flex-shrink-0 shadow-xl"
            >
              {autoPrint ? "Bayar & Print" : "Bayar"}
            </Button>
          )}
        </div>
      )}

      <WarnaPanel
        warnaPanel={cart.warnaPanel}
        selectedWarna={cart.selectedWarna}
        location={location}
        gabungan={cart.gabungan}
        selectedBreakdown={cart.selectedBreakdown}
        onClose={cart.closeWarnaPanel}
        onConfirm={cart.confirmWarna}
        onSelectAll={cart.selectFullSeri}
        onReset={() => cart.setSelectedWarna({})}
        onSetWarna={(w, qty) => cart.setSelectedWarna((prev) => ({ ...prev, [w]: qty }))}
        onSetWarnaLoc={cart.setWarnaLoc}
      />

      {showTukarTambah && (
        <TukarTambahModal
          onClose={() => setShowTukarTambah(false)}
          onConfirm={(ex) => {
            startExchange(ex);
            setBuyerName(ex.originalSale?.buyer_name ?? "");
            setBuyerHp(ex.originalSale?.buyer_hp ?? "");
            setPelangganId(ex.originalSale?.pelanggan_id ?? null);
            setShowTukarTambah(false);
          }}
        />
      )}

      {confirmClear && (
        <ClearCartConfirm
          itemCount={cart.cart.length}
          hasExchange={!!exchange}
          onClose={() => setConfirmClear(false)}
          onConfirm={() => {
            if (cart.editingKeep || exchange) clearBuyer();
            cart.resetCart();
            setConfirmClear(false);
          }}
        />
      )}

      {showKeepList && (
        <KeepListModal
          onClose={() => setShowKeepList(false)}
          onPaid={() => onSaleCreated?.()}
          onEdit={handleEditKeep}
          cartHasItems={cart.cart.length > 0}
          editingKeepId={cart.editingKeep?.id}
        />
      )}

      {confirmKeepLocation && (
        <KeepLocationModal
          currentLocation={location}
          onConfirm={handleConfirmKeepLocation}
          onCancel={() => setConfirmKeepLocation(false)}
        />
      )}

      {struk && <Struk sale={struk} autoPrint={strukAutoPrint} onClose={() => setStruk(null)} />}

      <BackToTop scrollEl={productListRef} className="left-4" threshold={150} />
    </div>
  );
}
