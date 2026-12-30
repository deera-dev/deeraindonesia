import { Button, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useEffect, useMemo, useState } from "react";
import type { SaleLike } from "../../../shared/types";
import { sharePhotos, useFotoCantik } from "../hooks";

export default function FotoCantikModal({
  sale,
  onClose,
}: {
  sale: SaleLike;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const wide = useWideScreen(TABLE_WIDTH);
  const { photos, loading } = useFotoCantik(sale);
  const urls = useMemo(
    () =>
      Object.fromEntries(
        photos.filter((p) => p.blob).map((p) => [p.kode, URL.createObjectURL(p.blob as Blob)]),
      ),
    [photos],
  );
  useEffect(() => () => Object.values(urls).forEach((u) => URL.revokeObjectURL?.(u)), [urls]);
  const [off, setOff] = useState<Record<string, boolean | undefined>>({});
  const [sharing, setSharing] = useState(false);
  const [err, setErr] = useState("");
  const selected = photos.filter((p) => !off[p.kode]);
  const withPhoto = selected.filter((p) => p.blob).length;

  async function share() {
    setSharing(true);
    try {
      const r = await sharePhotos(sale, selected);
      if (r.method === "unsupported")
        setErr("Perangkat ini belum mendukung menu share. Coba dari HP atau Chrome terbaru.");
      else if (r.method !== "aborted") onClose();
    } finally {
      setSharing(false);
    }
  }

  return (
    <Modal
      open
      size={wide ? "wide" : "default"}
      title="Kirim Foto"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={share} loading={sharing} disabled={loading || selected.length === 0}>
            {`Bagikan${withPhoto ? ` (${withPhoto} foto)` : ""}`}
          </Button>
        </>
      }
    >
      <p className="text-sm text-aurum-text-muted mb-3 truncate">
        {sale.buyer_name || "Pembeli"} · pilih foto yang dikirim
      </p>
      {loading && (
        <p className="text-center text-sm text-aurum-text-muted py-10">Menyiapkan foto…</p>
      )}
      {!loading && photos.length === 0 && (
        <p className="text-center text-sm text-aurum-text-muted py-10">
          Transaksi ini tidak punya produk.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {photos.map((p) => {
          const active = !off[p.kode];
          return (
            <button
              key={p.kode}
              type="button"
              aria-pressed={active}
              onClick={() => setOff((o) => ({ ...o, [p.kode]: active }))}
              className={`relative border-2 text-left ${active ? "border-aurum-accent" : "border-aurum-border opacity-50"}`}
            >
              {p.blob ? (
                <img src={urls[p.kode]} alt={p.kode} className="w-full aspect-[3/4] object-cover" />
              ) : p.url ? (
                <div className="relative">
                  <img src={p.url} alt={p.kode} className="w-full aspect-[3/4] object-cover" />
                  <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] text-center py-0.5">
                    Pratinjau saja — tidak bisa dikirim sbg file
                  </span>
                </div>
              ) : (
                <div className="w-full aspect-[3/4] flex items-center justify-center text-xs text-aurum-text-muted/70 bg-aurum-surface-raised">
                  Tidak ada foto
                </div>
              )}
              <p className="px-2 py-1.5 text-xs font-mono text-aurum-text truncate">{p.kode}</p>
            </button>
          );
        })}
      </div>
      {err && (
        <p role="alert" className="mt-3 text-sm text-aurum-danger">
          {err}
        </p>
      )}
    </Modal>
  );
}
