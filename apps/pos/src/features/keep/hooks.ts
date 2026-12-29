import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { useTransactionNotification } from "../../shared/hooks/useTransactionNotification";
import type { PosLocation, SaleItem, StokAdjustment } from "../../shared/types";
import { addPelanggan, searchPelanggan } from "../pelanggan";
import { useAdjustStokOnly, useCreateSale, useReverseStokAdjustments } from "../penjualan";
import {
  useCancelKeepMutation,
  useCreateKeepMutation,
  useMarkKeepPaidMutation,
  useMarkKeepTerkirimMutation,
  useUpdateKeepMutation,
} from "./queries";
import type { KeepOrder, KeepStruk } from "./schema";
import { buildKeepStruk } from "./utils";

export { useKeepOrdersQuery } from "./queries";
export {
  buildKeepStruk,
  fmtKeepTanggal,
  groupKeeps,
  keepPcs,
  keepToCartItems,
  keepUsesOtherLocations,
} from "./utils";

import { errorHint, friendlyError } from "@deera/shared/lib/friendlyError";

interface PelangganInput {
  buyerName?: string | null;
  buyerHp?: string | null;
  pelangganId?: string | null;
  setPelangganId?: ((id: string) => void) | null;
}

interface KeepCart {
  cart: unknown[];
  total: number;
  diskon: number;
  getPayloadItems: () => SaleItem[];
  resetCart: () => void;
}

async function resolvePelangganId({
  buyerName,
  buyerHp,
  pelangganId,
  setPelangganId,
}: PelangganInput): Promise<string | null | undefined> {
  const nama = (buyerName ?? "").trim();
  if (!nama || pelangganId) return pelangganId;
  try {
    const existing = await searchPelanggan(nama);
    const exact = existing.find(
      (p: { nama: string }) => p.nama.toLowerCase() === nama.toLowerCase(),
    );
    const p =
      exact ??
      (await addPelanggan({
        nama: nama.toUpperCase(),
        no_hp: (buyerHp ?? "").trim() || null,
      }));
    setPelangganId?.(p.id);
    return p.id;
  } catch (err) {
    toast.error(
      `Keep tetap tersimpan, tapi "${nama}" belum tersimpan sebagai pelanggan. ${errorHint(err)}`,
    );
    return pelangganId;
  }
}

