import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useTogglePinned } from "../hooks";
import type { Sampel } from "../schema";
import Timeline from "./Timeline";

export default function RiwayatModal({ sampel, onClose }: { sampel: Sampel; onClose: () => void }) {
  useBackButtonClose(true, onClose);
  const togglePinned = useTogglePinned();
  const [pinning, setPinning] = useState(false);

  async function handleTogglePin() {
    setPinning(true);
    try {
      await togglePinned(sampel.id, !sampel.pinned);
      toast.success(sampel.pinned ? "Pin dilepas" : "Ditandai penting ✓");
    } catch (err) {
      toast.error(friendlyError("mengubah tanda penting", err));
    } finally {
      setPinning(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[92dvh] flex flex-col border-2 border-aurum-border shadow-xl">
        <div className="shrink-0 flex items-start justify-between gap-2 px-4 py-4 border-b border-aurum-border">
          <div className="min-w-0">
            <p className="font-semibold text-sm text-aurum-text truncate">{sampel.nama}</p>
            <p className="text-[10px] text-aurum-text-muted">{sampel.nomor}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleTogglePin}
              disabled={pinning}
              title={sampel.pinned ? "Lepas pin" : "Tandai penting"}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border transition disabled:opacity-40 ${
                sampel.pinned
                  ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
                  : "border-aurum-border text-aurum-text-muted hover:text-aurum-accent hover:border-aurum-accent/50"
              }`}
            >
              📌 <span>{sampel.pinned ? "Lepas Pin" : "Tandai Penting"}</span>
            </button>
            <button
              aria-label="Tutup"
              type="button"
              onClick={onClose}
              className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none px-1 transition"
            >
              ×
            </button>
          </div>
        </div>

        <div className="shrink-0 px-4 py-2 border-b border-aurum-border">
          <p className="text-xs font-body text-aurum-text-muted">Riwayat</p>
        </div>

        <div className="flex-1 overflow-hidden">
          <Timeline sampel={sampel} />
        </div>
      </div>
    </div>
  );
}
