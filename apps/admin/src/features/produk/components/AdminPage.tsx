import { Button, PageHeader, PhotoGrid } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useKeepQtyByKode } from "@deera/shared/features/keep/hooks";
import { useInvalidateProducts, useProducts } from "@deera/shared/features/products/hooks";
import type { Product } from "@deera/shared/features/products/schema";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import ProfileMenu from "../../../shared/components/ProfileMenu";
import { usePushNotification, useStokMap, useToggleProductDiscontinued } from "../hooks";
import { useProductList } from "../useProductList";
import { useSelectMode } from "../useSelectMode";
import DeleteProductDialog from "./DeleteProductDialog";
import ProductCard from "./ProductCard";
import ProductDetailModal from "./ProductDetailModal";
import ProductFilterModal from "./ProductFilterModal";
import ProductForm from "./ProductForm";
import ProductToolbar from "./ProductToolbar";
import SelectBar from "./SelectBar";
import TransferNotice from "./TransferNotice";

const EMPTY_STOK = { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };
const NO_PRODUCTS: Product[] = [];

export default function AdminPage() {
  const navigate = useNavigate();
  const { products, loading, error } = useProducts();
  const all = products ?? NO_PRODUCTS;
  const invalidateProducts = useInvalidateProducts();
  usePushNotification();

  const { stokMap, reload: reloadStok } = useStokMap();
  const keepQtyMap = useKeepQtyByKode() as Record<string, number>;
  const toggleProductDiscontinued = useToggleProductDiscontinued();

  const [editing, setEditing] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  /** On a wide screen the detail stands beside the photos, so the open one is marked. */
  const besideList = useWideScreen();
  const routeQ = (useLocation().search as { q?: unknown }).q;
  const [selecting, setSelecting] = useState(false);
  const list = useProductList(all, stokMap, {
    initialSearch: typeof routeQ === "string" ? routeQ : "",
    needsKolase: selecting,
  });
  const select = useSelectMode(all, list.kolaseByKode, selecting, setSelecting);

  useSearchTarget(
    "/stok/produk",
    ({ open }) => setDetailProduct(products?.find((p) => p.kode === open) ?? null),
    !!products,
  );

  async function handleToggleDiscontinued(product: Product, nextDiscontinued: boolean) {
    await toggleProductDiscontinued(product.kode, nextDiscontinued);
    invalidateProducts();
    setEditing(null);
    toast.success(
      nextDiscontinued
        ? `${product.kode} ditandai sold out permanen, disembunyikan dari daftar aktif.`
        : `${product.kode} diaktifkan kembali.`,
    );
  }

  const allWarna = useMemo(() => [...new Set(all.flatMap((p) => p.warna ?? []))].sort(), [all]);
  const cardData = (p: Product) => ({
    product: p,
    stok: stokMap[p.kode] ?? EMPTY_STOK,
    hasStok: Object.hasOwn(stokMap, p.kode),
    belumKePasar: list.belumKePasarMap[p.kode] ?? [],
    badge: list.badges[p.kode] ?? null,
    keepQty: keepQtyMap[p.kode] ?? 0,
  });
  const ready = !loading && !error;

  return (
    <main className="min-h-screen flex flex-col bg-aurum-bg text-aurum-text pb-20 md:pb-0 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title="Produk"
          count={all.length}
          action={
            <Button
              size="sm"
              aria-label="Produk Baru"
              onClick={() => navigate({ to: "/produksi/batch", search: { baru: 1 } })}
            >
              + Produk
            </Button>
          }
          menu={
            <div className="md:hidden">
              <ProfileMenu />
            </div>
          }
        />
        <GroupChips />
      </header>

      <div className="flex-1 px-3 pt-2 pb-4 md:px-8 md:pb-6">
        {loading && (
          <p className="py-20 text-center font-body text-base text-aurum-text-muted">
            Memuat produk...
          </p>
        )}
        {error && (
          <p className="py-10 font-body text-base text-aurum-danger">
            Gagal memuat produk. Periksa internet, lalu muat ulang halaman.
          </p>
        )}

        {ready && all.length === 0 && (
          <div className="py-20 text-center">
            <p className="mb-6 font-body text-lg text-aurum-text-muted">Belum ada produk</p>
            <Link to="/produksi/batch" className="aurum-btn aurum-btn--primary aurum-btn--md">
              Tambah Produk Pertama
            </Link>
          </div>
        )}

        {ready && all.length > 0 && (
          <>
            <ProductToolbar list={list} select={select} />
            {list.shown.length === 0 && (
              <p className="py-16 text-center font-body text-base text-aurum-text-muted">
                Tidak ada produk yang cocok
              </p>
            )}
            <PhotoGrid>
              {list.shown.map((p) => (
                <ProductCard
                  key={p.kode}
                  {...cardData(p)}
                  kolase={list.kolaseByKode[p.kode]?.thumb}
                  selecting={select.on}
                  selected={
                    select.on
                      ? select.selection.has(p.kode)
                      : besideList && detailProduct?.kode === p.kode
                  }
                  onTap={() =>
                    select.on
                      ? !select.busy && select.selection.toggle(p.kode)
                      : setDetailProduct(p)
                  }
                />
              ))}
            </PhotoGrid>
          </>
        )}
      </div>

      {select.on && <SelectBar select={select} />}

      {list.filter.isModalOpen && (
        <ProductFilterModal
          draft={list.filter.draft}
          onChange={list.filter.setDraft}
          allWarna={allWarna}
          previewCount={list.preview}
          onApply={list.filter.applyDraft}
          onReset={list.clear}
          onClose={list.filter.closeModal}
        />
      )}

      <TransferNotice />

      {detailProduct && (
        <ProductDetailModal
          {...cardData(detailProduct)}
          onClose={() => setDetailProduct(null)}
          onEdit={() => setEditing(detailProduct)}
        />
      )}

      {editing && (
        <ProductForm
          product={editing}
          onClose={() => setEditing(null)}
          onDelete={() => {
            setDeleteTarget(editing);
            setEditing(null);
          }}
          onToggleDiscontinued={(next) => handleToggleDiscontinued(editing, next)}
          onSaved={(msg) => {
            setEditing(null);
            invalidateProducts();
            reloadStok();
            toast.success(msg ?? "Produk berhasil disimpan.");
          }}
        />
      )}

      {deleteTarget && (
        <DeleteProductDialog
          product={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setDeleteTarget(null);
            reloadStok();
          }}
        />
      )}
      <BackToTop offsetPx={select.on ? 160 : undefined} />
    </main>
  );
}