export function useKeepCheckout({
  cart,
  location,
  buyerName,
  buyerHp,
  pelangganId,
  setPelangganId,
  editingKeep = null,
}: PelangganInput & {
  cart: KeepCart;
  location: PosLocation;
  editingKeep?: Pick<KeepOrder, "id"> | null;
}) {
  const createMutation = useCreateKeepMutation();
  const updateMutation = useUpdateKeepMutation();
  const markPaid = useMarkKeepPaidMutation();
  const [saving, setSaving] = useState(false);

  // Saran admin (November 2026): dropdown "Pasar" di atas dipakai dobel utk
  // "saya lagi di mana sekarang" DAN "keep ini utk lokasi mana" — gampang
  // kebawa nyangkut dari aksi sebelumnya (mis. abis edit keep lokasi lain).
  // `locationOverride` dipakai dari dialog konfirmasi lokasi keep BARU
  // (KeepLocationModal) supaya tidak diam-diam ikut `location` yang
  // kebetulan masih nyangkut; mode edit tetap pakai `location` biasa (sudah
  // disinkronkan saat keep dimuat ke cart).
  async function simpanKeep({
    location: locationOverride,
  }: {
    location?: PosLocation;
  } = {}): Promise<KeepStruk | null> {
    if (!cart.cart.length) return null;
    setSaving(true);
    try {
      const items = cart.getPayloadItems();
      const resolvedId = await resolvePelangganId({
        buyerName,
        buyerHp,
        pelangganId,
        setPelangganId,
      });
      const effectiveLocation = locationOverride ?? location;
      const fields = {
        items,
        total: cart.total,
        discount: cart.diskon,
        buyerName,
        buyerHp,
        pelangganId: resolvedId,
        location: effectiveLocation,
      };
      const row = editingKeep
        ? await updateMutation.mutateAsync({ id: editingKeep.id, ...fields })
        : await createMutation.mutateAsync(fields);
      cart.resetCart();
      toast.success(
        editingKeep
          ? "Keep diperbarui (belum dibayar)."
          : "Keranjang disimpan sebagai keep (belum dibayar).",
      );
      return buildKeepStruk(row);
    } catch (err) {
      toast.error(friendlyError("menyimpan keep", err));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function tandaiKeepLunas(id: string) {
    try {
      await markPaid.mutateAsync(id);
    } catch (err) {
      toast.error(
        `Pembayaran tercatat, tapi keep belum ditandai lunas. Batalkan keep ini secara manual supaya tidak dobel. ${errorHint(err)}`,
      );
    }
  }

  return { simpanKeep, tandaiKeepLunas, saving };
}

// Keep harus ditandai "terkirim" dulu (lihat useKeepFulfillment) sebelum
// bisa dibayar — stok sudah dikurangi sejak terkirim, jadi di sini
// createSale dipanggil dgn skipStockAdjustment supaya tidak dikurangi
// dobel; stok_adjustments disalin persis dari yang diterapkan saat
// terkirim (penting utk retur nanti tetap ke lokasi yang benar).
export function usePayKeep() {
  const { user } = useAuth();
  const createSale = useCreateSale();
  const markPaid = useMarkKeepPaidMutation();
  const { notifyTransaction } = useTransactionNotification();
  const [payingId, setPayingId] = useState<string | null>(null);

  async function payKeep(keep: KeepOrder): Promise<KeepStruk | null> {
    if (keep.status !== "terkirim") {
      toast.error('Keep harus ditandai "Dikirim" dulu sebelum bisa dibayar.');
      return null;
    }
    if ((keep.total ?? 0) < 0) {
      toast.error(
        "Total keep ini minus karena diskonnya kebesaran. Batalkan keep ini, lalu buat ulang dengan diskon yang benar.",
      );
      return null;
    }
    setPayingId(keep.id);
    try {
      await createSale({
        items: keep.items as SaleItem[],
        total: keep.total as number,
        discount: keep.discount ?? 0,
        buyerName: keep.buyer_name,
        buyerHp: keep.buyer_hp,
        pelangganId: keep.pelanggan_id,
        location: keep.location,
        skipStockAdjustment: true,
        stokAdjustments: keep.stok_adjustments ?? [],
      });
    } catch (err) {
      toast.error(friendlyError("mencatat pembayaran", err));
      setPayingId(null);
      return null;
    }
    try {
      await markPaid.mutateAsync(keep.id);
    } catch (err) {
      toast.error(
        `Pembayaran tercatat, tapi keep belum ditandai lunas. Batalkan keep ini secara manual supaya tidak dobel. ${errorHint(err)}`,
      );
    }
    toast.success(
      `Keep ${keep.buyer_name || ""} lunas — Rp ${(keep.total ?? 0).toLocaleString("id-ID")} dicatat!`.replace(
        "  ",
        " ",
      ),
    );
    notifyTransaction({
      total: keep.total ?? 0,
      itemCount: (keep.items ?? []).length,
      buyerName: keep.buyer_name,
    });
    setPayingId(null);
    return buildKeepStruk(keep, { paid: true, cashierName: displayName(user) });
  }

  return { payKeep, payingId };
}

// Keep ditandai "terkirim" begitu barangnya benar2 diambil/dikirim ke
// pembeli — walaupun belum dibayar, karena fisiknya memang sudah tidak
// ada lagi di lokasi itu sejak saat ini (bukan baru nanti pas dibayar).
// Ini mencegah stok opname "salah" menghitung barang yang sudah
// disisihkan tapi belum dibayar sebagai masih ada di rak.
export function useKeepFulfillment() {
  const adjustStokOnly = useAdjustStokOnly();
  const reverseStokAdjustments = useReverseStokAdjustments();
  const markTerkirim = useMarkKeepTerkirimMutation();
  const cancelMutation = useCancelKeepMutation();
  const [processingId, setProcessingId] = useState<string | null>(null);

  async function kirimKeep(keep: KeepOrder) {
    setProcessingId(keep.id);
    try {
      const adjs: StokAdjustment[] = await adjustStokOnly({
        items: keep.items as SaleItem[],
        location: keep.location as PosLocation,
        sign: -1,
      });
      await markTerkirim.mutateAsync({ id: keep.id, stokAdjustments: adjs });
      toast.success("Keep ditandai terkirim — stok sudah dikurangi.");
    } catch (err) {
      toast.error(friendlyError("menandai keep terkirim", err));
    } finally {
      setProcessingId(null);
    }
  }

  async function batalkanKeep(keep: KeepOrder) {
    setProcessingId(keep.id);
    try {
      if (keep.status === "terkirim" && keep.stok_adjustments?.length) {
        await reverseStokAdjustments(keep.stok_adjustments);
      }
      await cancelMutation.mutateAsync(keep.id);
      toast.success(
        keep.status === "terkirim" ? "Keep dibatalkan, stok dikembalikan." : "Keep dibatalkan.",
      );
    } catch (err) {
      toast.error(friendlyError("membatalkan keep", err));
    } finally {
      setProcessingId(null);
    }
  }

  return { kirimKeep, batalkanKeep, processingId };
}
