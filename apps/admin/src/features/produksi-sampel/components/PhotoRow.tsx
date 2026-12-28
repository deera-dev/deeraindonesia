import { cldUrl } from "@deera/shared/lib/cloudinary";
import type { PhotoItem } from "../hooks";

export default function PhotoRow({
  items,
  onAdd,
  onRemove,
  label,
}: {
  items: PhotoItem[];
  onAdd: (files: File[]) => void;
  onRemove: (id: number) => void;
  label: string;
}) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {items.map((p, i) => (
          <div
            key={p.id}
            className="relative w-24 h-32 rounded-2xl overflow-hidden bg-aurum-surface-raised"
          >
            <img
              src={p.state === "done" ? cldUrl(p.url, { width: 220 }) : p.url}
              alt={`Foto ${i + 1}`}
              className={`w-full h-full object-cover ${p.state === "done" ? "" : "opacity-50"}`}
            />
            {p.state !== "done" && (
              <span className="absolute inset-x-0 bottom-0 px-1.5 py-1 text-center font-body text-xs font-semibold text-white bg-black/60">
                {p.state === "uploading" ? "Mengirim..." : "Gagal"}
              </span>
            )}
            <button
              type="button"
              aria-label={`Hapus foto ${i + 1}`}
              onClick={() => onRemove(p.id)}
              className="absolute top-0 right-0 w-11 h-11 flex items-start justify-end p-1.5 rounded-none"
            >
              <span className="w-6 h-6 rounded-full bg-black/60 text-white text-sm leading-6 text-center">
                ×
              </span>
            </button>
          </div>
        ))}
        <label className="w-24 h-32 rounded-2xl border-2 border-dashed border-aurum-border-strong flex items-center justify-center text-center font-body text-sm font-bold text-aurum-text-muted cursor-pointer hover:border-aurum-accent hover:text-aurum-text focus-within:border-aurum-accent">
          + Foto
          <input
            type="file"
            accept="image/*"
            multiple
            aria-label={label}
            className="sr-only"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) onAdd(files);
            }}
          />
        </label>
      </div>
      {items.some((p) => p.state === "failed") && (
        <p role="alert" className="mt-2 font-body text-sm text-aurum-danger">
          {items.find((p) => p.state === "failed")?.message ?? "Ada foto yang gagal dikirim."}{" "}
          Hapus, lalu coba lagi.
        </p>
      )}
    </div>
  );
}
