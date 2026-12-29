import { Badge, type BadgeProps, Button, OverflowMenu } from "@deera/shared/components/aurum";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import {
  buildGmapsPlaceUrl,
  fmtJarak,
  isVisitOpen,
  KUNJUNGAN_STATUS_LABEL,
  orderKunjungan,
  parseSosmed,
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
  routeTokoIds,
  onFeedback,
  onRemove,
  onFocus,
  onOpenToko,
}: {
  rows: TokoKunjungan[];
  tokoById: ReadonlyMap<string, Toko>;
  jarakByToko?: ReadonlyMap<string, JarakInfo> | null;
  routeTokoIds?: readonly string[];
  onFeedback: (row: TokoKunjungan) => void;
  onRemove: (row: TokoKunjungan) => void;
  onFocus: (t: Toko) => void;
  onOpenToko: (t: Toko) => void;
}) {
  const items = orderKunjungan(rows, jarakByToko, routeTokoIds).filter((r) =>
    tokoById.has(r.toko_id),
  );

  if (!items.length) {
    return (
      <p className="text-sm text-aurum-text-muted py-8 text-center px-6">
        Belum ada toko di rencana. Centang toko di tab "Semua Toko" atau dari pin di peta. Semua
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
          <div key={r.id} className="pl-4 pr-2 py-2.5 font-body">
            <div className="flex items-center gap-2">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-aurum-bg text-sm font-bold text-aurum-text flex items-center justify-center">
                {r.status === "selesai" ? "✓" : i + 1}
              </span>
              <button
                type="button"
                onClick={() => onOpenToko(t)}
                className="min-w-0 flex-1 min-h-11 text-left"
              >
                <p className="text-base font-extrabold leading-snug text-aurum-text break-words">
                  {t.nama}
                </p>
                <p className="text-sm text-aurum-text-muted">
                  {t.daerah || t.alamat || "Lokasi belum lengkap"}
                  {!hasLoc && <span className="text-aurum-warning"> · belum ada titik</span>}
                </p>
                {jarakByToko?.has(t.id) && (
                  <p className="text-sm font-semibold text-aurum-accent">
                    {fmtJarak(jarakByToko.get(t.id))} dari lokasi Anda
                  </p>
                )}
              </button>
              <Button
                size="sm"
                variant={i === 0 && isVisitOpen(r) ? "highlight" : "outline"}
                aria-label={`${isVisitOpen(r) ? "Catat hasil" : "Catatan"} ${t.nama}`}
                onClick={() => onFeedback(r)}
              >
                {isVisitOpen(r) ? "Catat hasil" : "Catatan"}
              </Button>
              <OverflowMenu
                label={`Menu ${t.nama}`}
                items={[
                  ...(hasLoc
                    ? [{ key: "peta", label: "Lihat di peta", onClick: () => onFocus(t) }]
                    : []),
                  {
                    key: "keluar",
                    label: "Keluarkan dari rencana",
                    destructive: true,
                    onClick: () => onRemove(r),
                  },
                ]}
              />
            </div>

            <div className="pl-9 pr-2 space-y-0.5 text-sm">
              {r.status !== "rencana" && (
                <Badge status={STATUS_TONE[r.status] ?? "neutral"}>
                  {KUNJUNGAN_STATUS_LABEL[r.status] ?? r.status}
                </Badge>
              )}
              {r.hasil && (
                <p className="text-aurum-text whitespace-pre-line line-clamp-3">{r.hasil}</p>
              )}
              {r.request && (
                <p className="text-aurum-text whitespace-pre-line line-clamp-2">
                  <span className="font-semibold">Permintaan:</span> {r.request}
                </p>
              )}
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
              {(r.dipilih_oleh_nama || r.diubah_oleh_nama) && (
                <p className="text-aurum-text-muted">
                  {r.dipilih_oleh_nama ? `Dipilih ${r.dipilih_oleh_nama}` : ""}
                  {r.diubah_oleh_nama && r.diubah_oleh_nama !== r.dipilih_oleh_nama
                    ? ` · diubah ${r.diubah_oleh_nama}`
                    : ""}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
