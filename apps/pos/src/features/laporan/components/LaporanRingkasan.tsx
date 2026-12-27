import { formatHarga } from "@deera/shared/lib/constants";
import type { ReactNode } from "react";
import type { LocalSale } from "../../../lib/db";
import { effectiveQty } from "../../../shared/lib/salesUtils";
import type { LaporanSubTab } from "../subTabs";

function Stat({ label, value, accent }: { label: ReactNode; value: ReactNode; accent?: string }) {
  return (
    <div>
      <p className="text-[10px] text-aurum-text-muted/70 uppercase tracking-[0.12em]">{label}</p>
      <p className={`font-body text-lg leading-tight mt-1 ${accent ?? "text-aurum-text"}`}>
        {value}
      </p>
    </div>
  );
}

export default function LaporanRingkasan({
  sales,
  onNavigate,
}: {
  sales: LocalSale[];
  onNavigate: (subTab: LaporanSubTab) => void;
}) {
  const realSales = sales.filter((s) => s.type !== "retur");

  const omset = realSales.reduce((s, t) => s + (t.total ?? 0), 0);
  const totalPcs = realSales.reduce(
    (s, t) => s + (t.items ?? []).reduce((ss, item) => ss + (effectiveQty(item) ?? 0), 0),
    0,
  );

  const keluarMap: Record<string, number> = {};
  for (const t of realSales) {
    for (const item of t.items ?? []) {
      const key = `${item.kode}|${item.size}`;
      keluarMap[key] = (keluarMap[key] ?? 0) + effectiveQty(item);
    }
  }
  const topStok = Object.entries(keluarMap)
    .map(([key, qty]) => {
      const [kode, size] = key.split("|");
      return { kode, size, qty };
    })
    .sort((a, b) => b.qty - a.qty)[0];

  const buyerMap: Record<string, { nama: string; total: number }> = {};
  for (const t of realSales) {
    if (!t.buyer_name) continue;
    const key = t.buyer_name.trim().toLowerCase();
    if (!buyerMap[key]) buyerMap[key] = { nama: t.buyer_name, total: 0 };
    (buyerMap[key] as { nama: string; total: number }).total += t.total ?? 0;
  }
  const topBuyer = Object.values(buyerMap).sort((a, b) => b.total - a.total)[0];

  return (
    <div className="p-4 space-y-3">
      <div className="relative bg-aurum-surface border border-transparent overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-aurum-accent/0 via-aurum-accent/60 to-aurum-accent/0" />
        <div className="px-4 py-3 border-b border-aurum-border flex items-center justify-between">
          <p className="font-body text-[11px] text-aurum-text-muted font-semibold">Transaksi</p>
          <button
            type="button"
            onClick={() => onNavigate("transaksi")}
            className="text-[10px] font-body font-semibold text-aurum-accent hover:text-aurum-accent transition uppercase tracking-[0.12em] flex items-center gap-1 flex-shrink-0 border border-aurum-accent/30 hover:border-aurum-accent px-2 py-1"
          >
            Detail <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="px-4 py-3.5 border-b border-aurum-border space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Stat
                label="Omset"
                value={omset > 0 ? `Rp ${formatHarga(omset)}` : "—"}
                accent="text-aurum-accent"
              />
            </div>
            <Stat label="Transaksi" value={realSales.length} />
            <Stat label="Pcs Terjual" value={totalPcs} />
          </div>
        </div>

        <div className="px-4 py-3 border-b border-aurum-border">
          <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.12em] mb-2">
            Stok
          </p>
          {topStok ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] text-aurum-text-muted/70 uppercase tracking-[0.12em]">
                  Produk Terlaris
                </p>
                <p className="font-display text-base text-aurum-text mt-0.5 truncate">
                  {topStok.kode}{" "}
                  <span className="text-aurum-text-muted text-sm">· {topStok.size}</span>
                </p>
              </div>
              <p className="font-body text-lg text-aurum-accent flex-shrink-0">{topStok.qty} pcs</p>
            </div>
          ) : (
            <p className="text-sm text-aurum-text-muted/70">Belum ada data stok</p>
          )}
        </div>

        <div className="px-4 py-3">
          <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.12em] mb-2">
            Pembeli
          </p>
          {topBuyer ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] text-aurum-text-muted/70 uppercase tracking-[0.12em]">
                  Top Pembeli
                </p>
                <p className="font-display text-base text-aurum-text mt-0.5 truncate">
                  {topBuyer.nama}
                </p>
              </div>
              <p className="font-body text-lg text-aurum-accent flex-shrink-0">
                Rp {formatHarga(topBuyer.total)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-aurum-text-muted/70">Belum ada data pembeli bernama</p>
          )}
        </div>
      </div>
    </div>
  );
}
