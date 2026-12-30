import { ErrorState } from "@deera/shared/components/aurum";
import { useBepFigures } from "../hooks";
import BepSections from "./BepSections";
import BiayaPasarModal from "./BiayaPasarModal";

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
      {f.startDate && <BepSections figures={f} startDate={f.startDate} />}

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
