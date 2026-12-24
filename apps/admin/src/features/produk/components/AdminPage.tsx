import BackToTop from "@deera/shared/components/BackToTop";
import LogoutConfirmModal from "@deera/shared/components/LogoutConfirmModal";
import { signOut, useAuth } from "@deera/shared/features/auth/hooks";
import { useKeepQtyByKode } from "@deera/shared/features/keep/hooks";
import { useInvalidateProducts, useProducts } from "@deera/shared/features/products/hooks";
import type { Product } from "@deera/shared/features/products/schema";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { supabase } from "@deera/shared/lib/supabase";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import { logHistory } from "../../history/hooks";
import { NotifBell } from "../../notifikasi";
import {
  useDeleteProductCascade,
  useKodeBelumKePasar,
  useProductBadges,
  useProductFilter,
  usePushNotification,
  useSoldQtyMap,
  useStokMap,
  useToggleProductDiscontinued,
} from "../hooks";
import { BADGE_META, BADGE_ORDER, filterAndSortProducts, shareProductViaWA } from "../utils";
import BulkSaveImageModal from "./BulkSaveImageModal";
import BulkShareModal from "./BulkShareModal";
import ProductCard from "./ProductCard";
import ProductDetailModal from "./ProductDetailModal";
import ProductFilterModal from "./ProductFilterModal";
import ProductForm from "./ProductForm";

interface TransferNotif {
  created_by: string;
  created_by_name: string;
  status: string;
  from_location: string;
  to_location: string;
  items: Array<{ qty: number }>;
}

const EMPTY_STOK = { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };

export default function AdminPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { products, loading, error } = useProducts();
  const invalidateProducts = useInvalidateProducts();
  usePushNotification();

  const { stokMap, reload: reloadStok } = useStokMap();
  const belumKePasarMap = useKodeBelumKePasar();
  const keepQtyMap = useKeepQtyByKode() as Record<string, number>;
  const soldQtyMap = useSoldQtyMap();
  const badges = useProductBadges();
  const deleteProductCascade = useDeleteProductCascade();
  const toggleProductDiscontinued = useToggleProductDiscontinued();
  const {
    applied: appliedFilter,
    draft: draftFilter,
    isModalOpen,
    openModal,
    closeModal,
    setDraft,
    applyDraft,
    resetAll: resetFilters,
    hasActiveFilter,
  } = useProductFilter();

  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [transferNotif, setTransferNotif] = useState<TransferNotif | null>(null);
  const [bulkShareOpen, setBulkShareOpen] = useState(false);
  const [bulkSaveImageOpen, setBulkSaveImageOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useBackButtonClose(!!deleteTarget, () => !deleting && setDeleteTarget(null));

  useEffect(() => {
    const channel = supabase
      .channel("admin-transfer-notif")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "transfers" },
        (payload: { new: TransferNotif }) => {
          const t = payload.new;
          if (t.status === "pending" && t.created_by !== user?.email) {
            setTransferNotif(t);
            setTimeout(() => setTransferNotif(null), 12000);
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.email]);

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
    navigate({ to: "/login", replace: true });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const kode = deleteTarget.kode;
    setDeleting(true);
    try {
      await deleteProductCascade(kode);
      await logHistory({
        action: "hapus",
        category: "produk",
        kode: deleteTarget.kode,
        nama: deleteTarget.nama,
        snapshot: deleteTarget,
        before: deleteTarget,
      });
      invalidateProducts();
      setDeleteTarget(null);
      reloadStok();
      toast.success(`${kode} berhasil dihapus.`);
    } catch (e: unknown) {
      toast.error(`Gagal hapus produk: ${(e as Error)?.message}`);
    } finally {
      setDeleting(false);
    }
  }

  async function handleToggleDiscontinued(product: Product, nextDiscontinued: boolean) {
    await toggleProductDiscontinued(product.kode, nextDiscontinued, product);
    invalidateProducts();
    setEditing(null);
    toast.success(
      nextDiscontinued
        ? `${product.kode} ditandai sold out permanen — disembunyikan dari list aktif.`
        : `${product.kode} diaktifkan kembali.`,
    );
  }

  async function handleShareWA(product: Product) {
    try {
      const { method } = await shareProductViaWA(product);
      if (method === "share-file" || method === "share-text") {
        setCopied(product.kode);
        setTimeout(() => setCopied(null), 3000);
      }
    } catch {}
  }

  function handleBulkShared(count: number) {
    toast.success(`${count} produk berhasil dibagikan.`);
  }

  function handleBulkImagesSaved(count: number) {
    toast.success(`${count} gambar berhasil diunduh.`);
  }

  const displayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Admin";

  const allWarna = useMemo(() => {
    const set = new Set<string>();
    (products ?? []).forEach((p) => (p.warna ?? []).forEach((w) => set.add(w)));
    return [...set].sort();
  }, [products]);

  const [badgeFilter, setBadgeFilter] = useState<string | null>(null);
  const sortedAll = useMemo(
    () =>
      filterAndSortProducts(products ?? [], appliedFilter, {
        stokMap,
        soldQtyMap,
        search,
        belumKePasarMap,
      }),
    [products, appliedFilter, stokMap, soldQtyMap, search, belumKePasarMap],
  );
  const sorted = useMemo(() => {
    if (!badgeFilter) return sortedAll;
    return sortedAll.filter((p) =>
      badgeFilter === "any" ? !!badges[p.kode] : badges[p.kode] === badgeFilter,
    );
  }, [sortedAll, badgeFilter, badges]);

  const previewCount = useMemo(
    () =>
      isModalOpen
        ? filterAndSortProducts(products ?? [], draftFilter, {
            stokMap,
            soldQtyMap,
            search,
            belumKePasarMap,
          }).length
        : 0,
    [isModalOpen, products, draftFilter, stokMap, soldQtyMap, search, belumKePasarMap],
  );

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <div className="flex items-center justify-between gap-3 px-4 py-4 md:px-8">
          <div className="min-w-0">
            <h1 className="font-display text-aurum-accent text-2xl leading-none">DEERA</h1>
            <p className="mt-1 font-body text-xs tracking-[0.15em] text-aurum-text-muted uppercase truncate">
              {displayName} &middot; {products?.length ?? 0} Produk
            </p>
          </div>
          <div className="flex items-center gap-2">
            <NotifBell />
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="px-4 py-2.5 font-body text-sm tracking-[0.15em] uppercase text-aurum-text-muted border-2 border-aurum-border hover:text-aurum-danger hover:border-aurum-danger/30 transition"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="px-3 py-4 md:px-8 md:py-6">
        {loading && (
          <p className="font-body text-base text-aurum-text-muted tracking-[0.2em] text-center py-20">
            Memuat produk...
          </p>
        )}
        {error && <p className="font-body text-base text-aurum-danger py-10">{error.message}</p>}

        {!loading && !error && (
          <>
            {(products?.length ?? 0) > 0 && (
              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openModal}
                      aria-label={hasActiveFilter ? `Filter (${sorted.length})` : "Filter"}
                      title="Filter"
                      className={`relative flex-shrink-0 w-11 h-11 flex items-center justify-center border-2 transition ${
                        hasActiveFilter
                          ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                          : "bg-aurum-surface border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent"
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" />
                      </svg>
                      {hasActiveFilter && (
                        <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-aurum-surface border-2 border-aurum-accent text-aurum-accent text-[10px] font-bold flex items-center justify-center">
                          {sorted.length}
                        </span>
                      )}
                    </button>
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-xs font-body tracking-[0.1em] uppercase text-aurum-text-muted hover:text-aurum-danger underline"
                      >
                        Hapus Filter
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari kode, nama, bahan..."
                    className="flex-1 min-w-0 h-11 bg-aurum-surface border-2 border-aurum-border px-4 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition font-body placeholder:text-aurum-text-muted/70"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkShareOpen(true)}
                      aria-label="Bagikan"
                      title="Bagikan"
                      className="flex-shrink-0 w-11 h-11 flex items-center justify-center bg-aurum-surface border-2 border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent transition"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="18" cy="5" r="3" />
                        <circle cx="6" cy="12" r="3" />
                        <circle cx="18" cy="19" r="3" />
                        <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkSaveImageOpen(true)}
                      aria-label="Unduh"
                      title="Unduh"
                      className="flex-shrink-0 w-11 h-11 flex items-center justify-center bg-aurum-surface border-2 border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent transition"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                {search.trim() && (
                  <p className="mt-2 text-sm text-aurum-text-muted font-body">
                    {sorted.length} produk &middot; &ldquo;{search}&rdquo;
                  </p>
                )}
                <div
                  className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap -mx-1 px-1"
                  data-testid="badge-legend"
                >
                  <button
                    type="button"
                    onClick={() => setBadgeFilter((v) => (v === "any" ? null : "any"))}
                    aria-pressed={badgeFilter === "any"}
                    className={`flex-shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-body tracking-[0.05em] transition ${
                      badgeFilter === "any"
                        ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                        : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-text-muted"
                    }`}
                  >
                    <span aria-hidden="true">*</span> Istimewa
                  </button>
                  {BADGE_ORDER.filter((k) => Object.values(badges).includes(k)).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setBadgeFilter((v) => (v === k ? null : k))}
                      aria-pressed={badgeFilter === k}
                      title={BADGE_META[k]!.hint}
                      className={`flex-shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[11px] font-body transition ${
                        badgeFilter === k
                          ? `text-white ${BADGE_META[k]!.bg} border-transparent`
                          : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-text-muted"
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className={`w-3.5 h-3.5 ${badgeFilter === k ? "" : "text-aurum-text"}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d={BADGE_META[k]!.icon} />
                      </svg>
                      {BADGE_META[k]!.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {products?.length === 0 && (
              <div className="text-center py-20">
                <p className="font-body text-lg text-aurum-text-muted tracking-[0.2em]">
                  Belum ada produk
                </p>
                <Link
                  to="/produksi/record"
                  className="mt-6 inline-block px-8 py-4 bg-aurum-accent text-aurum-on-accent font-body text-base tracking-[0.2em] uppercase hover:bg-aurum-accent-hover transition"
                >
                  Tambah Produk Pertama
                </Link>
              </div>
            )}
            {sorted.length === 0 && (products?.length ?? 0) > 0 && (
              <p className="text-center text-base text-aurum-text-muted/70 py-16 font-body">
                Tidak ada produk yang cocok
              </p>
            )}

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-9 gap-3">
              {sorted.map((p) => (
                <ProductCard
                  key={p.kode}
                  product={p}
                  stok={stokMap[p.kode] ?? EMPTY_STOK}
                  hasStok={Object.prototype.hasOwnProperty.call(stokMap, p.kode)}
                  belumKePasar={belumKePasarMap[p.kode] ?? []}
                  badge={badges[p.kode] ?? null}
                  keepQty={keepQtyMap[p.kode] ?? 0}
                  onTap={() => setDetailProduct(p)}
                  onCopyWA={() => handleShareWA(p)}
                  isCopied={copied === p.kode}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {isModalOpen && (
        <ProductFilterModal
          draft={draftFilter}
          onChange={setDraft}
          allWarna={allWarna}
          previewCount={previewCount}
          onApply={applyDraft}
          onReset={resetFilters}
          onClose={closeModal}
        />
      )}

      {bulkShareOpen && (
        <BulkShareModal
          products={products ?? []}
          stokMap={stokMap}
          soldQtyMap={soldQtyMap}
          onClose={() => setBulkShareOpen(false)}
          onShared={handleBulkShared}
        />
      )}

      {bulkSaveImageOpen && (
        <BulkSaveImageModal
          products={products ?? []}
          stokMap={stokMap}
          soldQtyMap={soldQtyMap}
          onClose={() => setBulkSaveImageOpen(false)}
          onSaved={handleBulkImagesSaved}
        />
      )}

      {transferNotif && (
        <div className="fixed top-4 right-4 z-50 bg-aurum-surface border-2 border-aurum-warning shadow-2xl w-80 max-w-[calc(100vw-2rem)]">
          <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-aurum-warning uppercase tracking-[0.1em]">
                Transfer Baru
              </p>
              <p className="text-sm text-aurum-text font-semibold mt-0.5 truncate">
                {transferNotif.created_by_name}
              </p>
              <p className="text-xs text-aurum-text-muted mt-0.5">
                {(LOCATION_LABELS as Record<string, string>)[transferNotif.from_location]} &rarr;{" "}
                {(LOCATION_LABELS as Record<string, string>)[transferNotif.to_location]} &middot;{" "}
                {(transferNotif.items ?? []).reduce((s, i) => s + i.qty, 0)} pcs
              </p>
            </div>
            <button
              onClick={() => setTransferNotif(null)}
              className="flex-shrink-0 text-aurum-text-muted hover:text-aurum-text text-xl w-8 h-8 flex items-center justify-center"
            >
              X
            </button>
          </div>
          <div className="px-4 pb-4">
            <Link
              to="/transfer"
              onClick={() => setTransferNotif(null)}
              className="block text-center py-2 bg-aurum-warning hover:bg-aurum-warning/90 text-aurum-on-accent text-xs font-semibold uppercase tracking-[0.1em] transition"
            >
              Lihat Transfer
            </Link>
          </div>
        </div>
      )}

      {detailProduct && (
        <ProductDetailModal
          product={detailProduct}
          stok={stokMap[detailProduct.kode] ?? EMPTY_STOK}
          hasStok={Object.prototype.hasOwnProperty.call(stokMap, detailProduct.kode)}
          belumKePasar={belumKePasarMap[detailProduct.kode] ?? []}
          badge={badges[detailProduct.kode] ?? null}
          keepQty={keepQtyMap[detailProduct.kode] ?? 0}
          onClose={() => setDetailProduct(null)}
          onEdit={() => setEditing(detailProduct)}
        />
      )}

      {editing && (
        <ProductForm
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onDelete={
            editing !== "new"
              ? () => {
                  setDeleteTarget(editing);
                  setEditing(null);
                }
              : undefined
          }
          onToggleDiscontinued={
            editing !== "new" ? (next) => handleToggleDiscontinued(editing, next) : undefined
          }
          onSaved={(msg) => {
            setEditing(null);
            invalidateProducts();
            reloadStok();
            toast.success(msg ?? "Produk berhasil disimpan.");
          }}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="absolute inset-0" onClick={() => !deleting && setDeleteTarget(null)} />
          <div className="relative bg-aurum-surface border-2 border-aurum-danger/40 p-6 w-full max-w-sm space-y-4">
            <p className="font-body text-sm tracking-[0.15em] uppercase text-aurum-danger">
              Hapus Produk
            </p>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-aurum-text">
                {deleteTarget.kode} &mdash; {deleteTarget.nama}
              </p>
              <p className="text-xs text-aurum-text-muted">Tindakan ini akan menghapus permanen:</p>
              <ul className="text-xs text-aurum-text-muted space-y-0.5 pl-3 list-disc">
                <li>Data produk</li>
                <li>Stok (semua lokasi)</li>
                <li>Template HPP</li>
                <li>Expected stok / buku potongan</li>
                <li>Semua catatan batch produksi</li>
              </ul>
              <p className="text-xs text-aurum-danger pt-1 font-semibold">Tidak bisa dibatalkan.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-3 font-body text-sm tracking-[0.2em] uppercase border-2 border-aurum-border text-aurum-text transition disabled:opacity-60"
              >
                Batal
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 py-3 font-body text-sm tracking-[0.2em] uppercase text-aurum-on-accent bg-aurum-danger hover:bg-aurum-danger/90 transition disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Hapus Semua"}
              </button>
            </div>
          </div>
        </div>
      )}
      <LogoutConfirmModal
        open={showLogoutConfirm}
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
        loading={loggingOut}
      />
      <BackToTop />
      <AdminSidebar />
      <AdminBottomNav />
    </main>
  );
}
