import { Fold } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import type { ReactNode } from "react";
import type { BepFigures } from "../hooks";
import { fmtPcs, fmtRp } from "../utils";
import BepPerLokasi from "./BepPerLokasi";
import BepSaldo from "./BepSaldo";
import { RestockRutin, TargetMingguDepan, TargetMingguIni } from "./BepTargets";
import BepToday from "./BepToday";
import ProyeksiUtangBahan from "./ProyeksiUtangBahan";
import SaldoTrendChart from "./SaldoTrendChart";

/** One column on a phone, two or three with every fold open on a wide screen. */
export default function BepSections({
  figures: f,
  startDate,
}: {
  figures: BepFigures;
  startDate: string;
}) {
  const isWide = useWideScreen(TABLE_WIDTH);
  const hasThreeColumns = useWideScreen(1536);

  const today = (
    <BepToday isMarketDay={f.isMarketDay} todayLoc={f.todayLoc} todayLedger={f.todayLedger} />
  );
  const thisWeek = <TargetMingguIni target={f.targetMingguIni} />;
  const saldo = (
    <BepSaldo
      saldoAkhir={f.saldoAkhir}
      saldoBersih={f.saldoBersih}
      totalUtangBahan={f.totalUtangBahan}
      startDate={startDate}
    />
  );
  const nextWeek = (
    <Fold
      defaultOpen={isWide}
      title="Minggu depan"
      summary={`${fmtPcs(f.targetProduksi.targetProduksiPcs)} pcs`}
    >
      <TargetMingguDepan target={f.targetProduksi} hppRataRata={f.hppRataRata} />
    </Fold>
  );
  const debt = (
    <Fold
      defaultOpen={isWide}
      title="Proyeksi utang bahan"
      summary={
        f.proyeksiUtang.skedul.length === 0
          ? "Tidak ada utang"
          : f.proyeksiUtang.bulanKekurangan
            ? "Belum cukup"
            : "Aman"
      }
    >
      <ProyeksiUtangBahan proyeksi={f.proyeksiUtang} />
    </Fold>
  );
  const trend = f.ledger.length >= 2 && (
    <Fold
      defaultOpen={isWide}
      title="Tren BEP"
      summary={`${Math.min(f.ledger.length, 45)} hari terakhir`}
    >
      <SaldoTrendChart ledger={f.ledger} />
    </Fold>
  );
  const perLocation = (
    <Fold defaultOpen={isWide} title="BEP per lokasi">
      <BepPerLokasi bepByLokasi={f.bepByLokasi} />
    </Fold>
  );
  const restock = (
    <Fold
      defaultOpen={isWide}
      title="Modal bahan rutin"
      summary={`${fmtRp(f.kebutuhanBahan.modalBahanMingguan)} per minggu`}
    >
      <RestockRutin kebutuhan={f.kebutuhanBahan} hppRataRata={f.hppRataRata} />
    </Fold>
  );
  const footnote = (
    <p className="px-1 text-sm text-aurum-text-muted">
      Untung per pcs 60 hari terakhir {fmtRp(f.marginPerPcs)}, harga jual rata-rata{" "}
      {fmtRp(f.hargaJualRataRata)}.
    </p>
  );

  if (isWide) {
    return (
      <>
        <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-3 items-start">
          <Column>
            {today}
            {thisWeek}
            {nextWeek}
            {!hasThreeColumns && restock}
          </Column>
          <Column>
            {saldo}
            {debt}
            {!hasThreeColumns && trend}
            {!hasThreeColumns && perLocation}
          </Column>
          {hasThreeColumns && (
            <Column>
              {trend}
              {perLocation}
              {restock}
            </Column>
          )}
        </div>
        {footnote}
      </>
    );
  }

  return (
    <>
      {today}
      {thisWeek}
      {saldo}
      {nextWeek}
      {debt}
      {trend}
      {perLocation}
      {restock}
      {footnote}
    </>
  );
}

function Column({ children }: { children: ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}
