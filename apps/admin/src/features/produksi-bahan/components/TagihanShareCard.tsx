import {
  DOC,
  DocGroup,
  DocLine,
  DocRow,
  DocSheet,
  DocTotal,
} from "@deera/shared/components/DocSheet";
import { forwardRef } from "react";
import type { TagihanGroup } from "../schema";
import { fmtBulan, fmtRp, fmtTanggalLengkap, hargaSatuanEfektif } from "../utils";

const TagihanShareCard = forwardRef<HTMLDivElement, { groups: TagihanGroup[] }>(
  function TagihanShareCard({ groups }, ref) {
    const list = groups ?? [];
    const grandTotal = list.reduce((s, g) => s + g.total, 0);

    return (
      <DocSheet ref={ref} title="TAGIHAN BAHAN" subtitle="Bahan baku per jatuh tempo">
        <DocTotal label="Total Semua Tagihan" value={fmtRp(grandTotal)} strong />
        {list.map((g) => (
          <div key={g.bulan} style={{ marginTop: 10 }}>
            <DocGroup left={`Jatuh Tempo ${fmtBulan(`${g.bulan}-01`)}`} right={fmtRp(g.total)} />
            {(g.items ?? []).map((r, i) => (
              <DocRow key={r.id ?? i} zebra={i % 2 === 1}>
                <DocLine
                  left={`${r.nama_bahan}${r.motif ? ` / ${r.motif}` : ""}`}
                  right={fmtRp(r.total_harga)}
                />
                <DocLine
                  sub
                  left={
                    <>
                      Beli {fmtTanggalLengkap(r.tanggal)} ·{" "}
                      <span style={{ color: DOC.minus, fontWeight: 700 }}>
                        Tempo: {fmtTanggalLengkap(r.jatuh_tempo)}
                      </span>
                    </>
                  }
                />
                <DocLine
                  sub
                  left={`${fmtRp(hargaSatuanEfektif(r))}/${r.satuan} × ${r.jumlah} ${r.satuan}`}
                />
              </DocRow>
            ))}
          </div>
        ))}
      </DocSheet>
    );
  },
);

export default TagihanShareCard;
