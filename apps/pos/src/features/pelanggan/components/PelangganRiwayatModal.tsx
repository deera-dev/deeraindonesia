import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useMemo, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import Struk from "../../../shared/components/Struk";
import { buildReturView } from "../../../shared/lib/returUtils";
import type { SaleItem } from "../../../shared/types";
import { ReturModal } from "../../daftar-penjualan";
import { useCreateRetur } from "../../penjualan";
import { useSalesByBuyerName, useSalesByPelanggan } from "../hooks";
import { fmtDate, groupSaleItems } from "../utils";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

export default function PelangganRiwayatModal({
  pelanggan,
  onClose,
}: {
  pelanggan: { id?: string | null; nama?: string | null; no_hp?: string | null } | null;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const isRegistered = !!pelanggan?.id;
  const byId = useSalesByPelanggan(
    isRegistered ? pelanggan?.id : null,
    isRegistered ? pelanggan?.nama : null,
  );
  const byName = useSalesByBuyerName(!isRegistered ? pelanggan?.nama : null);
  const { sales, loading, error, reload } = isRegistered ? byId : byName;
  const createRetur = useCreateRetur();
  const returView = useMemo(() => buildReturView(sales), [sales]);

  const [strukSale, setStrukSale] = useState<LocalSale | null>(null);
  const [returSale, setReturSale] = useState<LocalSale | null>(null);
  const [returSaving, setReturSaving] = useState(false);

  const totalTransaksi = sales.length;
  const totalOmzet = sales.reduce(
    (sum, s) => sum + (s.type === "retur" ? -1 : 1) * (Number(s.total) || 0),
    0,
  );
  const defaultOpen = totalTransaksi <= 3;

  async function handleReturConfirm(items: SaleItem[], total: number) {
    setReturSaving(true);
    try {
      await createRetur({ originalSale: returSale as LocalSale, items, total });
      setReturSale(null);
      toast.success("Retur berhasil — stok dikembalikan.");
      reload();
    } catch (err) {
      toast.error(friendlyError("mencatat retur", err));
    }
    setReturSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-2xl">
        <div className="flex items-start justify-between gap-3 px-4 py-4 border-b-2 border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-xl text-aurum-text truncate">{pelanggan?.nama}</h2>
            {pelanggan?.no_hp && (
              <a
                href={`tel:${pelanggan.no_hp}`}
                className="text-sm text-aurum-accent hover:underline mt-0.5 block"
              >
                {pelanggan.no_hp}
              </a>
            )}
            {!isRegistered && (
              <p className="text-[11px] text-aurum-warning mt-1">
                Belum terdaftar sebagai pelanggan — riwayat dicocokkan dari nama pembeli saja.
              </p>
            )}
            {!loading && !error && (
              <p className="text-xs text-aurum-text-muted mt-1">
                {totalTransaksi} transaksi &middot; Rp {formatHarga(totalOmzet)} bersih
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 text-aurum-text-muted hover:text-aurum-text text-2xl leading-none w-8 h-8 flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && (
            <p className="text-center text-sm text-aurum-text-muted py-10">Memuat riwayat...</p>
          )}
          {error && (
            <p className="text-center text-sm text-aurum-danger py-10">
              Gagal memuat riwayat. Pastikan koneksi internet aktif, lalu coba lagi.
            </p>
          )}
          {!loading && !error && sales.length === 0 && (
            <p className="text-center text-sm text-aurum-text-muted/70 py-10">
              Belum ada riwayat pembelian tercatat untuk pelanggan ini.
            </p>
          )}

          {!loading &&
            !error &&
            sales.map((raw) => {
              const s = returView.viewOf(raw);
              const rows = groupSaleItems(s.items);
              const isRetur = s.type === "retur";
              const origin = isRetur ? returView.originOf(raw) : null;
              return (
                <details
                  key={s.id}
                  open={defaultOpen}
                  className={`group border-2 ${isRetur ? "border-orange-300" : "border-aurum-border"}`}
                >
                  <summary className="cursor-pointer select-none list-none px-3 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span className="inline-block flex-shrink-0 text-aurum-text-muted/70 transition-transform group-open:rotate-90">
                        ›
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-aurum-text">{fmtDate(s.date)}</p>
                        <p className="text-xs text-aurum-text-muted/70">
                          {LABELS[s.location] ?? s.location}
                          {s.created_by_name ? ` · ${s.created_by_name}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0 flex items-center gap-2">
                      {isRetur && (
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-orange-600 border border-orange-300">
                          Retur
                        </span>
                      )}
                      <span className="text-sm font-semibold text-aurum-text">
                        Rp {formatHarga(s.total)}
                      </span>
                    </div>
                  </summary>

                  <div className="px-3 pb-3 space-y-2 border-t border-aurum-border pt-2">
                    {rows.map((r, i) => (
                      <div key={i} className="text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-aurum-text font-mono truncate">
                              {r.kode}
                              {r.size ? ` · ${r.size}` : ""}
                            </p>
                            <p className="text-xs text-aurum-text-muted/70">
                              {r.qty} pcs &times; Rp {formatHarga(r.harga)}
                              {r.warnaBreakdown.length > 0 &&
                                ` (${r.warnaBreakdown.map((w) => `${w.warna} ${w.qty}`).join(", ")})`}
                            </p>
                          </div>
                          <p className="flex-shrink-0 text-aurum-text font-medium">
                            Rp {formatHarga(r.subtotal)}
                          </p>
                        </div>
                      </div>
                    ))}
                    {s.retur_info && (
                      <p className="text-xs text-orange-600 text-right">
                        Sudah diretur {s.retur_info.pcs} pcs &middot; Rp{" "}
                        {formatHarga(s.retur_info.total)} (sudah dipotong dari total)
                      </p>
                    )}
                    {origin && (
                      <p className="text-xs text-orange-600">
                        Retur dari transaksi {fmtDate(origin.date)}
                      </p>
                    )}
                    {(s.discount ?? 0) > 0 && (
                      <p className="text-xs text-aurum-text-muted/70 text-right">
                        Diskon Rp {formatHarga(s.discount)}
                      </p>
                    )}

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        onClick={() => setStrukSale(s)}
                        className="text-xs text-aurum-text-muted hover:text-aurum-accent transition font-medium tracking-wide uppercase"
                      >
                        Lihat Struk
                      </button>
                      {!isRetur && (
                        <>
                          <span className="text-aurum-border">|</span>
                          <button
                            onClick={() => setReturSale(s)}
                            className="text-xs text-aurum-text-muted hover:text-orange-500 transition font-medium tracking-wide uppercase"
                          >
                            Retur
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </details>
              );
            })}
        </div>
      </div>

      {strukSale && <Struk sale={strukSale} onClose={() => setStrukSale(null)} />}
      {returSale && (
        <ReturModal
          sale={returSale}
          onClose={() => setReturSale(null)}
          onConfirm={handleReturConfirm}
          saving={returSaving}
        />
      )}
    </div>
  );
}
