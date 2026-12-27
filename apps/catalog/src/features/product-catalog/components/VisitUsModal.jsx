import { Link } from "react-router-dom";
import { WhatsApp } from "../../../shared/components/WhatsApp";
import { MARKETS } from "../../../shared/lib/markets";
import { trackEvent } from "../../analytics";

const ADMIN_URL = import.meta.env.VITE_ADMIN_URL ?? "https://admin.deera.id";

export default function Modal({ open, onClose, onGrosirInfo }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-sm animate-backdrop-in" />

      <div className="relative z-10 w-[92%] max-w-md max-h-[90dvh] overflow-y-auto bg-black text-white p-7 border border-white/20 animate-modal-in">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-white/50 hover:text-white transition text-2xl leading-none w-10 h-10 flex items-center justify-center"
        >
          &#x2715;
        </button>

        <h2 className="font-script text-[#cab170] text-5xl leading-none mb-2">Visit Us</h2>
        <div className="w-10 h-px bg-[#cab170]/35 mb-6" />

        <div className="mb-7 p-4 border border-[#cab170]/30 bg-[#cab170]/[0.06]">
          <p className="font-editorial text-xs tracking-[0.25em] text-[#cab170] uppercase">Khusus Grosir</p>
          <p className="mt-2 font-editorial text-sm text-white/70 leading-relaxed">
            Pembelian per seri (semua warna dalam satu model). Mohon maaf, kami belum melayani
            pembelian satuan.
          </p>
          {onGrosirInfo && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onGrosirInfo();
              }}
              className="mt-3 font-editorial text-xs tracking-[0.2em] text-[#cab170]/90 uppercase hover:text-[#cab170] transition"
            >
              Lihat cara order &rarr;
            </button>
          )}
        </div>

        <div className="mb-7 space-y-6 font-editorial text-white/70 leading-relaxed">
          {MARKETS.map((market) => (
            <div key={market.slug}>
              <p className="mb-2 font-editorial text-xs tracking-[0.25em] text-[#cab170]/90 uppercase">
                {market.name}
              </p>
              <p className="text-base">
                {market.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
              <p className="mt-2 text-sm text-white/40">
                Buka: {market.hours} &nbsp;·&nbsp; {market.days}
              </p>
              <Link
                to={`/pasar/${market.slug}`}
                onClick={onClose}
                className="inline-block py-2 text-sm text-[#cab170]/90 hover:text-[#cab170] transition"
              >
                Info lapak &rarr;
              </Link>
            </div>
          ))}
        </div>

        <a
          href="https://wa.me/62811947254"
          onClick={() => trackEvent("click_wa", { place: "visit_us" })}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center w-full gap-3 py-4 font-editorial text-sm tracking-[0.25em] uppercase border border-white/20 hover:border-[#cab170]/60 text-white/70 hover:text-[#cab170] transition"
        >
          <WhatsApp className="w-5 h-5 text-green-400" />
          Hubungi via WhatsApp
        </a>

        <button
          onClick={() => {
            onClose();
            window.location.href = ADMIN_URL;
          }}
          className="mt-5 w-full text-center font-editorial text-[9px] tracking-[0.2em] text-white/8 select-none"
          aria-hidden="true"
        >
          DEERA &copy; 2025
        </button>
      </div>
    </div>
  );
}
