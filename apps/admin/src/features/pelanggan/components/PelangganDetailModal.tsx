import { useProducts } from "@deera/shared/features/products/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useMemo, useState } from "react";
import PhotoLightbox from "../../../shared/components/PhotoLightbox";
import { useSalesByPelanggan } from "../hooks";
import type { Pelanggan } from "../schema";
import { fmtDate, fmtRp, type GroupedSaleItem, groupSaleItems } from "../utils";

function SaleItemRow({
  row,
  image,
  onImageClick,
}: {
  row: GroupedSaleItem;
  image: string | null | undefined;
  onImageClick: (image: string) => void;
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      {image && (
        <button
          type="button"
          onClick={() => onImageClick(image)}
          className="flex-shrink-0"
          title="Lihat gambar penuh"
        >
          <img
            src={cldUrl(image, { width: 200 })}
            alt={row.kode}
            loading="lazy"
            className="w-16 h-16 sm:w-20 sm:h-20 object-cover border border-aurum-border hover:border-aurum-accent transition"
          />
        </button>
      )}
      <div className="min-w-0 flex-1 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-aurum-text font-mono truncate">
            {row.kode}
            {row.size ? ` · ${row.size}` : ""}
          </p>
          <p className="text-xs text-aurum-text-muted">
            {row.qty} pcs &times; {fmtRp(row.harga)}
            {row.warnaBreakdown.length > 0 &&
              ` (${row.warnaBreakdown.map((w) => `${w.warna} ${w.qty}`).join(", ")})`}
          </p>
        </div>
        <p className="flex-shrink-0 text-aurum-text font-medium">{fmtRp(row.subtotal)}</p>
      </div>
    </div>
  );
}

export default function PelangganDetailModal({
  pelanggan,
  onClose,
}: {
  pelanggan: Pelanggan;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const { sales, loading } = useSalesByPelanggan(pelanggan?.id);
  const { products } = useProducts();

  const imageMap = useMemo(() => {
    const map: Record<string, string | null | undefined> = {};
    (products ?? []).forEach((p) => (map[p.kode] = p.image));
    return map;
  }, [products]);

  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const totalTransaksi = sales.length;
  const totalOmzet = sales.reduce(
    (sum, s) => sum + (s.type === "retur" ? -1 : 1) * (Number(s.total) || 0),
    0,
  );
  const defaultOpen = totalTransaksi <= 3;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-start justify-between gap-3 px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-aurum-text truncate">{pelanggan?.nama}</h2>
            {pelanggan?.no_hp && (
              <a
                href={`tel:${pelanggan.no_hp}`}
                className="text-sm text-aurum-accent hover:underline mt-0.5 block"
              >
                {pelanggan.no_hp}
              </a>
            )}
            {!loading && (
              <p className="text-xs text-aurum-text-muted mt-1">
                {totalTransaksi} transaksi &middot; {fmtRp(totalOmzet)} bersih
              </p>
            )}
          </div>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="flex-shrink-0 text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && (
            <p className="text-center text-sm text-aurum-text-muted py-10 font-body">
              Memuat riwayat belanja...
            </p>
          )}
          {!loading && sales.length === 0 && (
            <p className="text-center text-sm text-aurum-text-muted py-10 font-body">
              Belum ada riwayat pembelian tercatat untuk pelanggan ini.
            </p>
          )}

          {!loading &&
            sales.map((s) => {
              const rows = groupSaleItems(s.items);
              const isRetur = s.type === "retur";
              return (
                <details
                  key={s.id}
                  open={defaultOpen}
                  className={`group rounded-lg border ${isRetur ? "border-aurum-danger/40" : "border-aurum-border"}`}
                >
                  <summary className="cursor-pointer select-none list-none px-3 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span className="inline-block flex-shrink-0 text-aurum-text-muted transition-transform group-open:rotate-90">
                        ›
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-aurum-text">{fmtDate(s.date)}</p>
                        <p className="text-xs text-aurum-text-muted">
                          {(LOCATION_LABELS as Record<string, string>)[s.location] ?? s.location}
                          {s.created_by_name ? ` · ${s.created_by_name}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0 flex items-center gap-2">
                      {isRetur && (
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full text-aurum-danger bg-aurum-danger-soft">
                          Retur
                        </span>
                      )}
                      <span className="text-sm font-semibold text-aurum-text">
                        {fmtRp(s.total)}
                      </span>
                    </div>
                  </summary>

                  <div className="px-3 pb-3 space-y-2 border-t border-aurum-border pt-2">
                    {rows.map((r, i) => (
                      <SaleItemRow
                        key={i}
                        row={r}
                        image={imageMap[r.kode]}
                        onImageClick={setLightboxImage}
                      />
                    ))}
                    {s.discount > 0 && (
                      <p className="text-xs text-aurum-text-muted text-right">
                        Diskon {fmtRp(s.discount)}
                      </p>
                    )}
                  </div>
                </details>
              );
            })}
        </div>
      </div>

      <PhotoLightbox
        images={lightboxImage ? [cldUrl(lightboxImage, { width: 1000 })] : []}
        index={lightboxImage ? 0 : null}
        onClose={() => setLightboxImage(null)}
        onNavigate={() => {}}
      />
    </div>
  );
}
