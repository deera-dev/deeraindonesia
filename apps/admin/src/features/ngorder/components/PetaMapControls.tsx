import { useState } from "react";
import { PIN } from "./petaPins";

const fab =
  "w-11 h-11 rounded-full bg-aurum-surface backdrop-blur shadow-lg flex items-center justify-center text-aurum-text hover:text-aurum-accent transition";

function LegendItem({ src, label }: { src: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <img src={src} alt="" className="w-3.5 h-[18px] object-contain" />
      {label}
    </span>
  );
}

export default function PetaMapControls({
  locating,
  showPelanggan,
  onZoomIn,
  onZoomOut,
  onLocate,
}: {
  locating: boolean;
  showPelanggan: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onLocate: () => void;
}) {
  const [showLegend, setShowLegend] = useState(false);
  return (
    <>
      <div className="absolute right-3 bottom-28 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowLegend((v) => !v)}
          aria-label="Legenda pin"
          className={fab}
        >
          <span className="text-sm font-bold">?</span>
        </button>
        <button type="button" onClick={onZoomIn} aria-label="Perbesar" className={fab}>
          <span className="text-xl leading-none">+</span>
        </button>
        <button type="button" onClick={onZoomOut} aria-label="Perkecil" className={fab}>
          <span className="text-xl leading-none">−</span>
        </button>
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          aria-label="Lokasi saya"
          className={`${fab} disabled:opacity-50`}
        >
          <svg
            viewBox="0 0 24 24"
            className={`w-5 h-5 ${locating ? "animate-pulse" : ""}`}
            fill="currentColor"
          >
            <path d="M3 11l18-8-8 18-2-8-8-2z" />
          </svg>
        </button>
      </div>

      {showLegend && (
        <div className="absolute right-16 bottom-28 rounded-2xl shadow-lg bg-aurum-surface backdrop-blur p-3 space-y-1.5 text-xs text-aurum-text">
          <LegendItem src={PIN.user} label="Anda" />
          <LegendItem src={PIN.belum} label="Belum didatangi" />
          <LegendItem src={PIN.tertarik} label="Tertarik" />
          <LegendItem src={PIN.belumTertarik} label="Belum tertarik" />
          <LegendItem src={PIN.kosong} label="Belum ada kesan" />
          {showPelanggan && (
            <>
              <LegendItem src={PIN.pelPasti} label="Pelanggan" />
              <LegendItem src={PIN.pelApprox} label="Pelanggan (perkiraan)" />
            </>
          )}
        </div>
      )}
    </>
  );
}
