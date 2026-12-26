import { Badge, type BadgeProps } from "@deera/shared/components/aurum";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import {
  buildGmapsPlaceUrl,
  fmtJarak,
  KUNJUNGAN_STATUS_LABEL,
  parseSosmed,
  sortRencana,
} from "../hooks";
import type { JarakInfo, KunjunganStatus, Toko, TokoKunjungan } from "../schema";

const STATUS_TONE: Record<KunjunganStatus, NonNullable<BadgeProps["status"]>> = {
  rencana: "neutral",
  berlangsung: "info",
  selesai: "success",
  batal: "danger",
};

export default function RencanaList({
  rows,
  tokoById,
  jarakByToko = null,
  onFeedback,
  onRemove,
  onFocus,
  onOpenToko,
}: {
  rows: TokoKunjungan[];
  tokoById: ReadonlyMap<string, Toko>;
  jarakByToko?: ReadonlyMap<string, JarakInfo> | null;
  onFeedback: (row: TokoKunjungan) => void;
  onRemove: (row: TokoKunjungan) => void;
  onFocus: (t: Toko) => void;
  onOpenToko: (t: Toko) => void;
}) {
  const items = sortRencana(rows, jarakByToko).filter((r) => tokoById.has(r.toko_id));

  if (!items.length) {
    return (
      <p className="text-sm text-aurum-text-muted py-8 text-center px-6">
        Belum ada toko di rencana. Centang toko di tab "Semua Toko" atau dari pin di peta — semua
        akun yang ikut ngorder langsung melihat rencana yang sama.
      </p>
    );
  }

  return (
    <div className="divide-y divide-aurum-border">
      {items.map((r, i) => {
        const t = tokoById.get(r.toko_id)!;
        const hasLoc = t.lat != null && t.lng != null;
        const gmaps = buildGmapsPlaceUrl(t);
        return (
          <div key={r.id} className="px-4 py-3 space-y-1.5">
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-aurum-bg text-xs font-bold text-aurum-text flex items-center justify-center">
                {r.status === "selesai" ? "✓" : i + 1}
              </span>
              <button
                type="button"
                onClick={() => onOpenToko(t)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="text-sm font-semibold text-aurum-text truncate">{t.nama}</p>
                <p className="text-xs text-aurum-text-muted truncate">
                  {t.daerah || t.alamat || "- lokasi belum lengkap -"}
                  {!hasLoc && <span className="text-amber-600"> · belum ada titik</span>}
                </p>
                {jarakByToko?.has(t.id) && (
                  <p className="text-xs font-semibold text-aurum-accent">
                    {fmtJarak(jarakByToko.get(t.id))} dari lokasi Anda
                  </p>
                )}
              </button>
              <Badge status={STATUS_TONE[r.status] ?? "neutral"} className="flex-shrink-0">
                {KUNJUNGAN_STATUS_LABEL[r.status] ?? r.status}
              </Badge>
            </div>

            <div className="pl-9 space-y-1">
              <SosmedLinks items={parseSosmed(t.media_sosial, t.nama)}>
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
              {r.hasil && (
                <p className="text-xs text-aurum-text whitespace-pre-line line-clamp-3">
                  {r.hasil}
                </p>
              )}
              {r.request && (
                <p className="text-xs text-aurum-text whitespace-pre-line line-clamp-2">
                  <span className="font-semibold">Request:</span> {r.request}
                </p>
              )}
              <p className="text-xs text-aurum-text-muted">
                {r.dipilih_oleh_nama ? `Dipilih ${r.dipilih_oleh_nama}` : ""}
                {r.diubah_oleh_nama && r.diubah_oleh_nama !== r.dipilih_oleh_nama
                  ? ` · diubah ${r.diubah_oleh_nama}`
                  : ""}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onFeedback(r)}
                  className="text-aurum-accent underline"
                >
                  {r.status === "rencana" ? "Mulai / catat" : "Catatan"}
                </button>
                {hasLoc && (
                  <button
                    type="button"
                    onClick={() => onFocus(t)}
                    className="text-aurum-text-muted hover:text-aurum-text underline"
                  >
                    Lihat di peta
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemove(r)}
                  className="text-aurum-text-muted hover:text-red-500 underline"
                >
                  Keluarkan
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
