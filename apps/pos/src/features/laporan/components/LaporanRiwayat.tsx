import { formatHarga } from "@deera/shared/lib/constants";
import type { LocalSale } from "../../../lib/db";

function formatDT(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function LaporanRiwayat({
  sales,
  onDetail,
}: {
  sales: LocalSale[];
  onDetail?: (sale: LocalSale) => void;
}) {
  const edited = sales
    .filter((s) => (s.edit_history ?? []).length > 0)
    .sort((a, b) => {
      const lastA = a.edit_history?.at(-1)?.at ?? "";
      const lastB = b.edit_history?.at(-1)?.at ?? "";
      return lastB.localeCompare(lastA);
    });

  if (edited.length === 0) {
    return (
      <div className="p-4">
        <div className="bg-aurum-surface border-2 border-aurum-border px-6 py-12 text-center">
          <p className="text-4xl mb-4">📋</p>
          <p className="text-lg text-aurum-text font-semibold mb-2">Belum ada riwayat edit</p>
          <p className="text-sm text-aurum-text-muted leading-relaxed">
            Setiap kali transaksi diedit, riwayatnya akan muncul di sini.
            <br />
            Tap sebuah transaksi → tombol ✎ Edit → isi alasan → simpan.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <p className="text-sm text-aurum-text-muted font-medium">
        {edited.length} transaksi diedit dalam periode ini
      </p>

      {edited.map((sale) => (
        <div key={sale.id} className="bg-aurum-surface border-2 border-blue-100 overflow-hidden">
          <button
            onClick={() => onDetail?.(sale)}
            className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-blue-50 transition"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm text-aurum-text">
                  {new Date(sale.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span className="text-xs text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 font-medium">
                  {(sale.edit_history ?? []).length}× diedit
                </span>
              </div>
              {sale.buyer_name && (
                <p className="text-base font-semibold text-aurum-text mt-0.5">
                  {sale.buyer_name.toUpperCase()}
                </p>
              )}
            </div>
            <p className="text-lg font-bold text-aurum-accent flex-shrink-0 font-body">
              Rp {formatHarga(sale.total)}
            </p>
          </button>

          <div className="border-t border-blue-100 divide-y divide-blue-50">
            {(sale.edit_history ?? []).map((h, i) => (
              <div key={i} className="px-4 py-3 bg-aurum-surface-raised">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-aurum-text">{h.note}</p>
                    <p className="text-xs text-aurum-text-muted mt-0.5">{h.by}</p>
                  </div>
                  <p className="text-xs text-aurum-text-muted flex-shrink-0 text-right">
                    {formatDT(h.at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
