import { Button, Figure, Modal, OverflowMenu } from "@deera/shared/components/aurum";
import { splitSpreads } from "../extraSpread";
import type { BahanItem, HppTemplate } from "../schema";
import { biayaLainBreakdown, calcQtyPerBaju, fmt4, fmtRp } from "../utils";
import { headingCls, MoneyLine, mutedCls } from "./fields";

function BahanLines({ bahan, isExtra }: { bahan: BahanItem; isExtra?: boolean }) {
  const nBaju = Math.max(Number(bahan.untuk_n_baju) || 1, 1);
  const perBaju = Number(bahan.qty_per_baju) || calcQtyPerBaju(bahan);
  const harga = Number(bahan.harga_satuan) || 0;
  const warna =
    bahan.jenis === "motif" ? (bahan.warna_qtys ?? []).filter((w) => Number(w.qty) > 0) : [];
  return (
    <li className="font-body">
      <div className="flex justify-between gap-3 text-base font-bold">
        <span className="min-w-0">{bahan.nama_bahan}</span>
        <span className="shrink-0 tabular-nums">
          {fmtRp(Number(bahan.subtotal) || Math.round(perBaju * harga))}
        </span>
      </div>
      {isExtra && (
        <p className={mutedCls}>
          Gelar tambahan, {fmt4(Number(bahan.qty_dipakai) || 0)} {bahan.satuan_ukur || bahan.satuan}{" "}
          buat {nBaju} baju
        </p>
      )}
      <p className={mutedCls}>
        {fmt4(perBaju)} {bahan.satuan} × {fmtRp(harga)}
      </p>
      {warna.length > 0 && (
        <p className={mutedCls}>
          {warna
            .map((w, i) => `${w.warna || `Warna ${i + 1}`} ${fmt4(Number(w.qty) / nBaju)}`)
            .join(", ")}{" "}
          {bahan.satuan_ukur || bahan.satuan} per baju
        </p>
      )}
    </li>
  );
}

/** What one code costs and why. */
export default function HppDetailModal({
  tpl,
  photo,
  onClose,
  onEdit,
  onDelete,
  onShare,
}: {
  tpl: HppTemplate;
  photo?: string | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onShare: () => void;
}) {
  const { shared, extras } = splitSpreads(tpl.bahan_items);
  const nBaju = Number(shared[0]?.untuk_n_baju ?? 1);
  const costs = biayaLainBreakdown({
    upah_jahit: tpl.upah_jahit,
    bordir: tpl.bordir,
    kancing_qty: tpl.kancing_qty,
    kancing_extra: tpl.kancing_extra,
    biaya_studio: tpl.biaya_studio,
    config: tpl.config_snapshot ?? {},
  }).filter((b) => b.val > 0);

  return (
    <Modal
      open
      dock
      compact
      closeOnBack
      title={tpl.kode_produk}
      subtitle={nBaju > 1 ? `Sekali gelar ${nBaju} baju` : undefined}
      photo={photo ?? null}
      onClose={onClose}
      footer={
        <>
          <Button className="flex-1" onClick={onEdit}>
            Ubah
          </Button>
          <Button variant="outline" onClick={onShare}>
            Bagikan
          </Button>
          <OverflowMenu
            label={`Aksi lain untuk ${tpl.kode_produk}`}
            items={[{ key: "hapus", label: "Hapus", destructive: true, onClick: onDelete }]}
          />
        </>
      }
    >
      <div className="space-y-5">
        <Figure label="HPP per baju" value={fmtRp(tpl.total_hpp)} />
        {tpl.bahan_items?.length > 0 && (
          <section aria-label="Bahan">
            <h3 className={`mb-2 ${headingCls}`}>Bahan</h3>
            <ul className="space-y-3">
              {shared.map((b, i) => (
                <BahanLines key={i} bahan={b} />
              ))}
              {extras.map((b, i) => (
                <BahanLines key={`extra-${i}`} bahan={b} isExtra />
              ))}
            </ul>
          </section>
        )}
        {costs.length > 0 && (
          <section aria-label="Ongkos">
            <h3 className={`mb-2 ${headingCls}`}>Ongkos</h3>
            <div className="space-y-1.5">
              {costs.map((c) => (
                <MoneyLine key={c.label} label={c.label} value={fmtRp(c.val)} />
              ))}
            </div>
          </section>
        )}
        {tpl.catatan && <p className={mutedCls}>{tpl.catatan}</p>}
      </div>
    </Modal>
  );
}
