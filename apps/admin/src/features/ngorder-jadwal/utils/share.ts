import { normalizePhone } from "../../blast/utils";
import type { Trip } from "../schema";
import { fmtRp, fmtTanggalRange, TRIP_STATUS_LABEL } from "./format";
import { summarizeTrip } from "./trip";

const CATALOG_BASE_URL = "https://deera.id";

interface ShareableToko {
  toko_id: string;
  nama: string;
  link?: string | null;
  no_hp?: string | null;
}

export function buildTokoShareUrl(trip: Pick<Trip, "id">, toko: ShareableToko): string {
  if (toko?.link) return `${CATALOG_BASE_URL}/t/${toko.link}`;
  const params = new URLSearchParams({ src: "ngorder", trip_id: trip.id, toko_id: toko?.toko_id });
  return `${CATALOG_BASE_URL}/catalog?${params.toString()}`;
}

export function buildTokoShareText(trip: Pick<Trip, "id">, toko: ShareableToko): string {
  const url = buildTokoShareUrl(trip, toko);
  return `Assalamu'alaikum, berikut katalog terbaru *Deera Indonesia* untuk ${toko.nama}:\n${url}`;
}

export function buildTokoWaHref(trip: Pick<Trip, "id">, toko: ShareableToko): string {
  const phone = normalizePhone(toko?.no_hp);
  const text = encodeURIComponent(buildTokoShareText(trip, toko));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildTripShareText(trip: Trip): string {
  const s = summarizeTrip(trip);
  const lines = [
    `*${trip.nama}* (${TRIP_STATUS_LABEL[trip.status] ?? trip.status})`,
    `Tanggal: ${fmtTanggalRange(trip.tanggal_mulai, trip.tanggal_selesai)} (${s.hari} hari)`,
  ];
  if (trip.daerah?.length) lines.push(`Daerah: ${trip.daerah.join(", ")}`);
  if (trip.peserta?.length) lines.push(`Berangkat: ${trip.peserta.join(", ")}`);
  lines.push(`Toko: ${s.dikunjungi}/${s.totalToko} dikunjungi`);
  if (s.sampelBawa > 0)
    lines.push(`Sampel: bawa ${s.sampelBawa} pcs, terbagi ${s.sampelTerbagi} pcs`);
  lines.push(`Modal ${fmtRp(s.modal)} · terpakai ${fmtRp(s.terpakai)} · sisa ${fmtRp(s.sisa)}`);
  return lines.join("\n");
}
