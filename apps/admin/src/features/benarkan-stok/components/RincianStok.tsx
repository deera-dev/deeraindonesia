import type { BenarkanBase, BenarkanItem } from "../utils";
import WarnaDetail from "./WarnaDetail";

/** How the expected stock comes about, and the pieces per color. */
export default function RincianStok({
  item,
  canFix,
}: {
  item: BenarkanBase & Partial<BenarkanItem>;
  canFix: boolean;
}) {
  const retur = item.retur > 0 ? ` dikurangi retur ${item.retur}` : "";
  return (
    <>
      <p className="font-body text-sm text-aurum-text-muted">
        Produksi {item.produksi}
        {item.reject > 0 && `, reject ${item.reject}`}, sudah laku {item.sudahLaku} (terjual{" "}
        {item.terjual}
        {retur}, dikirim {item.dikirim}). Stok harusnya {Math.max(item.target, 0)}, tercatat{" "}
        {item.stok}.
      </p>
      <WarnaDetail warna={item.warna} />
      {canFix && (
        <p className="font-body text-sm text-aurum-text-muted">
          {item.pakaiPola
            ? "Dipotong rata antar warna mengikuti Buku Potongan: warna yang paling kelebihan dibanding potongan dikurangi terjual dipotong duluan."
            : "Buku Potongan belum lengkap, jadi warna yang stoknya paling banyak dipotong duluan sampai rata."}{" "}
          Gudang dulu, baru lokasi lain.
        </p>
      )}
    </>
  );
}
