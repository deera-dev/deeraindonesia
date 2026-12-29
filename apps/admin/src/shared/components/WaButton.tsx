import { buildWaLink, normalizePhone } from "../waLink";
import { WhatsApp } from "./WhatsApp";

/** Opens the WhatsApp chat of one person. Renders nothing without a number. */
export default function WaButton({
  nama,
  noHp,
  label = "WA",
  className = "",
}: {
  nama: string;
  noHp: string | null | undefined;
  label?: string;
  className?: string;
}) {
  if (!normalizePhone(noHp)) return null;
  return (
    <a
      href={buildWaLink(noHp, `Halo ${nama}`)}
      target="_blank"
      rel="noreferrer"
      aria-label={`WA ${nama}`}
      className={`shrink-0 min-h-11 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] font-body text-sm font-extrabold text-black hover:brightness-95 ${className}`}
    >
      <WhatsApp className="w-5 h-5" />
      {label}
    </a>
  );
}
