import { Button, StickyActions } from "@deera/shared/components/aurum";
import { TotalAmount, totalLabel } from "./TotalAmount";

/** Phone only: cart total and the pay button under the product list. */
export default function CartBar({
  totalItems,
  net,
  exchange,
  canPay,
  bayarLabel,
  saving,
  onOpenCart,
  onBayar,
}: {
  totalItems: number;
  net: number;
  exchange: boolean;
  canPay: boolean;
  bayarLabel: string;
  saving: boolean;
  onOpenCart: () => void;
  onBayar: () => void;
}) {
  return (
    <StickyActions
      className="md:hidden flex-shrink-0"
      summary={
        exchange
          ? `${totalLabel(net, true)}, ${totalItems} pcs`
          : `Lihat keranjang, ${totalItems} pcs`
      }
      total={<TotalAmount net={net} />}
      onSummary={onOpenCart}
    >
      {canPay && (
        <Button variant="highlight" onClick={onBayar} loading={saving}>
          {exchange ? "Proses Tukar Tambah" : bayarLabel}
        </Button>
      )}
    </StickyActions>
  );
}
