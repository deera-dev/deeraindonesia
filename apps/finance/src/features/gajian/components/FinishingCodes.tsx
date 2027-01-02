import { ChoiceChips } from "@deera/shared/components/aurum";
import { useState } from "react";
import { linkCls } from "../../../shared/lib/format";
import type { FinishingOffer } from "../finishingLeft";

const SHOWN = 8;

interface FinishingCodesProps {
  offers: FinishingOffer[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  picked: string[];
  onToggle: (kode: string) => void;
}

/** Codes still to pay, each with its pcs: one tap puts it in the list. */
export default function FinishingCodes({
  offers,
  loading,
  failed,
  onRetry,
  picked,
  onToggle,
}: FinishingCodesProps) {
  const [all, setAll] = useState(false);
  const shown = offers.filter((o, i) => all || i < SHOWN || picked.includes(o.kode));
  const more = offers.length - shown.length;
  const note = "font-body text-sm font-semibold text-aurum-text-muted";

  if (loading) return <p className={note}>Mencari kode yang belum digaji...</p>;
  return (
    <div className="space-y-2">
      {offers.length > 0 && (
        <ChoiceChips
          label="Belum digaji finishing"
          options={shown.map((o) => ({ value: o.kode, label: `${o.kode}, ${o.pcs} pcs` }))}
          value={picked}
          onToggle={onToggle}
        />
      )}
      {more > 0 && (
        <button type="button" onClick={() => setAll(true)} className={`${linkCls} min-h-11`}>
          Lihat {more} kode lagi
        </button>
      )}
      {failed ? (
        <p className={note}>
          Daftar dari produksi belum bisa dimuat.{" "}
          <button type="button" onClick={onRetry} className={`${linkCls} min-h-11`}>
            Coba lagi
          </button>
        </p>
      ) : (
        <p className={note}>
          {offers.length > 0
            ? "Dari catatan produksi, dikurangi yang sudah digaji. Kalau baru selesai sebagian, ubah jumlahnya."
            : "Semua produksi terbaru sudah digaji finishing."}
        </p>
      )}
    </div>
  );
}
