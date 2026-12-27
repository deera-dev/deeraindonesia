import { Button, Modal } from "@deera/shared/components/aurum";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useState } from "react";
import OverflowMenu from "../../../shared/components/OverflowMenu";
import PhotoLightbox from "../../../shared/components/PhotoLightbox";
import { useSampelProduksi } from "../hooks";
import type { Sampel, SampelProduksi } from "../schema";
import { formatDisplayName, isSedangDibuat, isWoSelesai, nextStep, stageLabel } from "../utils";
import { runNextStep, type SampelCardHandlers, sampelMenuItems } from "./SampelCard";

const tgl = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
    : null;

export interface JejakItem {
  label: string;
  sub: string | null;
  done: boolean;
}

export function buildJejak(s: Sampel, produksi?: SampelProduksi | null): JejakItem[] {
  const who = (v?: string | null) => (v ? formatDisplayName(v) : null);
  const join = (...p: Array<string | null | undefined>) => p.filter(Boolean).join(" · ") || null;
  const approved = s.status === "approved";
  const items: JejakItem[] = [
    { label: "Rencana dibuat", sub: join(tgl(s.created_at), who(s.created_by)), done: true },
  ];
  if (!s.is_repeat) {
    items.push({
      label: "Sampel mulai dibuat",
      sub: tgl(s.wo_sampel_at),
      done: !!s.wo_sampel_at,
    });
    items.push({
      label: "Sampel jadi",
      sub: null,
      done: s.status === "draft" || s.status === "ditahan" || approved || s.status === "rejected",
    });
  }
  if (s.status === "rejected") {
    items.push({ label: "Ditolak", sub: s.rejection_note ?? null, done: true });
    return items;
  }
  if (s.status === "ditahan") {
    items.push({ label: "Ditahan", sub: s.ditahan_note ?? null, done: true });
    return items;
  }
  items.push({
    label: s.is_repeat ? "Produksi ulang disetujui" : "Disetujui",
    sub: approved ? join(tgl(s.approved_at), who(s.approved_by)) : null,
    done: approved,
  });
  items.push({
    label: "Work Order dibuat",
    sub: (s.wo_sizes?.length ?? 0) > 0 ? (s.wo_sizes ?? []).join(", ") : null,
    done: approved && (s.wo_sizes?.length ?? 0) > 0,
  });
  const batches = produksi?.batches ?? [];
  const pcs = batches.reduce((n, b) => n + (Number(b.total_kain) || 0), 0);
  items.push({
    label: "Dipotong",
    sub: batches.length
      ? `${batches.map((b) => b.batch_no).join(", ")} · ${pcs} pcs`
      : tgl(s.wo_selesai_at),
    done: batches.length > 0 || isWoSelesai(s),
  });
  const j = produksi?.jahit;
  if (j && j.total > 0) {
    const sudah = j.disetor + j.selesai;
    items.push({
      label: `Jahit ${sudah} / ${j.total} pcs`,
      sub: j.diCmt > 0 ? `${j.diCmt} pcs di vendor CMT` : null,
      done: sudah >= j.total,
    });
  }
  return items;
}

