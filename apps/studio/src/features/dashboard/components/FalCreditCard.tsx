import { CreditCard } from "lucide-react";
import { Card } from "../../../shared/components/ui/Card";
import { formatRp, formatUsd, usdToRp, useFalAccount } from "../hooks";

export function FalCreditCard() {
  const { account, loading, error } = useFalAccount();

  return (
    <Card className="p-5">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-aurum-accent/10 text-aurum-accent">
        <CreditCard className="h-5 w-5" />
      </div>
      <div className="text-sm text-aurum-text-muted">Sisa kredit fal.ai</div>
      {loading ? (
        <div className="mt-1 text-sm text-aurum-text-muted">Memuat...</div>
      ) : error || !account ? (
        <p className="mt-1 text-xs leading-relaxed text-aurum-text-muted">
          {error instanceof Error ? error.message : "Sisa kredit fal.ai belum bisa dibaca."}
        </p>
      ) : (
        <>
          <div className="mt-1 font-display text-2xl text-aurum-text">
            {formatUsd(account.balanceUsd)}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-aurum-text-muted">
            Sekitar {formatRp(usdToRp(account.balanceUsd))}. Terpakai bulan ini menurut fal.ai:{" "}
            {formatUsd(account.monthCostUsd)}.
          </p>
        </>
      )}
    </Card>
  );
}
