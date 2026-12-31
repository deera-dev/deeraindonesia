import { useMemo, useState } from "react";
import { money } from "../../../shared/components/charts/format";
import { Legend } from "../../../shared/components/charts/Legend";
import PressDetail from "../../../shared/components/charts/PressDetail";
import Steps from "../../../shared/components/charts/Steps";
import Tile from "../../../shared/components/charts/Tile";
import { balanceDays, fmtPcs, fmtRp, fmtTanggalLong, type LedgerPoint, LOC_LABEL } from "../utils";

/** The balance of sales profit against market costs, one step per day. */
export default function SaldoTrendChart({ ledger }: { ledger: LedgerPoint[] }) {
  const { days, brokeEvenOn, covered } = useMemo(() => balanceDays(ledger), [ledger]);
  const [selected, setSelected] = useState<string | null>(null);
  const last = ledger.at(-1);
  if (days.length < 2 || !last) return null;

  const isAhead = last.saldoBaru >= 0;
  const day = days.find((d) => d.tanggal === selected);
  const net = day ? day.marginTerkumpul - day.hppPasarHariIni : 0;

  return (
    <Tile
      look="dark"
      label={isAhead ? "Udah balik modal, lebihnya" : "Belum balik modal, kurangnya"}
      value={money(Math.abs(last.saldoBaru))}
      valueClassName={isAhead ? "text-aurum-lime" : "text-aurum-peach"}
      note={
        <>
          {isAhead && brokeEvenOn && `Sejak ${fmtTanggalLong(brokeEvenOn)}. `}
          Ongkos ketutup di {covered} dari {days.length} hari di grafik ini.
        </>
      }
    >
      <div className="mt-5">
        <Steps
          rows={days.map((d) => ({
            key: d.tanggal,
            tick: String(Number(d.tanggal.slice(8, 10))),
            under: new Date(`${d.tanggal}T00:00:00`).toLocaleDateString("id-ID", {
              month: "short",
            }),
            title: `${fmtTanggalLong(d.tanggal)}, saldo ${money(d.saldoBaru)}`,
            from: d.saldoSebelumnya,
            to: d.saldoBaru,
          }))}
          label="Saldo dari hari ke hari, garis putus-putus artinya pas balik modal"
          selected={day ? day.tanggal : null}
          onSelect={setSelected}
        />
      </div>
      <Legend
        items={[
          ["up", "Saldonya naik"],
          ["down", "Saldonya turun"],
        ]}
      />
      <p className="mt-1.5 text-sm font-semibold">Garis putus-putus: pas balik modal.</p>
      <PressDetail
        keys={days.map((d) => d.tanggal)}
        selected={day ? day.tanggal : null}
        onSelect={setSelected}
        hint="Pencet harinya buat lihat rincian"
        look="dark"
        title={
          day && (
            <>
              {fmtTanggalLong(day.tanggal)}
              <span className="block text-sm font-semibold">
                {day.isMarketDay ? LOC_LABEL[day.lokasi] : "Bukan hari pasar"}
              </span>
            </>
          )
        }
        facts={
          day && [
            { label: "Laku", value: `${fmtPcs(day.pcsLakuAktual)} pcs` },
            { label: "Untung jualan", value: fmtRp(day.marginTerkumpul) },
            { label: "Ongkos pasar", value: fmtRp(day.hppPasarHariIni) },
            { label: net < 0 ? "Hari itu kurang" : "Hari itu lebih", value: fmtRp(Math.abs(net)) },
            {
              label: day.saldoBaru < 0 ? "Saldo, masih kurang" : "Saldo, udah lebih",
              value: fmtRp(Math.abs(day.saldoBaru)),
            },
          ]
        }
      />
    </Tile>
  );
}
