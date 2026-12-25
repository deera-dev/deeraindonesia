import { WhatsApp } from "../../../shared/components/WhatsApp";
import { productWaText, storeWaUrl } from "../../../shared/whatsapp";
import { trackEvent } from "../../analytics";

interface AskButtonProps {
  kode: string;
  nama: string;
  className?: string;
}

export default function AskButton({ kode, nama, className = "" }: AskButtonProps) {
  return (
    <a
      href={storeWaUrl(productWaText(kode, nama))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        e.stopPropagation();
        trackEvent("click_wa", { place: "slide", kode });
      }}
      aria-label={`Tanya ${kode} via WhatsApp`}
      className={
        "pointer-events-auto h-10 px-3 flex items-center gap-2 border border-aurum-border/15 bg-black/30 font-body text-sm text-aurum-text/90 hover:border-aurum-accent/60 transition " +
        className
      }
    >
      <WhatsApp className="w-4 h-4 text-[#25D366]" />
      Tanya
    </a>
  );
}
