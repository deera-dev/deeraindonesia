import { Button, Fold, Modal } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { CetakLabelModal } from "../../cetak-label";
import {
  buildSizeStats,
  type DetailStok,
  type FlowState,
  loadState,
  sumSalesByLocation,
} from "../detail";
import {
  useDikirimByKode,
  useProducedByKode,
  useProductAchievements,
  useProductBadgeHistory,
  useProductBadgeReason,
  useRejectBySize,
  useReturBySize,
  useSalesByKode,
  useStokWarnaByKode,
} from "../hooks";
import type { SalesByKodeMap } from "../schema";
import { useShareProduct } from "../useShareProduct";
import { BADGE_META, describeBadgeHistory } from "../utils";
import BadgeStory from "./detail/BadgeStory";
import DetailTop from "./detail/DetailTop";
import SalesByLocation from "./detail/SalesByLocation";
import SizeFlow from "./detail/SizeFlow";
import StockTable from "./detail/StockTable";
import KoreksiStokModal from "./KoreksiStokModal";
import ProductChangeHistory from "./ProductChangeHistory";
import ProductCodeImageModal from "./ProductCodeImageModal";

type DetailProduct = Pick<
  Product,
  "kode" | "bahan" | "hpp" | "image" | "detail" | "variants" | "warna"
>;

export interface ProductDetailModalProps {
  product: DetailProduct;
  stok?: DetailStok;
  hasStok?: boolean;
  belumKePasar?: string[];
  badge?: string | null;
  keepQty?: number;
  onClose: () => void;
  onEdit: () => void;
}

const EMPTY_STOK: DetailStok = { gudang: 0, cideng: 0, tegalgubug: 0 };
const NO_SALES: SalesByKodeMap = {};

export default function ProductDetailModal({
  product: p,
  stok = EMPTY_STOK,
  hasStok = true,
  belumKePasar = [],
  badge = null,
  keepQty = 0,
  onClose,
  onEdit,
}: ProductDetailModalProps) {
  const [sheet, setSheet] = useState<"image" | "label" | null>(null);
  const [badgeOpen, setBadgeOpen] = useState(false);
  const [fix, setFix] = useState<{ size: string; target: number; currentTotal: number } | null>(
    null,
  );
  const { share, sent } = useShareProduct();
  const wide = useWideScreen();

  const { stokWarnaMap, loading: warnaLoading } = useStokWarnaByKode(p.kode);
  const salesQuery = useSalesByKode(p.kode);
  const dikirimQuery = useDikirimByKode(p.kode);
  const producedQuery = useProducedByKode(p.kode);
  const returQuery = useReturBySize(p.kode);
  const rejectQuery = useRejectBySize(p.kode);
  const salesLoading = salesQuery.isLoading;
  const flow: FlowState = {
    produksi: loadState(producedQuery),
    reject: loadState(rejectQuery),
    terjual: loadState(salesQuery),
    retur: loadState(returQuery),
    dikirim: loadState(dikirimQuery),
  };
  const sales = salesQuery.data ?? NO_SALES;
  const sizeStats = buildSizeStats(
    p,
    stok,
    sales,
    dikirimQuery.data ?? NO_SALES,
    producedQuery.producedBySize,
    returQuery.returBySize,
    rejectQuery.rejectBySize,
  );
  const salesByLocation = sumSalesByLocation(sales);

  const badgeReason = useProductBadgeReason(p.kode, !!badge);
  const achievements = useProductAchievements(p.kode).filter((a) => BADGE_META[a.badge]);
  const badgeHistory = describeBadgeHistory(useProductBadgeHistory(p.kode), badge);
  const hasStory = !!badge || achievements.length > 0 || badgeHistory.length > 0;

  return (
    <>
      <Modal
        open
        dock
        compact
        closeOnBack
        title={p.kode}
        onClose={onClose}
        footer={
          <>
            <Button variant="outline" className="flex-1" onClick={() => share(p)}>
              {sent ? "Terkirim" : "Bagikan"}
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => setSheet("label")}>
              Label
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                onClose();
                onEdit();
              }}
            >
              Edit
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <DetailTop
            key={`top-${p.kode}`}
            product={p}
            badge={badge}
            keepQty={keepQty}
            onBadge={() => setBadgeOpen(true)}
            onSaveImage={() => setSheet("image")}
          />
          <StockTable
            key={`stock-${p.kode}`}
            product={p}
            stok={stok}
            stokWarnaMap={stokWarnaMap}
            loading={warnaLoading}
            hasStok={hasStok}
            belumKePasar={belumKePasar}
          />
          {sizeStats.map((s) => (
            <SizeFlow
              key={s.size}
              stat={s}
              showSize={sizeStats.length > 1}
              state={flow}
              onFix={(target) => setFix({ size: s.size, target, currentTotal: s.stok })}
            />
          ))}
          <div className="-mx-3.5 divide-y divide-aurum-border border-t border-aurum-border">
            <Fold
              title="Penjualan per lokasi"
              defaultOpen={wide}
              summary={salesLoading ? undefined : `${salesByLocation.total} terjual`}
            >
              <SalesByLocation kode={p.kode} sales={salesByLocation} loading={salesLoading} />
            </Fold>
            <Fold title="Riwayat harga">
              <ProductChangeHistory kode={p.kode} />
            </Fold>
            {hasStory && (
              <Fold title="Pencapaian" summary={badge ? BADGE_META[badge]?.label : undefined}>
                <BadgeStory
                  badge={badge}
                  reason={badgeReason}
                  history={badgeHistory}
                  achievements={achievements}
                />
              </Fold>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={badgeOpen}
        compact
        closeOnBack
        title="Pencapaian"
        subtitle={p.kode}
        onClose={() => setBadgeOpen(false)}
      >
        <BadgeStory
          badge={badge}
          reason={badgeReason}
          history={badgeHistory}
          achievements={achievements}
        />
      </Modal>
      {sheet === "label" && <CetakLabelModal kode={p.kode} onClose={() => setSheet(null)} />}
      {sheet === "image" && <ProductCodeImageModal product={p} onClose={() => setSheet(null)} />}
      {fix && <KoreksiStokModal kode={p.kode} {...fix} onClose={() => setFix(null)} />}
    </>
  );
}
