import { Button } from "@deera/shared/components/aurum";
import { useFinanceConfig } from "../hooks";

export default function FinanceConfigError() {
  const { failed, retrying, retry } = useFinanceConfig();
  if (!failed) return null;
  return (
    <div
      role="alert"
      className="mb-4 border border-aurum-danger bg-aurum-surface p-4 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-aurum-danger flex-1 min-w-[200px]">
        ⚠ Tarif gaji belum terbaca, jadi hitungan gaji di sini bisa salah. Periksa internet lalu
        tekan Coba Lagi.
      </p>
      <Button variant="danger" size="sm" onClick={retry} loading={retrying}>
        {retrying ? "Mencoba..." : "Coba Lagi"}
      </Button>
    </div>
  );
}
