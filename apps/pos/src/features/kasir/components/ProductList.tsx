import { cldUrl } from "@deera/shared/lib/cloudinary";
import { formatHarga } from "@deera/shared/lib/constants";
import { getCombinedStokVariant, getTotalStokVariant } from "../../../shared/lib/salesUtils";
import type { PosLocation, PosProduct, ProductVariant } from "../../../shared/types";

interface ListProps {
  products: PosProduct[];
  location: PosLocation;
  gabungan: boolean;
  onAddItem: (product: PosProduct, variant: ProductVariant) => void;
}

function availableVariants(product: PosProduct): ProductVariant[] {
  const variantMap: Record<string, ProductVariant> = {};
  for (const v of product.variants ?? []) variantMap[v.size] = v;
  const stokSizes = Object.keys(product.stokByWarna ?? {});
  const allSizes = [...new Set([...(product.variants ?? []).map((v) => v.size), ...stokSizes])];
  return allSizes.map((s) => variantMap[s] ?? { size: s, harga: 0 });
}

export default function ProductList({
  products,
  showPhotos,
  location,
  loading,
  gabungan,
  onAddItem,
}: ListProps & { showPhotos: boolean; loading: boolean }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-lg text-aurum-text-muted tracking-[0.15em]">Memuat produk...</p>
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-base text-aurum-text-muted/70">Produk tidak ditemukan</p>
      </div>
    );
  }

  return showPhotos ? (
    <FotoGrid products={products} location={location} gabungan={gabungan} onAddItem={onAddItem} />
  ) : (
    <TeksList products={products} location={location} gabungan={gabungan} onAddItem={onAddItem} />
  );
}

function FotoGrid({ products, location, gabungan, onAddItem }: ListProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3 lg:gap-2 xl:grid-cols-4 2xl:grid-cols-6 p-3 lg:p-2">
      {products.map((product) => {
        const avail = availableVariants(product);
        return (
          <div
            key={product.kode}
            className="bg-aurum-surface border-2 border-aurum-border flex flex-col"
          >
            <div className="aspect-[3/4] overflow-hidden bg-aurum-surface-raised relative">
              {product.image && (
                <img
                  src={cldUrl(product.image, { width: 320 })}
                  alt={product.kode}
                  loading="lazy"
                  className="object-cover w-full h-full"
                />
              )}
              {(product.warna?.length ?? 0) > 0 && (
                <div className="absolute bottom-0 left-0 right-0 bg-black/55 px-2 py-1.5 lg:py-1 text-center">
                  <p className="text-sm lg:text-xs text-white font-medium">
                    {product.warna?.length} warna
                  </p>
                </div>
              )}
            </div>

            <div className="p-3 lg:p-2 flex flex-col gap-2.5 lg:gap-1.5">
              <div>
                <p className="text-xl lg:text-base text-aurum-accent leading-tight font-display">
                  {product.kode}
                </p>
              </div>

              <div className="flex flex-col gap-2 lg:gap-1">
                {avail.map((v) => {
                  const stok = gabungan
                    ? getCombinedStokVariant(product, v.size)
                    : getTotalStokVariant(product, v.size, location);
                  return (
                    <button
                      key={v.size}
                      onClick={() => stok > 0 && v.harga > 0 && onAddItem(product, v)}
                      disabled={stok === 0 || v.harga === 0}
                      className={`w-full px-3 pt-3 pb-3 lg:px-2 lg:pt-1.5 lg:pb-1.5 border-2 text-left transition ${
                        stok === 0 || v.harga === 0
                          ? "opacity-40 cursor-not-allowed bg-aurum-bg border-aurum-border"
                          : "bg-aurum-bg border-aurum-border hover:border-aurum-accent hover:bg-aurum-accent-soft active:bg-aurum-accent/20"
                      }`}
                    >
                      <p className="text-xs lg:text-[10px] tracking-[0.18em] text-aurum-text-muted uppercase mb-1 lg:mb-0 font-medium">
                        {v.size}
                      </p>

                      <p className="text-2xl lg:text-lg text-aurum-accent leading-tight font-body">
                        {v.harga > 0 ? `Rp ${formatHarga(v.harga)}` : "—"}
                      </p>

                      <div className="flex items-center justify-between mt-1.5 lg:mt-0.5">
                        <span className="text-base lg:text-xs text-aurum-text-muted font-medium">
                          HPP {formatHarga(product.hpp)}
                        </span>
                        {stok === 0 ? (
                          <span className="text-sm font-bold text-aurum-danger tracking-[0.05em]">
                            HABIS
                          </span>
                        ) : (
                          <span className="text-sm font-semibold text-aurum-text">{stok} pcs</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TeksList({ products, location, gabungan, onAddItem }: ListProps) {
  return (
    <div className="grid grid-cols-1 gap-2 p-3 lg:gap-1.5 lg:p-2 xl:grid-cols-2 2xl:grid-cols-3 items-start">
      {products.map((product) => {
        const avail = availableVariants(product);
        const totalStok = avail.reduce(
          (sum, v) =>
            sum +
            (gabungan
              ? getCombinedStokVariant(product, v.size)
              : getTotalStokVariant(product, v.size, location)),
          0,
        );
        return (
          <div key={product.kode} className="bg-aurum-surface border-2 border-aurum-border">
            <div className="px-4 py-3 lg:px-3 lg:py-1.5 border-b border-aurum-border flex items-center gap-2">
              <span className="text-xl lg:text-lg text-aurum-accent leading-none font-display">
                {product.kode}
              </span>

              {(product.warna?.length ?? 0) > 0 && (
                <span className="text-sm lg:text-xs text-aurum-text bg-aurum-bg border border-aurum-border px-2 py-1 lg:py-0.5 flex-shrink-0">
                  {product.warna?.length} warna
                </span>
              )}

              <span className="ml-auto text-sm font-bold text-aurum-text flex-shrink-0">
                {totalStok === 0 ? (
                  <span className="text-aurum-danger">HABIS</span>
                ) : (
                  `${totalStok} pcs`
                )}
              </span>
            </div>

            <div className="flex flex-col divide-y divide-aurum-border">
              {avail.map((v) => {
                const stok = gabungan
                  ? getCombinedStokVariant(product, v.size)
                  : getTotalStokVariant(product, v.size, location);
                return (
                  <button
                    key={v.size}
                    onClick={() => stok > 0 && v.harga > 0 && onAddItem(product, v)}
                    disabled={stok === 0 || v.harga === 0}
                    className={`flex items-center gap-3 px-4 py-3.5 lg:px-3 lg:py-2 transition text-left w-full ${
                      stok === 0 || v.harga === 0
                        ? "opacity-40 cursor-not-allowed"
                        : "hover:bg-aurum-accent-soft active:bg-aurum-accent/20"
                    }`}
                  >
                    <span className="text-base lg:text-sm font-bold text-aurum-text uppercase tracking-[0.05em] shrink-0 w-28 lg:w-24">
                      {v.size}
                    </span>

                    <span className="text-sm lg:text-xs text-aurum-text-muted flex-1">
                      HPP {formatHarga(product.hpp)}
                    </span>

                    <span className="text-xl lg:text-lg text-aurum-accent leading-none shrink-0 font-body">
                      {v.harga > 0 ? `Rp. ${formatHarga(v.harga)}` : "—"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
