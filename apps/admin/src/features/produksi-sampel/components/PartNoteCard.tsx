import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useEffect, useRef } from "react";
import type { ZonaEntry } from "../schema";
import { MOTIF_OPTIONS } from "../utils";

export const QUICK_NOTES = [
  "ikut foto",
  "pakai list polos",
  "kancing bungkus",
  "sleting belakang",
  "karet",
  "bordir",
];

export default function PartNoteCard({
  label,
  entry,
  active,
  onActivate,
  onChange,
  onRemove,
  onCrop,
}: {
  label: string;
  entry: ZonaEntry;
  active: boolean;
  onActivate: () => void;
  onChange: (patch: Partial<ZonaEntry>) => void;
  onRemove: () => void;
  onCrop?: () => void;
}) {
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: height follows the text
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [entry.catatan]);

  useEffect(() => {
    if (active && document.activeElement !== textRef.current) textRef.current?.focus();
  }, [active]);

  function addQuick(text: string) {
    const lines = entry.catatan.trimEnd();
    onChange({ catatan: lines ? `${lines}\n${text}` : text });
    textRef.current?.focus();
  }

  return (
    <li
      className={`flex gap-3 p-3 rounded-[22px] bg-aurum-surface border-2 ${
        active ? "border-aurum-accent" : "border-transparent"
      }`}
    >
      {onCrop && (
        <button
          type="button"
          onClick={onCrop}
          aria-label={`${entry.crop ? "Ganti" : "Tambah"} potongan foto ${label}`}
          className="shrink-0 w-16 h-20 rounded-2xl overflow-hidden bg-aurum-surface-raised font-body text-xs font-bold text-aurum-text-muted"
        >
          {entry.crop ? (
            <img
              src={cldUrl(entry.crop.url, {
                width: 160,
                cropX: entry.crop.x,
                cropY: entry.crop.y,
                cropWidth: entry.crop.width,
                cropHeight: entry.crop.height,
              })}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            "+ Foto"
          )}
        </button>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="flex-1 min-w-0 font-body text-base font-bold text-aurum-text">{label}</p>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Hapus catatan ${label}`}
            className="sm:order-last w-11 h-11 -mr-2 text-xl leading-none text-aurum-text-muted hover:text-aurum-danger"
          >
            ×
          </button>
          <div
            role="group"
            aria-label={`Motif atau polos, ${label}`}
            className="flex w-full sm:w-auto p-0.5 rounded-full bg-aurum-surface-raised"
          >
            {MOTIF_OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                aria-pressed={entry.motif === o.key}
                onClick={() => onChange({ motif: entry.motif === o.key ? null : o.key })}
                className={`flex-1 sm:flex-none min-h-11 px-3.5 rounded-full font-body text-sm font-bold ${
                  entry.motif === o.key
                    ? "bg-aurum-accent text-aurum-on-accent"
                    : "text-aurum-text-muted"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <textarea
          ref={textRef}
          rows={1}
          value={entry.catatan}
          onFocus={onActivate}
          onChange={(e) => onChange({ catatan: e.target.value })}
          aria-label={`Catatan ${label}`}
          placeholder="Tulis yang beda dari foto"
          className="mt-1.5 block w-full px-3.5 py-2.5 rounded-2xl border border-transparent bg-aurum-surface-raised font-body text-base leading-snug text-aurum-text placeholder:text-aurum-text-muted resize-none overflow-hidden focus:outline-none focus:border-aurum-accent"
        />
        {!entry.motif && (
          <p className="mt-1.5 font-body text-sm font-semibold text-aurum-warning">
            Motif atau polos?
          </p>
        )}
        {active && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {QUICK_NOTES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => addQuick(t)}
                className="min-h-11 px-3.5 rounded-full border border-aurum-border-strong font-body text-sm font-semibold text-aurum-text"
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}
