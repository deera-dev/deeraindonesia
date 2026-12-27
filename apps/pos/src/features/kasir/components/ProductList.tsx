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
          <div key={product.kode} className="bg-aurum-surface rounded-3xl p-2 flex flex-col">
            <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-aurum-surface-raised relative">
              {product.image && (
                <img
                  src={cldUrl(product.image, { width: 320 })}
                  alt={product.kode}
                  loading="lazy"
                  className="object-cover w-full h-full"
                />
              )}
              {(product.warna?.length ?? 0) > 0 && (
                <div className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1">
                  <p className="text-xs text-white font-semibold">{product.warna?.length} warna</p>
                </div>
              )}
            </div>

            <div className="px-1 pt-2.5 pb-1 flex flex-col gap-2 lg:gap-1.5">
              <div>
                <p className="text-lg lg:text-base text-aurum-text leading-tight font-display">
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
                      className={`w-full rounded-2xl px-3 py-2.5 lg:px-2 lg:py-1.5 text-left transition ${
                        stok === 0 || v.harga === 0
                          ? "opacity-40 cursor-not-allowed bg-aurum-bg"
                          : "bg-aurum-bg hover:bg-aurum-lime active:bg-aurum-lime"
                      }`}
                    >
                      <p className="text-sm lg:text-xs text-aurum-text-muted mb-0.5 lg:mb-0 font-semibold">
                        {v.size}
                      </p>

                      <p className="text-xl lg:text-base text-aurum-text leading-tight font-body font-extrabold tabular-nums">
                        {v.harga > 0 ? `Rp ${formatHarga(v.harga)}` : "—"}
                      </p>

                      <div className="flex items-center justify-end mt-0.5">
                        {stok === 0 ? (
                          <span className="text-sm font-bold text-aurum-danger">Habis</span>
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
          <div key={product.kode} className="bg-aurum-surface rounded-3xl overflow-hidden">
            <div className="px-4 pt-3.5 pb-2 lg:px-3 lg:py-1.5 flex items-center gap-2">
              <span className="text-lg text-aurum-text leading-none font-display">
                {product.kode}
              </span>

              {(product.warna?.length ?? 0) > 0 && (
                <span className="text-xs font-semibold text-aurum-text bg-aurum-bg rounded-full px-2.5 py-1 lg:py-0.5 flex-shrink-0">
                  {product.warna?.length} warna
                </span>
              )}

              <span className="ml-auto text-sm font-bold text-aurum-text flex-shrink-0">
                {totalStok === 0 ? (
                  <span className="text-aurum-danger">Habis</span>
                ) : (
                  `${totalStok} pcs`
                )}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 px-2 pb-2">
              {avail.map((v) => {
                const stok = gabungan
                  ? getCombinedStokVariant(product, v.size)
                  : getTotalStokVariant(product, v.size, location);
                return (
                  <button
                    key={v.size}
                    onClick={() => stok > 0 && v.harga > 0 && onAddItem(product, v)}
                    disabled={stok === 0 || v.harga === 0}
                    className={`flex items-center gap-3 rounded-2xl bg-aurum-bg px-3 py-3 lg:py-2 transition text-left w-full ${
                      stok === 0 || v.harga === 0
                        ? "opacity-40 cursor-not-allowed"
                        : "hover:bg-aurum-lime active:bg-aurum-lime"
                    }`}
                  >
                    <span className="text-base lg:text-sm font-bold text-aurum-text shrink-0 w-28 lg:w-24">
                      {v.size}
                    </span>

                    <span className="flex-1" />

                    <span className="text-lg lg:text-base text-aurum-text leading-none shrink-0 font-body font-extrabold tabular-nums">
                      {v.harga > 0 ? `Rp ${formatHarga(v.harga)}` : "—"}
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
