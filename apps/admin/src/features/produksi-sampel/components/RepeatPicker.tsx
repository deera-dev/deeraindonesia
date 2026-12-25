import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useMemo, useState } from "react";
import type { ProductLike } from "../utils";

export default function RepeatPicker({
  options,
  onSelect,
  onClose,
}: {
  options: ProductLike[];
  onSelect: (product: ProductLike) => void;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k
      ? options.filter((s) =>
          String(s.kode ?? "")
            .toLowerCase()
            .includes(k),
        )
      : options;
  }, [options, q]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm text-aurum-text">Pilih Produk Acuan</h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-xl leading-none text-aurum-text-muted hover:text-aurum-text"
          >
            ×
          </button>
        </div>
        <div className="px-4 pt-3 flex-shrink-0">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari kode..."
            className="w-full px-3 py-2 bg-aurum-surface-raised border border-aurum-border text-sm text-aurum-text placeholder:text-aurum-text-muted/70 focus:outline-none focus:border-aurum-accent"
          />
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {list.length === 0 && (
            <p className="text-xs text-aurum-text-muted/70 italic text-center py-6">
              Produk tidak ditemukan.
            </p>
          )}
          {list.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(s)}
              className="w-full flex items-center gap-3 p-2 border border-aurum-border hover:border-aurum-accent text-left transition"
            >
              <img
                src={cldUrl(s.image, { width: 96, height: 128, crop: "fill" }) ?? undefined}
                alt=""
                className="w-12 h-16 object-cover border border-aurum-border shrink-0"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-aurum-text truncate">
                  {s.kode}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
