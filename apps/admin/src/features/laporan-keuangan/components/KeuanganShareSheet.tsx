import {
  DOC,
  DocHero,
  DocLine,
  DocNote,
  DocPair,
  DocRow,
  DocSheet,
  DocStat,
  DocStats,
  DocTableHead,
} from "@deera/shared/components/DocSheet";
import { formatHarga } from "@deera/shared/lib/constants";
import { forwardRef } from "react";
import type { KeuanganRow, KeuanganSummary, WeekRow } from "../schema";
import { fmtSigned } from "../utils";

const RED = "#B71C1C";

function fmtHari(date: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", opts);
}

function periode(days: [string, KeuanganRow][]): string | undefined {
  const dates = days
    .map(([d]) => d)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (dates.length === 0) return undefined;
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  const first = fmtHari(dates[0]!, opts);
  const last = fmtHari(dates[dates.length - 1]!, opts);
  return first === last ? first : `${first} – ${last}`;
}

function Amounts({ omset, keuntungan }: { omset: number; keuntungan: number }) {
  return (
    <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
      <div style={{ fontWeight: 700, color: omset < 0 ? RED : DOC.ink }}>{fmtSigned(omset)}</div>
      {keuntungan !== 0 && (
        <div style={{ fontSize: 10, color: keuntungan < 0 ? RED : DOC.plus }}>
          {keuntungan < 0 ? "" : "+"}
          {fmtSigned(keuntungan)}
        </div>
      )}
    </div>
  );
}

const KeuanganShareSheet = forwardRef<
  HTMLDivElement,
  {
    summary: KeuanganSummary;
    days: [string, KeuanganRow][];
    weeks: WeekRow[];
    rataMingguan: number;
    bestWeek: WeekRow | null;
  }
>(function KeuanganShareSheet({ summary, days, weeks, rataMingguan, bestWeek }, ref) {
  const { omset, modal, keuntungan, totalDiskon, totalRetur, marginPct, transaksi, returCount } =
    summary;
  return (
    <DocSheet ref={ref} width={420} title="LAPORAN KEUANGAN" subtitle={periode(days)}>
      <DocHero
        label="Omset"
        value={`Rp ${formatHarga(omset) || "0"}`}
        note={`${transaksi} transaksi`}
        negative={omset < 0}
      />
      <DocStats>
        <DocStat
          label="Keuntungan"
          value={keuntungan !== 0 ? `Rp ${fmtSigned(keuntungan)}` : "—"}
          sub={`Margin ${marginPct}%`}
        />
        <DocStat
          label="Modal (HPP)"
          value={modal > 0 ? `Rp ${formatHarga(modal)}` : "—"}
          sub="total biaya produk"
        />
        <DocStat
          label="Total Diskon"
          value={totalDiskon > 0 ? `Rp ${formatHarga(totalDiskon)}` : "—"}
          sub="udah kepotong dari untung"
        />
      </DocStats>

      {totalRetur > 0 && (
        <DocNote title="RETUR">
          Total Retur: Rp {formatHarga(totalRetur)} ({returCount} transaksi)
        </DocNote>
      )}

      {weeks.length >= 2 && (
        <div style={{ marginBottom: 10 }}>
          <DocTableHead left="RINGKASAN MINGGUAN" right="OMSET" />
          <DocRow>
            <DocPair label="Rata-rata/Minggu" value={fmtSigned(rataMingguan)} />
            <DocPair
              label="Minggu Terbaik"
              value={bestWeek ? fmtSigned(bestWeek.omset) : "—"}
              color={bestWeek && bestWeek.omset < 0 ? RED : DOC.plus}
            />
          </DocRow>
          {weeks.map((w, i) => (
            <DocRow key={w.key} zebra={i % 2 === 0}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <DocLine left={w.label} />
                  <DocLine sub left={`${w.count} transaksi`} />
                </div>
                <Amounts omset={w.omset} keuntungan={w.keuntungan} />
              </div>
            </DocRow>
          ))}
        </div>
      )}

      {days.length > 0 && (
        <div>
          <DocTableHead left="OMSET PER HARI" right="OMSET" />
          {days.map(([date, data], i) => (
            <DocRow key={date} zebra={i % 2 === 1}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <DocLine
                    left={fmtHari(date, { weekday: "short", day: "numeric", month: "short" })}
                  />
                  <DocLine sub left={`${data.count} transaksi`} />
                </div>
                <Amounts omset={data.omset} keuntungan={data.keuntungan} />
              </div>
            </DocRow>
          ))}
        </div>
      )}
    </DocSheet>
  );
});

export default KeuanganShareSheet;
