import {
  DOC,
  DocGroup,
  DocLine,
  DocNote,
  DocRow,
  DocSheet,
  DocTotal,
} from "@deera/shared/components/DocSheet";
import type { Product } from "@deera/shared/features/products/schema";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { forwardRef } from "react";
import { splitSpreads } from "../extraSpread";
import type { HppTemplate } from "../schema";
import { biayaLainBreakdown, calcQtyPerBaju, fmt4, fmtRp } from "../utils";

/** The total in a solid block of its own, so it can't be read as one of the costs below it. */
function TotalBlock({ kode, total, photo }: { kode: string; total: string; photo: string | null }) {
  return (
    <div style={{ background: DOC.green, color: "#fff", padding: 14, marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {photo && (
          <img
            src={photo}
            alt={kode}
            crossOrigin="anonymous"
            style={{
              width: 66,
              height: 88,
              objectFit: "cover",
              objectPosition: "top",
              flexShrink: 0,
              display: "block",
            }}
          />
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 20, fontWeight: 700, overflowWrap: "anywhere" }}>{kode}</div>
          <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>Total HPP per baju</div>
        </div>
      </div>
      <div
        style={{
          fontSize: Math.min(46, Math.floor(450 / Math.max(total.length, 1))),
          fontWeight: 700,
          lineHeight: 1.1,
          marginTop: 8,
          whiteSpace: "nowrap",
        }}
      >
        {total}
      </div>
    </div>
  );
}

const HPPShareCard = forwardRef<HTMLDivElement, { tpl: HppTemplate; produk?: Product | null }>(
  function HPPShareCard({ tpl, produk }, ref) {
    const biayaLain = biayaLainBreakdown({
      upah_jahit: tpl.upah_jahit,
      bordir: tpl.bordir,
      kancing_qty: tpl.kancing_qty,
      kancing_extra: tpl.kancing_extra,
      biaya_studio: tpl.biaya_studio,
      config: tpl.config_snapshot ?? {},
    }).filter((b) => b.val > 0);

    const totalBiayaLain = biayaLain.reduce((s, b) => s + b.val, 0);

    const biayaBahan = Math.max(0, (tpl.total_hpp ?? 0) - totalBiayaLain);
    const { shared, extras } = splitSpreads(tpl.bahan_items);
    const bahanItems = [
      ...shared,
      ...extras.map((b) => ({ ...b, nama_bahan: `${b.nama_bahan}, gelar tambahan` })),
    ];

    return (
      <DocSheet ref={ref} width={320} title="HPP" subtitle="Laporan internal Deera Indonesia">
        <TotalBlock
          kode={tpl.kode_produk}
          total={fmtRp(tpl.total_hpp)}
          photo={produk?.image ? cldUrl(produk.image, { width: 600 }) : null}
        />

        {bahanItems.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <DocGroup left="Pemakaian Bahan" />
            {bahanItems.map((b, i) => {
              const satuan = b.satuan || "yard";
              return (
                <DocRow key={i} zebra={i % 2 === 1}>
                  <div style={{ fontSize: 12, fontWeight: 700, overflowWrap: "anywhere" }}>
                    {b.nama_bahan}
                  </div>
                  <div style={{ fontSize: 11, color: DOC.muted, marginTop: 2 }}>
                    {fmt4(Number(b.qty_per_baju) || calcQtyPerBaju(b))} {satuan}/baju ×{" "}
                    {fmtRp(b.harga_satuan)}/{satuan}
                  </div>
                </DocRow>
              );
            })}
            <DocTotal label="Total Biaya Bahan" value={fmtRp(biayaBahan)} />
          </div>
        )}

        {biayaLain.length > 0 && (
          <>
            <DocGroup left="Biaya Lain" />
            {biayaLain.map((item, i) => (
              <DocRow key={i} zebra={i % 2 === 1}>
                <DocLine left={item.label} right={fmtRp(item.val)} />
              </DocRow>
            ))}
          </>
        )}

        {tpl.catatan && <DocNote title="Catatan">{tpl.catatan}</DocNote>}
      </DocSheet>
    );
  },
);

export default HPPShareCard;
