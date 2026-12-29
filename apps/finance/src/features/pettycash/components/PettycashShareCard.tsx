import {
  DOC,
  DocHero,
  DocLine,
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
        <DocHero
          label="Saldo Sekarang"
          value={fmtRp(saldo)}
          note={`Periode ${periodeLabel}`}
          negative={saldo < 0}
        />

        {rows.length > 0 && (
          <>
            <DocTableHead left={`TRANSAKSI (${rows.length})`} right="JUMLAH" />
            {rows.map((r, i) => (
              <DocRow key={r.id ?? i} zebra={i % 2 === 1}>
                <DocLine
                  left={r.keterangan || r.kategori || "—"}
                  right={`${r.jenis === "isi" ? "+" : "-"}${fmtRp(r.jumlah)}`}
                  color={r.jenis === "isi" ? DOC.plus : DOC.red}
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
