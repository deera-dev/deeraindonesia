import { useState } from "react";
import type { LocationSales } from "../../detail";
import { useSalesDetailByKode } from "../../hooks";
import { fmtTanggal } from "../../utils";

const LOCS = [
  { key: "gudang", label: "Gudang" },
  { key: "cideng", label: "Cideng" },
  { key: "tegalgubug", label: "Tegalgubug" },
  { key: "ngorder", label: "Ngorder" },
];
const LOC_LABEL: Record<string, string> = Object.fromEntries(LOCS.map((l) => [l.key, l.label]));

function Buyers({ kode, location }: { kode: string; location: string | null }) {
  const { data, isLoading } = useSalesDetailByKode(kode);
  const detail = location ? data.filter((t) => t.location === location) : data;
  if (isLoading) return <p className="py-2 text-sm text-aurum-text-muted">Memuat transaksi...</p>;
  if (detail.length === 0)
    return <p className="py-2 text-sm text-aurum-text-muted">Belum ada transaksi.</p>;
  return (
    <ul className="pb-2 pl-3 space-y-2">
      {detail.map((t) => (
        <li key={t.id} className="flex items-baseline justify-between gap-2">
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold text-aurum-text">
              {t.buyer_name || "Tanpa nama"}
            </span>
            <span className="block text-sm text-aurum-text-muted">
              {fmtTanggal(t.created_at)}
              {!location && `, ${LOC_LABEL[t.location] ?? t.location}`}
            </span>
          </span>
          <span className="shrink-0 text-[15px] font-bold tabular-nums">{t.qty}</span>
        </li>
      ))}
    </ul>
  );
}

export default function SalesByLocation({
  kode,
  sales,
  loading,
}: {
  kode: string;
  sales: LocationSales;
  loading: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (loading) return <p className="font-body text-sm text-aurum-text-muted">Memuat...</p>;

  const row = (key: string, label: string, sold: number) => (
    <div key={key}>
      <button
        type="button"
        aria-expanded={open === key}
        onClick={() => setOpen((v) => (v === key ? null : key))}
        className="w-full min-h-11 flex items-center justify-between gap-3 text-left text-[15px]"
      >
        <span
          className={`underline underline-offset-4 ${key === "total" ? "font-extrabold" : "font-semibold"}`}
        >
          {label}
        </span>
        <span className="font-extrabold tabular-nums">{sold} terjual</span>
      </button>
      {open === key && <Buyers kode={kode} location={key === "total" ? null : key} />}
    </div>
  );

  return (
    <div className="divide-y divide-aurum-border font-body text-aurum-text">
      {LOCS.map(({ key, label }) =>
        row(key, label, (sales as unknown as Record<string, number | undefined>)[key] ?? 0),
      )}
      {row("total", "Semua lokasi", sales.total)}
    </div>
  );
}
