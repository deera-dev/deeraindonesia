import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ReuseCard } from "../../reuse";
import { type ProductOption, useGenerateForm, useProductByKode } from "../hooks";
import { GenerateBar } from "./GenerateBar";
import { GenerateProgress } from "./GenerateProgress";
import { LookCard } from "./LookCard";
import { PhotoBoard } from "./PhotoBoard";
import { ProductGrid } from "./ProductGrid";

interface GeneratePageProps {
  setId: string | null;
  /** Product to start with, from a link on Beranda or Hasil Foto. */
  productKode?: string | null;
  onSetIdChange: (setId: string | null) => void;
}

export default function GeneratePage({
  setId,
  productKode = null,
  onSetIdChange,
}: GeneratePageProps) {
  const api = useGenerateForm();
  const { form, product, selectProduct } = api;
  const wide = useWideScreen(TABLE_WIDTH);
  const navigate = useNavigate();
  const [wanted, setWanted] = useState(productKode);
  const [changing, setChanging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { product: found, missing } = useProductByKode(wanted);
  const isSample = form.pickerMode === "sampel";
  const chosen = isSample || !!form.productKode;

  useEffect(() => {
    if (productKode) setWanted(productKode);
  }, [productKode]);

  function pick(next: ProductOption) {
    setWanted(null);
    setChanging(false);
    if (next.kode !== form.productKode) selectProduct(next);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: applies a found product once
  useEffect(() => {
    if (found) pick(found);
  }, [found]);

  if (setId) {
    return (
      <>
        <PageTitle />
        <GenerateProgress
          setId={setId}
          onNew={() => onSetIdChange(null)}
          onFinished={() =>
            navigate({ to: "/hasil-foto/$setId", params: { setId }, replace: true })
          }
        />
      </>
    );
  }

  if (!chosen || changing) {
    return (
      <>
        <PageTitle />
        {missing && (
          <p className="mb-2 text-sm text-aurum-danger">
            Kode {wanted} nggak ketemu. Pilih dari daftar ini.
          </p>
        )}
        {changing && !isSample && (
          <p className="mb-2 text-sm font-semibold text-aurum-text-muted">
            Kalau pilih produk lain, foto {form.productKode} yang udah masuk dikosongin.
          </p>
        )}
        <ProductGrid
          opening={missing ? null : wanted}
          onPick={pick}
          onPickKode={setWanted}
          onSample={() => {
            setWanted(null);
            setChanging(false);
            if (!isSample) api.setPickerMode("sampel");
          }}
          onCancel={changing ? () => setChanging(false) : undefined}
        />
      </>
    );
  }

  const bar = (
    <GenerateBar api={api} uploading={uploading} onStarted={onSetIdChange} aside={wide} />
  );

  return (
    <>
      <PageTitle />
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-4">
        <div className="flex flex-col gap-2 lg:sticky lg:top-6">
          <PhotoRow
            photo={product?.image}
            title={isSample ? "Sampel" : form.productKode}
            action={
              <Button
                size="sm"
                variant="outline"
                aria-label="Ganti produk"
                disabled={uploading}
                onClick={() => setChanging(true)}
              >
                Ganti
              </Button>
            }
          >
            <RowMeta>
              {isSample
                ? "Belum ada kode produk"
                : product?.warna?.length
                  ? `${product.warna.length} warna`
                  : "Tanpa daftar warna"}
            </RowMeta>
          </PhotoRow>
          {form.productKode && <ReuseCard key={form.productKode} kode={form.productKode} />}
          <LookCard api={api} />
          {wide && bar}
        </div>
        <PhotoBoard key={form.productKode ?? "sampel"} api={api} onUploading={setUploading} />
      </div>
      {!wide && bar}
    </>
  );
}

function PageTitle() {
  return (
    <h1 className="mb-3 font-display text-[26px] leading-tight text-aurum-text">Generate Produk</h1>
  );
}
