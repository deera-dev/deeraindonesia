import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { toast, useToastStore } from "@deera/shared/features/toast/hooks";
import { errorHint, friendlyError } from "@deera/shared/lib/friendlyError";
import { LOCATIONS } from "@deera/shared/lib/marketDay";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import type { LocalSale } from "../../lib/db";
import { useTransactionNotification } from "../../shared/hooks/useTransactionNotification";
import { localDateStr } from "../../shared/lib/localDate";
import { allocateAcrossLocations, getStokAllLocations } from "../../shared/lib/salesUtils";
import type {
  PosLocation,
  PosProduct,
  ProductVariant,
  SaleItem,
  StokBreakdown,
  WarnaQty,
} from "../../shared/types";
import type { KeepOrder } from "../keep/schema";
import { addPelanggan, searchPelanggan } from "../pelanggan";
import {
  isSaleSynced,
  isSaleUnchanged,
  newClientRef,
  useCreateRetur,
  useCreateSale,
} from "../penjualan";
import type {
  CartItem,
  ExchangeInput,
  KasirStruk,
  LocationQtyMap,
  SizeDraft,
  WarnaPanelState,
} from "./schema";
import { useKasirDraftStore, useKasirViewStore } from "./store";
import {
  addSeriToLine,
  breakdownArrToMap,
  draftQty,
  draftToWarna,
  itemQty,
  lineDraft,
  lineKey,
  nextSeri,
  sameDraft,
} from "./utils";

export function useKasirView() {
  const showPhotos = useKasirViewStore((s) => s.showPhotos);
  const setShowPhotos = useKasirViewStore((s) => s.setShowPhotos);
  return { showPhotos, setShowPhotos };
}

interface AddUndo {
  toastId: number;
  after: CartItem[];
}

function dropUndo(ref: RefObject<AddUndo | null>) {
  if (ref.current) useToastStore.getState().remove(ref.current.toastId);
  ref.current = null;
}

export function useExchange() {
  const exchange = useKasirDraftStore((s) => s.exchange);
  const setExchange = useKasirDraftStore((s) => s.setExchange);
  return {
    exchange,
    startExchange: (picked: ExchangeInput) => setExchange({ ...picked, clientRef: newClientRef() }),
    clearExchange: () => setExchange(null),
  };
}

