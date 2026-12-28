import { Modal } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import { env } from "../../../env";
import { WhatsApp } from "../../../shared/components/WhatsApp";
import { MARKETS } from "../../../shared/lib/markets";
import { storeWaUrl } from "../../../shared/whatsapp";
import { trackEvent } from "../../analytics";

const ADMIN_URL = env.VITE_ADMIN_URL;

interface VisitUsModalProps {
  open: boolean;
  onClose: () => void;
  onGrosirInfo?: () => void;
}

export default function VisitUsModal({ open, onClose, onGrosirInfo }: VisitUsModalProps) {
  return (
    <Modal open={open} title="Kunjungi Toko" onClose={onClose}>
      <div className="mb-7 p-4 border border-aurum-accent/30 bg-aurum-accent/[0.06]">
        <p className="font-body text-xs tracking-[0.25em] text-aurum-accent uppercase">
          Khusus Grosir
        </p>
        <p className="mt-2 font-body text-sm text-aurum-text/70 leading-relaxed">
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
            className="mt-3 font-body text-sm tracking-wide text-aurum-accent/90 hover:text-aurum-accent transition"
          >
            Lihat cara order &rarr;
          </button>
        )}
      </div>

      <div className="mb-7 space-y-6 font-body text-aurum-text/70 leading-relaxed">
        {MARKETS.map((market) => (
          <div key={market.slug}>
            <p className="mb-2 font-body text-xs tracking-[0.25em] text-aurum-accent/90 uppercase">
              {market.name}
            </p>
            <p className="text-base">
              {market.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>
            <p className="mt-2 text-sm text-aurum-text/40">
              Buka: {market.hours} &nbsp;·&nbsp; {market.days}
            </p>
            <Link
              to="/pasar/$slug"
              params={{ slug: market.slug }}
              onClick={onClose}
              className="inline-block py-2 text-sm text-aurum-accent/90 hover:text-aurum-accent transition"
            >
              Info lapak &rarr;
            </Link>
          </div>
        ))}
      </div>

      <a
        href={storeWaUrl()}
        onClick={() => trackEvent("click_wa", { place: "visit_us" })}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center w-full gap-3 py-4 font-body text-sm tracking-wide border border-aurum-border/20 hover:border-aurum-accent/60 text-aurum-text/70 hover:text-aurum-accent transition"
      >
        <WhatsApp className="w-5 h-5 text-[#25D366]" />
        Tanya via WhatsApp
      </a>

      <button
        onClick={() => {
          onClose();
          window.location.href = ADMIN_URL;
        }}
        className="mt-5 w-full text-center font-body text-[9px] tracking-[0.2em] text-aurum-text/8 select-none"
        aria-hidden="true"
      >
        DEERA &copy; {new Date().getFullYear()}
      </button>
    </Modal>
  );
}
