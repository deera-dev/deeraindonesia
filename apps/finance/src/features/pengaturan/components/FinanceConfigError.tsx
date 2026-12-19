import { useFinanceConfig } from "../hooks";

export default function FinanceConfigError() {
  const { failed, retrying, retry } = useFinanceConfig();
  if (!failed) return null;
  return (
    <div
      role="alert"
      className="mb-4 border border-red-500 bg-skin-card p-4 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-red-500 flex-1 min-w-[200px]">
        ⚠ Tarif gaji belum terbaca, jadi hitungan gaji di sini bisa salah. Periksa internet lalu
        tekan Coba Lagi.
      </p>
      <button
        type="button"
        onClick={retry}
        disabled={retrying}
        className="px-4 py-2 font-editorial text-xs tracking-[0.18em] uppercase border-2 border-red-500 text-red-500 transition disabled:opacity-50"
      >
        {retrying ? "Mencoba..." : "Coba Lagi"}
      </button>
    </div>
  );
}
