import { EmptyState, Input, Modal, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { matchWords } from "@deera/shared/lib/suggest";
import { useState } from "react";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import type { LocalSale } from "../../../lib/db";
import { isSameSale } from "../../../shared/lib/returUtils";
import { useReturnableSales } from "../../pelanggan";
import { saleCodes, salePcs, saleTanggal } from "../utils";

const SEARCH_FROM = 6;

export default function OtherSalesPicker({
  sale,
  picked,
  onClose,
  onPick,
}: {
  sale: LocalSale;
  picked: LocalSale[];
  onClose: () => void;
  onPick: (sale: LocalSale) => void;
}) {
  const [search, setSearch] = useState("");
  const { sales, loading, isLocalOnly } = useReturnableSales(sale);
  const photoOf = useProductPhotos();

  const others = sales.filter((s) => !picked.some((p) => isSameSale(p, s)));
  const codes = [...new Set(others.flatMap(saleCodes))];
  const searchRef = useFieldPicks(matchWords(codes, search));
  const q = search.trim().toLowerCase();
  const shown = others.filter((s) => saleCodes(s).some((kode) => kode.toLowerCase().includes(q)));

  return (
    <Modal
      open
      compact
      closeOnBack
      title="Transaksi lain"
      subtitle={sale.buyer_name || undefined}
      onClose={onClose}
    >
      <div className="space-y-3 font-body">
        {others.length >= SEARCH_FROM && (
          <Input
            ref={searchRef}
            type="search"
            aria-label="Cari kode barang"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode barang"
          />
        )}
        {isLocalOnly && (
          <p className="text-sm text-aurum-warning">
            Internet belum nyambung, jadi cuma transaksi yang ada di HP ini.
          </p>
        )}
        {loading ? (
          <p className="text-center text-base text-aurum-text-muted py-10">Memuat transaksi...</p>
        ) : shown.length === 0 ? (
          <EmptyState
            message={
              q
                ? `Tidak ada transaksi dengan kode "${search.trim()}".`
                : "Tidak ada transaksi lain yang barangnya bisa diretur."
            }
          />
        ) : (
          <div className="space-y-1">
            {shown.map((s) => {
              const kodes = saleCodes(s);
              return (
                <PhotoRow
                  key={s.client_ref ?? s.id}
                  className="!bg-aurum-surface-raised"
                  photo={photoOf(kodes[0])}
                  badge={kodes.length > 1 && `+${kodes.length - 1}`}
                  title={saleTanggal(s.date)}
                  aside={`Rp ${formatHarga(s.total) || "0"}`}
                  onOpen={() => onPick(s)}
                >
                  <RowMeta tone="strong">{kodes.join(", ")}</RowMeta>
                  <RowMeta>
                    {salePcs(s)} pcs · {getMarketLabel(s.location)}
                  </RowMeta>
                </PhotoRow>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
