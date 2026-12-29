import { DOC, DocLine, DocRow, DocSheet, DocTableHead } from "@deera/shared/components/DocSheet";
import { forwardRef } from "react";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import type { Pettycash } from "../schema";

const RED = "#B71C1C";

/** The balance is what people open this report for. Long amounts shrink to stay on one line. */
function Balance({ saldo, periode }: { saldo: number; periode: string }) {
  const amount = fmtRp(saldo);
  return (
    <div style={{ background: DOC.tint, padding: "12px 12px 10px", marginBottom: 12 }}>
      <div style={{ color: DOC.ink, fontSize: 12, fontWeight: 700 }}>Saldo Sekarang</div>
      <div
        style={{
          color: saldo >= 0 ? DOC.green : RED,
          fontSize: Math.min(34, Math.floor(480 / amount.length)),
          fontWeight: 700,
          lineHeight: 1.2,
          whiteSpace: "nowrap",
        }}
      >
        {amount}
      </div>
      <div style={{ color: DOC.muted, fontSize: 11, marginTop: 4 }}>Periode {periode}</div>
    </div>
  );
}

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
        <Balance saldo={saldo} periode={periodeLabel} />

        {rows.length > 0 && (
          <>
            <DocTableHead left={`TRANSAKSI (${rows.length})`} right="JUMLAH" />
            {rows.map((r, i) => (
              <DocRow key={r.id ?? i} zebra={i % 2 === 1}>
                <DocLine
                  left={r.keterangan || r.kategori || "—"}
                  right={`${r.jenis === "isi" ? "+" : "-"}${fmtRp(r.jumlah)}`}
                  color={r.jenis === "isi" ? DOC.plus : RED}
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
