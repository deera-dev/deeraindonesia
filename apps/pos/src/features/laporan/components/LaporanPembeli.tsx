import {
  EmptyState,
  Figure,
  GroupLabel,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { PelangganRiwayatModal } from "../../pelanggan";
import { type BuyerTotal, buyerTotals, locationTotals } from "../utils";
import BuyerTable from "./BuyerTable";

const rowClass = "!py-1.5 !px-4";

export default function LaporanPembeli({ sales }: { sales: LocalSale[] }) {
  const [opened, setOpened] = useState<BuyerTotal | null>(null);
  const wide = useWideScreen(TABLE_WIDTH);
  const realSales = sales.filter((s) => s.type !== "retur");
  const buyers = buyerTotals(realSales);
  const locations = locationTotals(realSales);
  const anonim = realSales.filter((s) => !s.buyer_name).length;

  return (
    <div className="px-4 pb-6">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(2,260px)]">
        <Figure label="Pembeli tercatat" value={buyers.length} note="nama" />
        <Figure label="Tanpa nama" value={anonim} note="transaksi" />
      </div>
      <div className="contents xl:grid xl:grid-cols-[minmax(0,1fr)_330px] xl:gap-4 xl:items-start [html[data-dock]_&]:max-[1699px]:block">
        {buyers.length > 0 && (
          <div className="contents xl:block">
            <GroupLabel>Belanja terbanyak</GroupLabel>
            {wide ? (
              <BuyerTable buyers={buyers} openKey={opened?.key ?? null} onOpen={setOpened} />
            ) : (
              <RowList className="!gap-1.5">
                {buyers.map((b) => (
                  <PhotoRow
                    key={b.key}
                    showPhoto={false}
                    className={rowClass}
                    title={b.nama}
                    aside={`Rp ${formatHarga(b.total) || "0"}`}
                    onOpen={() => setOpened(b)}
                  >
                    <RowMeta truncate>
                      {[`${b.count} transaksi`, b.hp].filter(Boolean).join(", ")}
                    </RowMeta>
                  </PhotoRow>
                ))}
              </RowList>
            )}
          </div>
        )}
        {locations.length > 0 && (
          <div className="contents xl:block">
            <GroupLabel>Per lokasi</GroupLabel>
            <RowList className="!gap-1.5">
              {locations.map((l) => (
                <PhotoRow
                  key={l.loc}
                  showPhoto={false}
                  className={rowClass}
                  title={getMarketLabel(l.loc)}
                  aside={`Rp ${formatHarga(l.total) || "0"}`}
                >
                  <RowMeta>{l.count} transaksi</RowMeta>
                </PhotoRow>
              ))}
            </RowList>
          </div>
        )}
      </div>
      {buyers.length === 0 && locations.length === 0 && (
        <EmptyState message="Belum ada data pembeli" />
      )}
      {opened && (
        <PelangganRiwayatModal
          pelanggan={
            opened.pelangganId
              ? { id: opened.pelangganId, nama: opened.nama, no_hp: opened.hp }
              : { nama: opened.nama }
          }
          onClose={() => setOpened(null)}
        />
      )}
    </div>
  );
}
