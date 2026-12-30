import { Pencil, Phone } from "lucide-react";
import type { LocalPelanggan } from "../../../lib/db";

/** Call and edit, at the end of a customer's row. */
export default function PelangganActions({
  pelanggan: { nama, no_hp },
  onEdit,
}: {
  pelanggan: LocalPelanggan;
  onEdit: () => void;
}) {
  return (
    <>
      {no_hp && (
        <a
          href={`tel:${no_hp}`}
          aria-label={`Telepon ${no_hp}`}
          className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-accent hover:bg-aurum-surface-raised"
        >
          <Phone size={20} aria-hidden="true" />
        </a>
      )}
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Ubah ${nama}`}
        className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text"
      >
        <Pencil size={20} aria-hidden="true" />
      </button>
    </>
  );
}