export default function SampelDetailModal({
  sampel,
  onClose,
  ...handlers
}: SampelCardHandlers & { sampel: Sampel; onClose: () => void }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const bahan = (sampel.bahan_items ?? []).filter((b) => b?.nama_bahan);
  const fotos = [
    ...(sampel.foto ?? []).map((url) => ({ url, label: "Sampel" })),
    ...(sampel.bahan_items ?? [])
      .filter((b) => b?.foto)
      .map((b) => ({ url: b.foto as string, label: b.nama_bahan || "Bahan" })),
    ...(sampel.bahan_foto && !(sampel.bahan_items ?? []).some((b) => b?.foto)
      ? [{ url: sampel.bahan_foto, label: "Bahan" }]
      : []),
    ...(sampel.model_foto ?? []).map((url) => ({ url, label: "Model" })),
  ].filter((f, i, all) => all.findIndex((x) => x.url === f.url) === i);
  const images = fotos.map((f) => cldUrl(f.url, { width: 1400 }));
  const step = nextStep(sampel);
  const produksi = useSampelProduksi(sampel.status === "approved" ? sampel.id : null);
  const act = (fn?: (s: Sampel) => void) => fn && ((s: Sampel) => (onClose(), fn(s)));
  const closing: SampelCardHandlers = {
    onEdit: act(handlers.onEdit),
    onEditPlan: act(handlers.onEditPlan),
    onDelete: act(handlers.onDelete),
    onReview: act(handlers.onReview),
    onWoSampel: act(handlers.onWoSampel),
    onSampelJadi: act(handlers.onSampelJadi),
    onApproveRepeat: act(handlers.onApproveRepeat),
    onOpenRiwayat: act(handlers.onOpenRiwayat),
    onWorkOrder: act(handlers.onWorkOrder),
    onMundur: act(handlers.onMundur),
    onPotong: act(handlers.onPotong),
    onWoSelesai: handlers.onWoSelesai && ((s, v) => (onClose(), handlers.onWoSelesai?.(s, v))),
  };

  return (
    <Modal
      open
      title={sampel.nama}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <OverflowMenu
            label={`Aksi lain untuk ${sampel.nama}`}
            items={sampelMenuItems(sampel, closing, { withDetail: false })}
          />
          {step && (
            <Button
              className="flex-1"
              variant={step.key === "siap" ? "highlight" : "primary"}
              onClick={() => runNextStep(step.key, sampel, closing)}
            >
              {step.label}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <p className="font-body text-xs text-aurum-text-muted">
          {[
            sampel.is_repeat ? `Produksi ulang ${sampel.repeat_dari_kode ?? ""}` : null,
            sampel.nomor,
            stageLabel(sampel),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>

        {fotos.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {fotos.map((f, i) => (
              <button
                key={f.url}
                type="button"
                onClick={() => setLightbox(i)}
                className="relative w-20 h-[6.5rem] rounded-xl overflow-hidden bg-aurum-surface-raised"
                aria-label={`Lihat foto ${f.label}`}
              >
                <img
                  src={cldUrl(f.url, { width: 160, height: 208, crop: "fill" })}
                  className="w-full h-full object-cover"
                  alt=""
                />
                <span className="absolute bottom-0 inset-x-0 text-center text-[10px] text-white bg-black/50 font-body">
                  {f.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {bahan.length > 0 && (
          <div>
            <p className="font-body text-xs text-aurum-text-muted mb-1">Bahan</p>
            <p className="font-body text-sm text-aurum-text">
              {bahan.map((b) => b.nama_bahan).join(", ")}
            </p>
          </div>
        )}

        <ol className="space-y-0" aria-label="Jejak model">
          {buildJejak(sampel, produksi).map((j) => (
            <li key={j.label} className="flex gap-3 py-1.5">
              <span
                aria-hidden
                className={`mt-0.5 w-4 h-4 shrink-0 rounded-full ${
                  j.done ? "bg-aurum-accent" : "border-2 border-aurum-border"
                }`}
              />
              <span className="min-w-0">
                <span
                  className={`block font-body text-sm ${j.done ? "text-aurum-text" : "text-aurum-text-muted"}`}
                >
                  {j.label}
                </span>
                {j.sub && (
                  <span className="block font-body text-xs text-aurum-text-muted break-words">
                    {j.sub}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>

        {sampel.perubahan && (
          <div>
            <p className="font-body text-xs text-aurum-text-muted mb-1">Catatan perubahan</p>
            <p className="font-body text-sm text-aurum-text whitespace-pre-wrap">
              {sampel.perubahan}
            </p>
          </div>
        )}
        {sampel.wo_catatan && (
          <div>
            <p className="font-body text-xs text-aurum-text-muted mb-1">Catatan Work Order</p>
            <p className="font-body text-sm text-aurum-text whitespace-pre-wrap">
              {sampel.wo_catatan}
            </p>
          </div>
        )}
        {isSedangDibuat(sampel) && !sampel.is_repeat && (
          <p className="font-body text-xs text-aurum-text-muted">
            Tekan Sampel Jadi setelah sampel selesai dijahit dan difoto.
          </p>
        )}
      </div>
      <PhotoLightbox
        images={images}
        index={lightbox}
        onClose={() => setLightbox(null)}
        onNavigate={(d: number) =>
          setLightbox((i) => Math.min(Math.max((i ?? 0) + d, 0), images.length - 1))
        }
      />
    </Modal>
  );
}
