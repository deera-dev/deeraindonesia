import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { useAnalyticsProducts } from "../../hooks";
import { fmtDecimal, fmtNumber, fmtPercent, fmtRpShort } from "../../utils";
import CodeDetail from "../shared/CodeDetail";
import { boards2, boards4, boards5, sectionTitleCls, subTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import Leaderboard, { type MetricValue } from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";

const fmtQtyPcs = (v: MetricValue) => `${fmtNumber(v)} pcs`;
const fmtQtyPerHari = (v: MetricValue) => `${fmtDecimal(v, 2)} pcs/hari`;
const fmtHariCover = (v: MetricValue) => `${fmtDecimal(v, 1)} hari`;
const marginColor = (v: MetricValue) => (Number(v) < 0 ? "text-red-500" : "text-aurum-accent");

export default function ProductsTab() {
  const { leaderboard, harga, movement, inventory, loading, error, refetch } =
    useAnalyticsProducts();
  const isWide = useWideScreen(TABLE_WIDTH);
  const [kode, setKode] = useState<string | null>(null);

  if (error) {
    return <ErrorState message="Gagal memuat Produk." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        {["Produk Terbaik", "Harga", "Kecepatan Terjual", "Stok"].map((title) => (
          <section key={title}>
            <h2 className={sectionTitleCls}>{title}</h2>
            <LoadingState variant="list" rows={3} />
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Produk Terbaik</h2>
        <div className={boards5}>
          <div>
            <h3 className={subTitleCls}>Produk Terlaris</h3>
            <Leaderboard
              onPick={setKode}
              items={leaderboard.terlaris}
              bars
              valueFormatter={fmtQtyPcs}
              emptyMessage="Belum ada penjualan pada periode ini."
            />
          </div>
          <div>
            <h3 className={subTitleCls}>Penjualan Tertinggi</h3>
            <Leaderboard
              onPick={setKode}
              items={leaderboard.omsetTertinggi}
              bars
              valueFormatter={fmtRpShort}
              emptyMessage="Belum ada penjualan pada periode ini."
            />
          </div>
          <div>
            <h3 className={subTitleCls}>Keuntungan Tertinggi</h3>
            <Leaderboard
              onPick={setKode}
              items={leaderboard.profitTertinggi}
              bars
              valueFormatter={fmtRpShort}
              emptyMessage="Belum ada keuntungan pada periode ini."
            />
          </div>
          <div>
            <h3 className={subTitleCls}>Persentase Keuntungan Tertinggi</h3>
            <Leaderboard
              onPick={setKode}
              items={leaderboard.marginTertinggi}
              valueFormatter={fmtPercent}
              valueClassName={marginColor}
              emptyMessage="Belum ada data."
            />
          </div>
          <div>
            <h3 className={subTitleCls}>Persentase Keuntungan Terendah</h3>
            <Leaderboard
              onPick={setKode}
              items={leaderboard.marginTerendah}
              valueFormatter={fmtPercent}
              valueClassName={marginColor}
              emptyMessage="Belum ada data."
            />
          </div>
        </div>
      </section>

      <div className="space-y-7 sm:space-y-8 2xl:space-y-0 2xl:grid 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] 2xl:gap-5">
        <details className="group" open={isWide}>
          <summary className="cursor-pointer select-none list-none">
            <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
              <span className="inline-block transition-transform group-open:rotate-90">›</span>
              Harga
            </h2>
          </summary>
          <div className={boards4}>
            <div>
              <h3 className={subTitleCls}>Harga Jual Tertinggi</h3>
              <Leaderboard
                onPick={setKode}
                items={harga.hargaJualTertinggi}
                valueFormatter={fmtRpShort}
                emptyMessage="Belum ada transaksi pada periode ini."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Harga Jual Terendah</h3>
              <Leaderboard
                onPick={setKode}
                items={harga.hargaJualTerendah}
                valueFormatter={fmtRpShort}
                emptyMessage="Belum ada transaksi pada periode ini."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Modal Tertinggi</h3>
              <Leaderboard
                onPick={setKode}
                items={harga.hppTertinggi}
                valueFormatter={fmtRpShort}
                emptyMessage="Belum ada transaksi pada periode ini."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Modal Terendah</h3>
              <Leaderboard
                onPick={setKode}
                items={harga.hppTerendah}
                valueFormatter={fmtRpShort}
                emptyMessage="Belum ada transaksi pada periode ini."
              />
            </div>
          </div>
        </details>

        <details className="group" open={isWide}>
          <summary className="cursor-pointer select-none list-none">
            <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
              <span className="inline-block transition-transform group-open:rotate-90">›</span>
              Kecepatan Terjual
            </h2>
          </summary>
          <div className={boards2}>
            <div>
              <h3 className={subTitleCls}>Paling Cepat Terjual</h3>
              <Leaderboard
                onPick={setKode}
                items={movement.fastMoving}
                bars
                valueFormatter={fmtQtyPerHari}
                emptyMessage="Belum ada penjualan pada periode ini."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Paling Lambat Terjual</h3>
              <Leaderboard
                onPick={setKode}
                items={movement.slowMoving}
                valueFormatter={fmtQtyPerHari}
                emptyMessage="Belum ada penjualan pada periode ini."
              />
            </div>
          </div>
        </details>
      </div>

      <section>
        <h2 className={sectionTitleCls}>Stok</h2>
        <div className={`${boards4} xl:[&_h3]:min-h-12 2xl:[&_h3]:min-h-0`}>
          <div>
            <h3 className={subTitleCls}>Stok Terbanyak</h3>
            <Leaderboard
              onPick={setKode}
              items={inventory.stokTerbanyak}
              bars
              valueFormatter={fmtQtyPcs}
              emptyMessage="Belum ada data stok."
            />
          </div>
          <div>
            <h3 className={subTitleCls}>Hampir Habis</h3>
            <Leaderboard
              onPick={setKode}
              items={inventory.stokHampirHabis}
              valueFormatter={fmtHariCover}
              valueClassName={() => "text-amber-500"}
              emptyMessage="Tidak ada produk hampir habis."
            />
          </div>
          <div>
            <h3 className={subTitleCls}>Tidak Ada Penjualan (Periode Ini)</h3>
            <Leaderboard
              onPick={setKode}
              items={inventory.tidakAdaPenjualanPeriode}
              bars
              valueFormatter={fmtQtyPcs}
              emptyMessage="Semua produk berstok terjual pada periode ini."
            />
          </div>
          <div>
            <h3 className={subTitleCls}>Tidak Pernah Terjual (Sepanjang Waktu)</h3>
            <Leaderboard
              onPick={setKode}
              items={inventory.tidakPernahTerjual}
              bars
              valueFormatter={fmtQtyPcs}
              emptyMessage="Semua produk pernah terjual."
            />
          </div>
        </div>
      </section>
      <CodeDetail kode={kode} onClose={() => setKode(null)} />
    </div>
  );
}
