import { formatHarga } from "@deera/shared/lib/constants";

/** An exchange can end with money going back to the buyer. */
export function totalLabel(net: number, exchange: boolean): string {
  if (!exchange) return "Total";
  return net < 0 ? "Kembalikan" : "Selisih";
}

export function TotalAmount({ net }: { net: number }) {
  return (
    <span className={net < 0 ? "text-aurum-warning" : undefined}>
      Rp {formatHarga(Math.abs(net)) || "0"}
    </span>
  );
}
