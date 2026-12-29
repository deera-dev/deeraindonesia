import { ErrorState } from "@deera/shared/components/aurum";
import { reportError } from "@deera/shared/lib/errorReporting";
import { Navigate, useParams } from "@tanstack/react-router";
import { useEffect } from "react";
import useDocumentMeta from "../../../shared/hooks/useDocumentMeta";
import { useProduct } from "../../../shared/products/hooks";
import { buildProductSeo } from "../utils";
import ProductDetail from "./ProductDetail";

const messageCls = "flex items-center justify-center w-full min-h-dvh bg-aurum-bg";

export default function ProductDetailPage() {
  const { kode } = useParams({ from: "/code/$kode" });
  const { product, loading, error } = useProduct(kode);
  useEffect(() => {
    if (error) reportError(error);
  }, [error]);

  useDocumentMeta(buildProductSeo(product));

  if (loading)
    return (
      <main className={messageCls}>
        <p className="font-body text-aurum-text-muted text-base">Memuat...</p>
      </main>
    );

  if (error)
    return (
      <main className={messageCls}>
        <ErrorState
          title="Produk gagal dimuat"
          message="Periksa internet lalu coba lagi."
          onRetry={() => window.location.reload()}
        />
      </main>
    );

  if (!product) return <Navigate to="/catalog" replace />;

  return <ProductDetail key={product.kode} product={product} />;
}
