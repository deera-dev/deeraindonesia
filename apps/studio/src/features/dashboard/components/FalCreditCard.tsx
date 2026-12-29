import { CreditCard } from "lucide-react";
import { formatRp, formatUsd, usdToRp, useFalAccount } from "../hooks";

export function FalCreditCard() {
  const { account, loading, error } = useFalAccount();

  return (
    <div className="aurum-tile aurum-tile--plain flex flex-col gap-1">
      <span className="flex items-center gap-2 text-sm font-bold">
        <CreditCard className="h-4 w-4 text-aurum-text-muted" aria-hidden="true" />
        Sisa kredit fal.ai
      </span>
      {loading ? (
        <div className="mt-1 text-sm text-aurum-text-muted">Memuat...</div>
      ) : error || !account ? (
        <p className="mt-1 text-sm leading-relaxed text-aurum-text-muted">
          {error instanceof Error ? error.message : "Sisa kredit fal.ai belum bisa dibaca."}
        </p>
      ) : (
        <>
          <span className="font-display text-3xl leading-tight">
            {formatUsd(account.balanceUsd)}
          </span>
          <p className="text-sm text-aurum-text-muted">
            ±{formatRp(usdToRp(account.balanceUsd))} · bulan ini {formatUsd(account.monthCostUsd)}
          </p>
        </>
      )}
    </div>
  );
}
