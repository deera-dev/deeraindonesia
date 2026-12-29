import {
  DOC,
  DocBox,
  DocLine,
  DocPair,
  DocRow,
  DocSheet,
  DocTableHead,
} from "@deera/shared/components/DocSheet";
import { forwardRef } from "react";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import type { Pettycash } from "../schema";

interface PettycashShareCardProps {
  rows: Pettycash[];
  fromDate: string;
  toDate: string;
  saldo: number;
}

const PettycashShareCard = forwardRef<HTMLDivElement, PettycashShareCardProps>(
  function PettycashShareCard({ rows, fromDate, toDate, saldo }, ref) {
    const periodeLabel =
      fromDate === toDate
        ? fmtTanggalPendek(fromDate)
        : `${fmtTanggalPendek(fromDate)} — ${fmtTanggalPendek(toDate)}`;

    return (
      <DocSheet
        ref={ref}
        width={320}
        title="PETTY CASH"
        subtitle="Laporan internal Deera Indonesia"
      >
        <DocBox title="RINGKASAN">
          <DocPair label="Periode" value={periodeLabel} />
          <DocPair
            label="Saldo Sekarang"
            value={fmtRp(saldo)}
            color={saldo >= 0 ? DOC.green : "#B71C1C"}
          />
        </DocBox>

        {rows.length > 0 && (
          <>
            <DocTableHead left={`TRANSAKSI (${rows.length})`} right="JUMLAH" />
            {rows.map((r, i) => (
              <DocRow key={r.id ?? i} zebra={i % 2 === 1}>
                <DocLine
                  left={r.keterangan || r.kategori || "—"}
                  right={`${r.jenis === "isi" ? "+" : "-"}${fmtRp(r.jumlah)}`}
                  color={r.jenis === "isi" ? DOC.plus : "#B71C1C"}
                />
                <DocLine sub left={fmtTanggalPendek(r.tanggal)} />
              </DocRow>
            ))}
          </>
        )}
      </DocSheet>
    );
  },
);

export default PettycashShareCard;
