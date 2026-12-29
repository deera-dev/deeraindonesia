import {
  DOC,
  DocHero,
  DocNote,
  DocRow,
  DocSheet,
  DocStat,
  DocStats,
  DocTableHead,
} from "@deera/shared/components/DocSheet";
import { formatHarga } from "@deera/shared/lib/constants";
import { forwardRef } from "react";

export interface PasarSheetData {
  locLabel: string;
  dateLabel: string;
  transaksi: number;
  omset: number;
  pcs: number;
  totalRetur: number;
  returCount: number;
  topProds: { kode: string; qty: number }[];
}

const LaporanPasarShareSheet = forwardRef<HTMLDivElement, { data: PasarSheetData }>(
  function LaporanPasarShareSheet({ data }, ref) {
    const { locLabel, dateLabel, transaksi, omset, pcs, totalRetur, returCount } = data;
    return (
      <DocSheet ref={ref} width={400} title="LAPORAN PASAR" subtitle={`${locLabel} · ${dateLabel}`}>
        {transaksi === 0 ? (
          <DocNote>Belum ada transaksi di {locLabel} hari ini</DocNote>
        ) : (
          <>
            <DocHero label="Omset" value={`Rp ${formatHarga(omset) || "0"}`} negative={omset < 0} />
            <DocStats>
              <DocStat label="Barang" value={`${pcs} pcs`} />
              <DocStat label="Transaksi" value={String(transaksi)} />
              <DocStat
                label="Retur"
                value={totalRetur > 0 ? `Rp ${formatHarga(totalRetur)}` : "—"}
                sub={returCount > 0 ? `${returCount} retur` : "tidak ada"}
              />
            </DocStats>
            {data.topProds.length > 0 && (
              <>
                <DocTableHead left="TOP PRODUK TERJUAL" right="JUMLAH" />
                {data.topProds.map((p, i) => (
                  <DocRow key={p.kode} zebra={i % 2 === 1}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <span>
                        <span style={{ color: DOC.green, fontWeight: 700, marginRight: 8 }}>
                          {i + 1}.
                        </span>
                        {p.kode}
                      </span>
                      <span style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{p.qty} pcs</span>
                    </div>
                  </DocRow>
                ))}
              </>
            )}
          </>
        )}
      </DocSheet>
    );
  },
);

export default LaporanPasarShareSheet;
