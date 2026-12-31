import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { money } from "../../../../shared/components/charts/format";
import { Legend, type SwatchColor } from "../../../../shared/components/charts/Legend";
import PressDetail from "../../../../shared/components/charts/PressDetail";
import Steps from "../../../../shared/components/charts/Steps";
import Tile from "../../../../shared/components/charts/Tile";
import { bucketName } from "../../periods";
import { type BepHarianPasar, fmtNumber, fmtRp } from "../../utils";

const DAYS_SHOWN = 30;

/** Per market day: did the profit cover that day's costs, and by how much. */
export default function MarketBreakEven({
  location,
  bep,
  unknown,
}: {
  location: string;
  bep: BepHarianPasar;
  /** Pieces sold without an HPP. */
  unknown: number;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const days = bep.harian.slice(-DAYS_SHOWN);
  const keys = days.map((d) => d.tanggal);
  const day = days.find((d) => d.tanggal === selected);
  const name = getMarketLabel(location);
  const legend: [SwatchColor, string][] = [
    ["up", "Ongkos ketutup"],
    ["down", "Belum ketutup"],
  ];

  return (
    <Tile
      look="dark"
      label={`${name}, untung setelah ongkos pasar`}
      value={bep.labaBersih < 0 ? `Kurang ${money(-bep.labaBersih)}` : money(bep.labaBersih)}
      size="small"
      note={
        <>
          {bep.omsetBep > 0 && `Harus laku ${money(bep.omsetBep)} sehari biar balik modal. `}
          {bep.hariRugi === 0
            ? `${fmtNumber(bep.hariJualan)} hari jualan, nggak ada yang rugi.`
            : `${fmtNumber(bep.hariRugi)} dari ${fmtNumber(bep.hariJualan)} hari rugi.`}
          {unknown > 0 &&
            ` ${fmtNumber(unknown)} pcs belum ada HPP-nya, jadi untungnya kehitung kegedean.`}
        </>
      }
    >
      <div className="mt-4">
        <Steps
          rows={days.map((d) => ({
            key: d.tanggal,
            ...bucketName(d.tanggal, "day"),
            title: `${bucketName(d.tanggal, "day").title}, ${d.bersih < 0 ? "kurang" : "lebih"} ${money(Math.abs(d.bersih))}`,
            from: 0,
            to: d.bersih,
          }))}
          label={`${name}, untung setelah ongkos per hari pasar`}
          height={110}
          selected={day ? day.tanggal : null}
          onSelect={setSelected}
        />
      </div>
      <Legend items={legend} />
      <PressDetail
        keys={keys}
        selected={day ? day.tanggal : null}
        onSelect={setSelected}
        hint="Pencet harinya buat lihat rincian"
        look="dark"
        title={day && bucketName(day.tanggal, "day").title}
        facts={
          day && [
            { label: "Laku", value: fmtRp(day.omset) },
            { label: "Untung", value: fmtRp(day.laba) },
            { label: "Ongkos pasar", value: fmtRp(Math.round(bep.biayaPerHari)) },
            {
              label: day.bersih < 0 ? "Masih kurang" : "Sisanya",
              value: fmtRp(Math.round(Math.abs(day.bersih))),
            },
          ]
        }
      />
    </Tile>
  );
}
