import { useState } from "react";
import { PIN } from "./petaPins";

const fab =
  "w-11 h-11 rounded-full bg-aurum-surface backdrop-blur shadow-lg flex items-center justify-center text-aurum-text hover:text-aurum-accent transition";

// Phones zoom with two fingers, so the buttons only show on wider screens.
const zoomFab = `${fab} max-md:hidden`;

function LegendItem({ src, label }: { src: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <img src={src} alt="" className="w-3.5 h-[18px] object-contain" />
      {label}
    </span>
  );
}

export default function PetaMapControls({
  bottomClass = "bottom-28",
  locating,
  showPelanggan,
  onZoomIn,
  onZoomOut,
  onLocate,
}: {
  /** Leaves room for the bar at the bottom. */
  bottomClass?: string;
  locating: boolean;
  showPelanggan: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onLocate: () => void;
}) {
  const [showLegend, setShowLegend] = useState(false);
  return (
    <>
      <div className={`absolute right-3 ${bottomClass} xl:bottom-8 flex flex-col gap-2`}>
        <button
          type="button"
          onClick={() => setShowLegend((v) => !v)}
          aria-label="Legenda pin"
          className={fab}
        >
          <span className="text-sm font-bold">?</span>
        </button>
        <button type="button" onClick={onZoomIn} aria-label="Perbesar" className={zoomFab}>
          <span className="text-xl leading-none">+</span>
        </button>
        <button type="button" onClick={onZoomOut} aria-label="Perkecil" className={zoomFab}>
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
        <div
          className={`absolute right-16 ${bottomClass} xl:bottom-8 rounded-2xl shadow-lg bg-aurum-surface backdrop-blur p-3 space-y-1.5 text-sm text-aurum-text`}
        >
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
