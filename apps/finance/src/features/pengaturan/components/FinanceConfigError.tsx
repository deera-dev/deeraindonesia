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
      <button
        type="button"
        onClick={retry}
        disabled={retrying}
        className="px-4 py-2 font-body text-xs tracking-[0.18em] uppercase border-2 border-aurum-danger text-aurum-danger transition disabled:opacity-50"
      >
        {retrying ? "Mencoba..." : "Coba Lagi"}
      </button>
    </div>
  );
}
