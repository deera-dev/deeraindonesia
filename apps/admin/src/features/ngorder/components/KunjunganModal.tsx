import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type FormEvent, useState } from "react";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import { buildGmapsPlaceUrl, KUNJUNGAN_STATUS_LABEL, parseSosmed } from "../hooks";
import type { Kesan, KunjunganPatch, KunjunganStatus, Toko, TokoKunjungan } from "../schema";

const STATUS_OPTIONS: KunjunganStatus[] = ["rencana", "berlangsung", "selesai", "batal"];

const STATUS_ACTIVE: Record<KunjunganStatus, string> = {
  rencana: "bg-aurum-surface-raised text-aurum-text border border-aurum-border",
  berlangsung: "bg-amber-500 text-white",
  selesai: "bg-green-600 text-white",
  batal: "bg-red-500 text-white",
};

const KESAN_OPTIONS: { key: Kesan | ""; label: string; active: string }[] = [
  { key: "", label: "Belum tahu", active: "bg-aurum-text-muted text-aurum-bg" },
  { key: "tertarik", label: "Tertarik", active: "bg-green-600 text-white" },
  { key: "belum_tertarik", label: "Belum tertarik", active: "bg-red-500 text-white" },
];

const inputCls =
  "w-full bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition";
const labelCls = "block text-xs font-body text-aurum-text-muted mb-1.5";

export default function KunjunganModal({
  row,
  toko,
  onSave,
  saving,
  onClose,
}: {
  row: TokoKunjungan;
  toko: Toko;
  onSave: (row: TokoKunjungan, patch: KunjunganPatch) => Promise<unknown>;
  saving: boolean;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const [status, setStatus] = useState<KunjunganStatus>(
    row.status === "rencana" ? "berlangsung" : row.status,
  );
  const [hasil, setHasil] = useState(row.hasil ?? "");
  const [request, setRequest] = useState(row.request ?? "");
  const [kesan, setKesan] = useState<Kesan | "">(row.kesan ?? "");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      await onSave(row, { status, hasil, request, kesan });
      toast.success(`Catatan kunjungan ${toko.nama} tersimpan.`);
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan catatan kunjungan", err));
    }
  }

  const gmaps = buildGmapsPlaceUrl(toko);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl"
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg text-aurum-text truncate">{toko.nama}</h2>
            <p className="text-xs text-aurum-text-muted truncate">
              {toko.daerah || toko.alamat || "-"}
            </p>
            <SosmedLinks items={parseSosmed(toko.media_sosial, toko.nama)} className="mt-0.5">
              {gmaps && (
                <a
                  href={gmaps}
                  target="_blank"
                  rel="noreferrer"
                  className="text-aurum-accent hover:underline"
                >
                  Google Maps
                </a>
              )}
            </SosmedLinks>
          </div>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex-shrink-0"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <span className={labelCls}>Status kunjungan</span>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={status === s}
                  onClick={() => setStatus(s)}
                  className={`px-3 py-2 text-xs font-semibold rounded-full transition ${
                    status === s
                      ? STATUS_ACTIVE[s]
                      : "bg-aurum-bg text-aurum-text border border-aurum-border"
                  }`}
                >
                  {KUNJUNGAN_STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className={labelCls}>Kesan toko</span>
            <div className="flex flex-wrap gap-2">
              {KESAN_OPTIONS.map((k) => (
                <button
                  key={k.key || "none"}
                  type="button"
                  aria-pressed={kesan === k.key}
                  onClick={() => setKesan(k.key)}
                  className={`px-3 py-2 text-xs font-semibold rounded-full transition ${
                    kesan === k.key
                      ? k.active
                      : "bg-aurum-bg text-aurum-text border border-aurum-border"
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            {status === "selesai" && (
              <p className="text-xs text-aurum-text-muted mt-1.5">
                Toko otomatis ditandai "Sudah didatangi" beserta kesannya.
              </p>
            )}
          </div>

          <label className="block">
            <span className={labelCls}>Apa yang terjadi</span>
            <textarea
              rows={4}
              value={hasil}
              onChange={(e) => setHasil(e.target.value)}
              placeholder="Mis. ketemu owner, lihat 5 sampel, minta dikirim katalog via WA..."
              className={inputCls}
            />
          </label>

          <label className="block">
            <span className={labelCls}>Request toko</span>
            <textarea
              rows={3}
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder="Mis. minta warna maroon, size jumbo, harga grosir min. 1 seri..."
              className={inputCls}
            />
          </label>

          {(row.dipilih_oleh_nama || row.diubah_oleh_nama) && (
            <p className="text-xs text-aurum-text-muted">
              {row.dipilih_oleh_nama ? `Dipilih oleh ${row.dipilih_oleh_nama}` : ""}
              {row.diubah_oleh_nama ? ` · terakhir diubah ${row.diubah_oleh_nama}` : ""}
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 font-body text-xs border-2 border-aurum-border text-aurum-text"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-3 font-body text-xs text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
}
