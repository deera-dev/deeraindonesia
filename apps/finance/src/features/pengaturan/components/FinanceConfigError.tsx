import { Button } from "@deera/shared/components/aurum";
import { TriangleAlert } from "lucide-react";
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
        <TriangleAlert
          className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
          aria-hidden="true"
        />
        Tarif gaji belum terbaca, jadi hitungan gaji di sini bisa salah. Periksa internet lalu tekan
        Coba Lagi.
      </p>
      <Button variant="danger" size="sm" onClick={retry} loading={retrying}>
        {retrying ? "Mencoba..." : "Coba Lagi"}
      </Button>
    </div>
  );
}
