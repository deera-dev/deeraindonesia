import type { LocalSale } from "../../lib/db";
import type { ReturInfo } from "../../shared/lib/returUtils";

export type SaleView = LocalSale & { retur_info?: ReturInfo };

export type SaleAction = (sale: LocalSale) => void;