export function useCart(location: PosLocation) {
  const cart = useKasirDraftStore((s) => s.cart);
  const setCart = useKasirDraftStore((s) => s.setCart);

  const [editingPrice, setEditingPrice] = useState<string | null>(null);

  const [showCart, setShowCart] = useState(false);

  const [warnaPanel, setWarnaPanel] = useState<WarnaPanelState | null>(null);
  const [selectedWarna, setSelectedWarna] = useState<Record<string, number>>({});

  const [gabungan, setGabungan] = useState(false);
  const [selectedBreakdown, setSelectedBreakdown] = useState<Record<string, LocationQtyMap>>({});
  const [otherSizes, setOtherSizes] = useState<Record<string, SizeDraft>>({});
  const undoRef = useRef<AddUndo | null>(null);

  const showDiskon = useKasirDraftStore((s) => s.showDiskon);
  const setShowDiskon = useKasirDraftStore((s) => s.setShowDiskon);
  const diskonInput = useKasirDraftStore((s) => s.diskonInput);
  const setDiskonInput = useKasirDraftStore((s) => s.setDiskonInput);
  const diskonMode = useKasirDraftStore((s) => s.diskonMode);
  const setDiskonMode = useKasirDraftStore((s) => s.setDiskonMode);
  const editingKeep = useKasirDraftStore((s) => s.editingKeep);

  const subtotal = cart.reduce((s, i) => s + i.harga * itemQty(i), 0);
  const totalItems = cart.reduce((s, i) => s + itemQty(i), 0);

  const diskon = useMemo(() => {
    const raw = parseInt(diskonInput.replace(/\D/g, "")) || 0;
    if (!showDiskon || raw === 0) return 0;
    if (diskonMode === "persen") return Math.round((subtotal * Math.min(raw, 100)) / 100);
    return Math.min(raw, subtotal);
  }, [showDiskon, diskonInput, diskonMode, subtotal]);

  const total = subtotal - diskon;

  function toggleGabungan() {
    setGabungan((v) => !v);
  }

  function openWarnaPanel(product: PosProduct, variant: ProductVariant) {
    if (!product.warna?.length) {
      _addSimple(product, variant);
      return;
    }
    showWarnaPanel(product, variant);
  }

  function showWarnaPanel(product: PosProduct, variant: ProductVariant) {
    const drafts = cartDrafts(product);
    setOtherSizes(drafts);
    showDraft(drafts[variant.size]);
    setWarnaPanel({ product, variant });
  }

  function showDraft(draft: SizeDraft | undefined) {
    setSelectedWarna(draft?.warna ?? {});
    setSelectedBreakdown(draft?.breakdown ?? {});
  }

  function cartDrafts(product: PosProduct): Record<string, SizeDraft> {
    return Object.fromEntries(
      cart.filter((i) => i.kode === product.kode).map((i) => [i.size, lineDraft(i)]),
    );
  }

  const panelDrafts: Record<string, SizeDraft> = warnaPanel
    ? {
        ...otherSizes,
        [warnaPanel.variant.size]: { warna: selectedWarna, breakdown: selectedBreakdown },
      }
    : {};
  const panelQty = Object.fromEntries(
    Object.entries(panelDrafts).map(([size, draft]) => [size, draftQty(draft)]),
  );

  function selectSize(variant: ProductVariant) {
    if (!warnaPanel) return;
    setOtherSizes(panelDrafts);
    showDraft(panelDrafts[variant.size]);
    setWarnaPanel({ product: warnaPanel.product, variant });
  }

  function closeWarnaPanel() {
    setWarnaPanel(null);
    setOtherSizes({});
    showDraft(undefined);
  }

  function selectFullSeri() {
    if (!warnaPanel) return;
    const { product, variant } = warnaPanel;
    const draft = { warna: selectedWarna, breakdown: selectedBreakdown };
    showDraft(nextSeri(product, variant.size, draft, { location, gabungan }));
  }

  function setWarnaLoc(warnaName: string, loc: PosLocation, qty: number) {
    const clamped = Math.max(0, qty);
    const bd: LocationQtyMap = { ...(selectedBreakdown[warnaName] ?? {}), [loc]: clamped };
    const total = LOCATIONS.reduce((s, l) => s + (bd[l] ?? 0), 0);
    setSelectedBreakdown((prev) => ({ ...prev, [warnaName]: bd }));
    setSelectedWarna((prev) => ({ ...prev, [warnaName]: total }));
  }

  function newLine(product: PosProduct, variant: ProductVariant, warna: WarnaQty[]): CartItem {
    return {
      key: lineKey(product.kode, variant.size),
      kode: product.kode,
      size: variant.size,
      harga: variant.harga,
      hpp: product.hpp ?? 0,
      warna,
      qty: null,
      image: product.image,
    };
  }

  function putLine(key: string, entry: CartItem | null) {
    setCart((prev) => {
      if (!entry) return prev.filter((i) => i.key !== key);
      return prev.some((i) => i.key === key)
        ? prev.map((i) => (i.key === key ? entry : i))
        : [...prev, entry];
    });
  }

  function confirmWarna() {
    if (!warnaPanel) return;
    const { product, variant } = warnaPanel;
    const before = cartDrafts(product);
    const changed = Object.keys(panelDrafts).filter(
      (size) => !sameDraft(panelDrafts[size]!, before[size] ?? lineDraft(undefined), gabungan),
    );
    for (const size of changed.length ? changed : [variant.size]) {
      const sizeVariant =
        size === variant.size ? variant : product.variants?.find((v) => v.size === size);
      const warna = draftToWarna(panelDrafts[size]!, { location, gabungan });
      if (!sizeVariant) continue;
      putLine(
        lineKey(product.kode, size),
        warna.length ? newLine(product, sizeVariant, warna) : null,
      );
    }
    closeWarnaPanel();
  }

  function removePanelItem() {
    if (!warnaPanel) return;
    removeItem(lineKey(warnaPanel.product.kode, warnaPanel.variant.size));
    closeWarnaPanel();
  }

  useEffect(() => {
    if (undoRef.current && undoRef.current.after !== cart) dropUndo(undoRef);
  }, [cart]);

  function addSeri(product: PosProduct, variant: ProductVariant) {
    const before = useKasirDraftStore.getState().cart;
    if (!product.warna?.length) {
      _addSimple(product, variant);
    } else {
      const key = lineKey(product.kode, variant.size);
      const line = before.find((i) => i.key === key);
      const warna = addSeriToLine(product, variant.size, line, { location, gabungan });
      if (!warna) {
        toast.warn(`Stok ${product.kode} ${variant.size} sudah masuk keranjang semua.`);
        return;
      }
      putLine(key, line ? { ...line, warna } : newLine(product, variant, warna));
    }
    const after = useKasirDraftStore.getState().cart;
    const count = (items: CartItem[]) => items.reduce((s, i) => s + itemQty(i), 0);
    dropUndo(undoRef);
    const toastId = toast.undo(
      `${product.kode} ${variant.size}, ${count(after) - count(before)} pcs masuk`,
      () => {
        // Only while nothing else changed: a paid or edited cart must not come back.
        if (useKasirDraftStore.getState().cart === after) setCart(before);
      },
    );
    undoRef.current = { toastId, after };
  }

  function editWarnaItem(item: CartItem, products: PosProduct[]) {
    const product = products.find((p) => p.kode === item.kode);
    if (!product) return;
    const variant = (product.variants ?? []).find((v) => v.size === item.size);
    if (!variant) return;
    showWarnaPanel(product, variant);
  }

  function updateQty(key: string, delta: number, products?: PosProduct[]) {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.key !== key || i.warna) return i;
          const newQty = Math.max(0, (i.qty ?? 0) + delta);
          let breakdown: StokBreakdown[];
          if (!gabungan) {
            breakdown = newQty > 0 ? [{ location, qty: newQty }] : [];
          } else {
            const product = products?.find((p) => p.kode === i.kode);
            const stokByLoc = product
              ? getStokAllLocations(product, i.size, "_")
              : breakdownArrToMap(i.breakdown);
            breakdown = allocateAcrossLocations({
              stokByLoc,
              primaryLocation: location,
              currentBreakdown: i.breakdown ?? [],
              want: newQty,
            });
          }
          return { ...i, qty: newQty, breakdown };
        })
        .filter((i) => itemQty(i) > 0),
    );
  }

  function setItemHarga(key: string, newHarga: number) {
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, harga: newHarga } : i)));
    setEditingPrice(null);
  }

  function removeItem(key: string) {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }

  function resetCart() {
    useKasirDraftStore.getState().resetDraft();
    setShowCart(false);
  }

  function loadKeep({
    keep,
    items,
    gabungan: useGabungan = false,
  }: {
    keep: Pick<KeepOrder, "id" | "discount" | "buyer_name" | "buyer_hp" | "pelanggan_id">;
    items: CartItem[];
    gabungan?: boolean;
  }) {
    const discount = keep.discount ?? 0;
    useKasirDraftStore.setState({
      cart: items,
      showDiskon: discount > 0,
      diskonInput: discount > 0 ? String(discount) : "",
      diskonMode: "rp",
      exchange: null,
      editingKeep: {
        id: keep.id,
        buyer_name: keep.buyer_name ?? null,
        buyer_hp: keep.buyer_hp ?? null,
        pelanggan_id: keep.pelanggan_id ?? null,
      },
    });
    setGabungan(useGabungan);
    setEditingPrice(null);
    setShowCart(true);
  }

  function removeDiskon() {
    setShowDiskon(false);
    setDiskonInput("");
  }

  function getPayloadItems(): SaleItem[] {
    return cart.map(({ key: _k, image: _img, ...rest }) => rest);
  }

  function _addSimple(product: PosProduct, variant: ProductVariant) {
    const key = `${product.kode}-${variant.size}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        const current = next[idx] as CartItem;
        const newQty = (current.qty ?? 0) + 1;
        const breakdown = gabungan
          ? allocateAcrossLocations({
              stokByLoc: getStokAllLocations(product, variant.size, "_"),
              primaryLocation: location,
              currentBreakdown: current.breakdown ?? [],
              want: newQty,
            })
          : [{ location, qty: newQty }];
        next[idx] = { ...current, qty: newQty, breakdown };
        return next;
      }
      const breakdown = gabungan
        ? allocateAcrossLocations({
            stokByLoc: getStokAllLocations(product, variant.size, "_"),
            primaryLocation: location,
            currentBreakdown: [],
            want: 1,
          })
        : [{ location, qty: 1 }];
      return [
        ...prev,
        {
          key,
          kode: product.kode,
          size: variant.size,
          harga: variant.harga,
          hpp: product.hpp ?? 0,
          qty: 1,
          warna: null,
          image: product.image,
          breakdown,
        },
      ];
    });
  }

  return {
    cart,
    editingPrice,
    setEditingPrice,
    showCart,
    setShowCart,
    warnaPanel,
    selectedWarna,
    setSelectedWarna,
    gabungan,
    setGabungan,
    toggleGabungan,
    selectedBreakdown,
    setWarnaLoc,
    showDiskon,
    setShowDiskon,
    diskonInput,
    setDiskonInput,
    diskonMode,
    setDiskonMode,
    subtotal,
    diskon,
    total,
    totalItems,
    openWarnaPanel,
    closeWarnaPanel,
    selectFullSeri,
    selectSize,
    panelQty,
    confirmWarna,
    removePanelItem,
    addSeri,
    editWarnaItem,
    updateQty,
    setItemHarga,
    removeItem,
    resetCart,
    editingKeep,
    loadKeep,
    removeDiskon,
    getPayloadItems,
  };
}

export function useCheckout({
  cart,
  location,
  buyerName,
  buyerHp,
  pelangganId,
  setPelangganId,
  exchange = null,
  onExchangeApplied,
}: {
  cart: ReturnType<typeof useCart>;
  location: PosLocation;
  buyerName: string;
  buyerHp: string;
  pelangganId: string | null;
  setPelangganId: (id: string) => void;
  exchange?: ExchangeInput | null;
  onExchangeApplied?: () => void;
}) {
  const createSale = useCreateSale();
  const createRetur = useCreateRetur();
  const { user } = useAuth();
  const { notifyTransaction } = useTransactionNotification();
  const [saving, setSaving] = useState(false);
  const bayarInFlightRef = useRef(false);

  async function bayar() {
    if (!cart.cart.length) return null;
    if (bayarInFlightRef.current) return null;
    bayarInFlightRef.current = true;
    setSaving(true);

    const pickedSale = exchange?.pickedSale ?? exchange?.originalSale;
    if (pickedSale && !(await isSaleUnchanged(pickedSale).catch(() => true))) {
      toast.error(
        "Transaksi asal Tukar Tambah ini sudah diubah atau dihapus. Tekan Batal di baris Tukar Tambah, lalu pilih ulang barang returnya.",
      );
      bayarInFlightRef.current = false;
      setSaving(false);
      return null;
    }

    const payloadItems = cart.getPayloadItems();
    const { total, diskon, subtotal } = cart;

    let resolvedPelangganId = pelangganId;
    if (buyerName.trim() && !pelangganId) {
      try {
        const existing = await searchPelanggan(buyerName.trim());
        const exactMatch = existing.find(
          (p: { nama: string }) => p.nama.toLowerCase() === buyerName.trim().toLowerCase(),
        );
        if (exactMatch) {
          resolvedPelangganId = exactMatch.id;
          setPelangganId(exactMatch.id);
        } else {
          const np = await addPelanggan({
            nama: buyerName.trim().toUpperCase(),
            no_hp: buyerHp.trim() || null,
          });
          resolvedPelangganId = np.id;
          setPelangganId(np.id);
        }
      } catch (err) {
        toast.error(
          `Transaksi tetap tersimpan, tapi "${buyerName.trim()}" belum tersimpan sebagai pelanggan. ${errorHint(err)}`,
        );
      }
    }

    let struk: KasirStruk | null = null;
    let returDone = false;
    try {
      if (exchange) {
        await createRetur({
          originalSale: exchange.originalSale as LocalSale,
          items: exchange.items,
          total: exchange.total,
          clientRef: exchange.clientRef,
        });
        returDone = true;
      }

      const localId = await createSale({
        items: payloadItems,
        total,
        discount: diskon,
        buyerName,
        buyerHp,
        pelangganId: resolvedPelangganId,
        location,
        stokAdjustments: undefined,
      });

      const now = new Date();
      if (exchange) {
        struk = {
          date: localDateStr(now),
          created_at: now.toISOString(),
          type: "tukar_tambah",
          location,
          buyer_name: buyerName || null,
          buyer_hp: buyerHp || null,
          created_by_name: displayName(user),
          items: [
            ...payloadItems.map((i) => ({ ...i, isRetur: false })),
            ...exchange.items.map((i) => ({ ...i, isRetur: true })),
          ],
          discount: diskon,
          saleSubtotal: subtotal,
          returTotal: exchange.total,
          total: total - exchange.total,
        };
      } else {
        struk = {
          date: localDateStr(now),
          created_at: now.toISOString(),
          type: "sale",
          location,
          buyer_name: buyerName || null,
          buyer_hp: buyerHp || null,
          created_by_name: displayName(user),
          items: payloadItems,
          discount: diskon,
          total,
        };
      }

      cart.resetCart();
      onExchangeApplied?.();
      const netMsg = exchange ? total - exchange.total : total;
      const terkirim = await isSaleSynced(localId);
      toast.success(
        netMsg < 0
          ? `Tukar Tambah dicatat — kembalikan Rp ${Math.abs(netMsg).toLocaleString("id-ID")} ke pembeli.${terkirim ? "" : " Dikirim saat online."}`
          : terkirim
            ? `Transaksi Rp ${netMsg.toLocaleString("id-ID")} berhasil dicatat!`
            : "Tersimpan, dikirim saat online.",
      );
      notifyTransaction({ total: netMsg, itemCount: payloadItems.length, buyerName });
    } catch (err) {
      if (returDone) {
        toast.error(
          `Retur sudah dicatat dan stok sudah kembali, tapi transaksi pembelian baru gagal. Buat transaksi baru untuk barang penggantinya. ${errorHint(err)}`,
        );
        onExchangeApplied?.();
      } else {
        toast.error(friendlyError("mencatat transaksi", err));
      }
    }
    bayarInFlightRef.current = false;
    setSaving(false);
    return struk;
  }

  return { bayar, saving };
}
