import { ErrorState, Fold } from "@deera/shared/components/aurum";
import { useBepFigures } from "../hooks";
import { fmtPcs, fmtRp } from "../utils";
import BepPerLokasi from "./BepPerLokasi";
import BepSaldo from "./BepSaldo";
import { RestockRutin, TargetMingguDepan, TargetMingguIni } from "./BepTargets";
import BepToday from "./BepToday";
import BiayaPasarModal from "./BiayaPasarModal";
import ProyeksiUtangBahan from "./ProyeksiUtangBahan";
import SaldoTrendChart from "./SaldoTrendChart";

export default function BepReport({
  biayaOpen,
  onBiayaOpenChange,
}: {
  biayaOpen: boolean;
  onBiayaOpenChange: (open: boolean) => void;
}) {
  const f = useBepFigures();

  if (f.loading) {
    return (
      <p className="text-center font-body text-base text-aurum-text-muted py-16">
        Memuat data BEP...
      </p>
    );
  }

  return (
    <div className="p-4 space-y-3">
      {f.loadError && <ErrorState message={f.loadError} />}

      {f.belumAdaConfig && (
        <p className="px-4 py-3 rounded-[22px] bg-aurum-warning-soft text-aurum-warning text-sm font-semibold font-body">
          Biaya transport dan sewa lapak belum diisi. Buka menu di kanan atas, pilih &quot;Atur
          Biaya Pasar&quot;, supaya hitungan BEP pas.
        </p>
      )}

      {!f.startDate && !f.loadError && (
        <p className="text-center text-base text-aurum-text-muted py-16">
          Belum ada transaksi pasar (Cideng atau Tegalgubug) yang tercatat. BEP mulai dihitung
          begitu ada transaksi pertama.
        </p>
      )}
      {f.startDate && (
        <>
          <BepToday isMarketDay={f.isMarketDay} todayLoc={f.todayLoc} todayLedger={f.todayLedger} />
          <TargetMingguIni target={f.targetMingguIni} />
          <BepSaldo
            saldoAkhir={f.saldoAkhir}
            saldoBersih={f.saldoBersih}
            totalUtangBahan={f.totalUtangBahan}
            startDate={f.startDate}
          />

          <Fold title="Minggu depan" summary={`${fmtPcs(f.targetProduksi.targetProduksiPcs)} pcs`}>
            <TargetMingguDepan target={f.targetProduksi} hppRataRata={f.hppRataRata} />
          </Fold>
          <Fold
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
          {f.ledger.length >= 2 && (
            <Fold title="Tren BEP" summary={`${Math.min(f.ledger.length, 45)} hari terakhir`}>
              <SaldoTrendChart ledger={f.ledger} />
            </Fold>
          )}
          <Fold title="BEP per lokasi">
            <BepPerLokasi bepByLokasi={f.bepByLokasi} />
          </Fold>
          <Fold
            title="Modal bahan rutin"
            summary={`${fmtRp(f.kebutuhanBahan.modalBahanMingguan)} per minggu`}
          >
            <RestockRutin kebutuhan={f.kebutuhanBahan} hppRataRata={f.hppRataRata} />
          </Fold>

          <p className="px-1 text-sm text-aurum-text-muted">
            Untung per pcs 60 hari terakhir {fmtRp(f.marginPerPcs)}, harga jual rata-rata{" "}
            {fmtRp(f.hargaJualRataRata)}.
          </p>
        </>
      )}

      {biayaOpen && (
        <BiayaPasarModal
          biayaMap={f.biayaMap}
          onClose={() => onBiayaOpenChange(false)}
          onSaved={() => onBiayaOpenChange(false)}
        />
      )}
    </div>
  );
}
