import type { ProduksiBatchRow } from "../../schema";
import { fmtRp } from "../../utils";
import { subTitleCls } from "../shared/classNames";

export default function BatchDetail({ batch: b }: { batch: ProduksiBatchRow }) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className={subTitleCls}>Komponen Biaya</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-2 gap-2 text-sm">
          <div className="bg-aurum-bg px-2 py-1.5">
            <p className="text-aurum-text-muted text-sm">Bahan</p>
            <p className="font-semibold text-aurum-text">{fmtRp(b.costBreakdown.bahan)}</p>
          </div>
          <div className="bg-aurum-bg px-2 py-1.5">
            <p className="text-aurum-text-muted text-sm">Jahit</p>
            <p className="font-semibold text-aurum-text">{fmtRp(b.costBreakdown.jahit)}</p>
          </div>
          <div className="bg-aurum-bg px-2 py-1.5">
            <p className="text-aurum-text-muted text-sm">Bordir</p>
            <p className="font-semibold text-aurum-text">{fmtRp(b.costBreakdown.bordir)}</p>
          </div>
          <div className="bg-aurum-bg px-2 py-1.5">
            <p className="text-aurum-text-muted text-sm">Studio</p>
            <p className="font-semibold text-aurum-text">{fmtRp(b.costBreakdown.studio)}</p>
          </div>
          <div className="bg-aurum-bg px-2 py-1.5">
            <p className="text-aurum-text-muted text-sm">Lainnya</p>
            <p className="font-semibold text-aurum-text">{fmtRp(b.costBreakdown.lainnya)}</p>
          </div>
        </div>
      </div>
      <div>
        <h3 className={subTitleCls}>Performa Penjualan</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="bg-aurum-bg px-2 py-1.5">
            <p className="text-aurum-text-muted text-sm">Terjual Sejak Produksi</p>
            <p className="font-semibold text-aurum-text">{b.unitsSoldSinceProduksi} pcs</p>
          </div>
          <div className="bg-aurum-bg px-2 py-1.5">
            <p className="text-aurum-text-muted text-sm">Harga Jual Realisasi</p>
            <p className="font-semibold text-aurum-text">
              {b.avgHargaJualRealized > 0 ? fmtRp(b.avgHargaJualRealized) : "—"}
            </p>
          </div>
          <div className="bg-aurum-bg px-2 py-1.5 col-span-2">
            <p className="text-aurum-text-muted text-sm">Keuntungan Realisasi / Baju</p>
            <p
              className={`font-semibold ${b.marginRealizedPerItem < 0 ? "text-red-500" : "text-aurum-accent"}`}
            >
              {b.unitsSoldSinceProduksi > 0
                ? fmtRp(b.marginRealizedPerItem)
                : "Belum ada penjualan"}
            </p>
          </div>
        </div>
      </div>
      {b.modal > 0 && (
        <div className="flex justify-between items-center px-3 py-2 border border-aurum-accent">
          <span className="text-sm text-aurum-text-muted">Modal Batch Ini</span>
          <span className="font-bold text-sm text-aurum-accent">{fmtRp(b.modal)}</span>
        </div>
      )}
      {b.catatan && <p className="text-sm text-aurum-text-muted italic">{b.catatan}</p>}
    </div>
  );
}
