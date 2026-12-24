import type { LocalSale } from "../../lib/db";
import type { ReturInfo } from "../../shared/lib/returUtils";

export type SaleView = LocalSale & { retur_info?: ReturInfo };

export type SaleAction = (sale: LocalSale) => void;

export interface SaleCardActions {
  onDetail: SaleAction;
  onBuyerClick?: SaleAction;
  onStruk: SaleAction;
  onRetur: SaleAction;
  onDelete: SaleAction;
  onEdit?: SaleAction;
  onFotoCantik?: SaleAction;
  onSuratJalan?: SaleAction;
}
