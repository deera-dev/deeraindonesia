import {
  DOC,
  DocHero,
  DocLine,
  DocPair,
  DocRow,
  DocSheet,
  DocTableHead,
  DocTotal,
} from "@deera/shared/components/DocSheet";
import { forwardRef } from "react";
import { fmtRp, fmtTanggal } from "../../../shared/lib/format";
import type {
  GajianMinggu,
  GajianTotals,
  KasbonDeduction,
  NumLike,
  PerKaryawanList,
  TambahanItem,
} from "../schema";

interface GajianShareCardProps {
  gajian: GajianMinggu;
  totals: GajianTotals | null | undefined;
  tambahan: TambahanItem[] | null | undefined;
  pettycash: NumLike;
  kasbonDeds: KasbonDeduction[] | null | undefined;
  totalRequest: number;

  perKaryawan: PerKaryawanList;
}

const GajianShareCard = forwardRef<HTMLDivElement, GajianShareCardProps>(function GajianShareCard(
  { gajian, totals, perKaryawan, tambahan, pettycash, kasbonDeds, totalRequest },
  ref,
) {
  const isFinal = gajian.status === "final";
  const totalGaji = isFinal ? (gajian.total_gaji ?? 0) : (totals?.gaji ?? 0);
  const pc = isFinal ? (gajian.pettycash ?? 0) : Number(pettycash) || 0;
  const tambs = ((isFinal ? gajian.tambahan : tambahan) ?? []).filter((t) => Number(t.jumlah) > 0);
  const kasbs = ((isFinal ? gajian.kasbon_deductions : kasbonDeds) ?? []).filter(
    (k) => Number(k.jumlah) > 0,
  );
  const treq = isFinal ? (gajian.total_request ?? 0) : totalRequest;
  const dedByNama: Record<string, number> = {};
  for (const k of kasbs) {
    const nama = k.nama || "—";
    dedByNama[nama] = (dedByNama[nama] ?? 0) + (Number(k.jumlah) || 0);
  }

  const timRows = (
    [
      ["Tim Potong", isFinal ? gajian.total_potong : totals?.potong, totals?.potong],
      ["Tim Jahit", isFinal ? gajian.total_jahit : totals?.jahit, totals?.jahit],
      ["Tim Finishing", isFinal ? gajian.total_finishing : totals?.finishing, totals?.finishing],
      ["Tim QC", isFinal ? gajian.total_qa : totals?.qa, totals?.qa],
      ["Tim Kreatif", isFinal ? gajian.total_kreatif : totals?.kreatif, totals?.kreatif],
      ["CMT", isFinal ? gajian.total_cmt : totals?.cmt, totals?.cmt],
    ] as [string, number | null | undefined, number | undefined][]
  ).filter(([, v]) => (v ?? 0) > 0);

  const hasTambahan = pc > 0 || tambs.length > 0 || kasbs.length > 0;

  return (
    <DocSheet
      ref={ref}
      width={420}
      title="RINGKASAN GAJIAN"
      subtitle={fmtTanggal(gajian.tanggal_sabtu)}
    >
      {isFinal && (
        <div
          style={{
            background: "#E8F5E9",
            color: DOC.plus,
            textAlign: "center",
            fontWeight: 700,
            fontSize: 10,
            letterSpacing: 1,
            padding: 5,
            marginBottom: 10,
          }}
        >
          FINAL
        </div>
      )}

      <DocHero label="Total Mingguan" value={fmtRp(treq)} negative={treq < 0} />

      <DocTableHead left="RINCIAN PER TIM" right="JUMLAH" />
      {timRows.map(([label, val], i) => (
        <DocRow key={label} zebra={i % 2 === 1}>
          <DocPair label={label} value={fmtRp(val ?? 0)} />
        </DocRow>
      ))}
      <DocTotal label="Total Gaji" value={fmtRp(totalGaji)} />

      {hasTambahan && (
        <div style={{ marginTop: 12 }}>
          <DocTableHead left="TAMBAHAN & POTONGAN" right="JUMLAH" />
          {pc > 0 && (
            <DocRow>
              <DocPair label="+ Petty Cash" value={fmtRp(pc)} />
            </DocRow>
          )}
          {tambs.map((t, i) => (
            <DocRow key={`t${i}`}>
              <DocPair label={`+ ${t.label || "Tambahan"}`} value={fmtRp(t.jumlah)} />
            </DocRow>
          ))}
          {kasbs.map((k, i) => (
            <DocRow key={`k${i}`}>
              <DocPair
                label={<span style={{ color: DOC.minus }}>− Kasbon {k.nama || ""}</span>}
                value={`−${fmtRp(k.jumlah)}`}
                color={DOC.minus}
              />
            </DocRow>
          ))}
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <DocTotal label="Total Mingguan" value={fmtRp(treq)} strong />
      </div>

      {perKaryawan.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <DocTableHead left="RINCIAN PER KARYAWAN" right="TRANSFER" />
          {perKaryawan.map(([nama, data], i) => {
            const potongan = dedByNama[nama] ?? 0;
            const transfer = Math.max(data.total - potongan, 0);
            const isNewGroup = i > 0 && perKaryawan[i - 1]?.[1].tim !== data.tim;
            return (
              <div
                key={nama}
                data-testid="gajian-karyawan"
                style={isNewGroup ? { borderTop: `2px solid ${DOC.green}` } : undefined}
              >
                <DocRow zebra={i % 2 === 1}>
                  <DocLine left={nama} right={fmtRp(transfer)} color={DOC.green} />
                  {(data.nama_bank || data.no_rekening) && (
                    <DocLine
                      sub
                      left={[data.nama_bank, data.no_rekening].filter(Boolean).join(" · ")}
                    />
                  )}
                  {potongan > 0 && (
                    <DocLine
                      sub
                      left={
                        <span style={{ color: DOC.minus }}>
                          {fmtRp(data.total)} − Kasbon {fmtRp(potongan)}
                        </span>
                      }
                    />
                  )}
                  {data.rincian.length > 0 && (
                    <div
                      style={{ marginTop: 4, paddingTop: 3, borderTop: `1px dashed ${DOC.line}` }}
                    >
                      {data.rincian.map((r, j) => (
                        <DocLine key={j} sub left={r.label} right={fmtRp(r.sub)} />
                      ))}
                    </div>
                  )}
                </DocRow>
              </div>
            );
          })}
        </div>
      )}
    </DocSheet>
  );
});

export default GajianShareCard;
