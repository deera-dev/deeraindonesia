import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useState } from "react";
import OverflowMenu, { type OverflowMenuItem } from "../../../shared/components/OverflowMenu";
import PhotoLightbox from "../../../shared/components/PhotoLightbox";
import type { Sampel } from "../schema";
import { fmtDate, isSedangDibuat, isWoSelesai, STATUS_META } from "../utils";

function ZoomHint() {
  return (
    <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-black/45 flex items-center justify-center pointer-events-none">
      <svg
        viewBox="0 0 20 20"
        className="w-2.5 h-2.5 text-white"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="8.5" cy="8.5" r="5.5" />
        <line x1="16" y1="16" x2="12.5" y2="12.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

const ICON_PATHS = {
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m21 16-5-5-8 8" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="m19 6-1 14H6L5 6" />
    </>
  ),
  back: (
    <>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
    </>
  ),
  next: <path d="M5 12h14m-6-6 6 6-6 6" />,
  check: <path d="m5 12 5 5 9-10" />,
  doc: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </>
  ),
  repeat: (
    <>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </>
  ),
};

const TONES: Record<string, string> = {
  default:
    "border border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent",
  active: "border border-aurum-accent text-aurum-accent bg-aurum-accent-soft",
  danger:
    "border border-aurum-border text-aurum-danger hover:text-aurum-danger hover:border-aurum-danger/30",
  primary: "bg-aurum-success text-white border border-aurum-success hover:bg-aurum-success/90",
  "ok-outline": "border border-aurum-success/50 text-aurum-success hover:bg-aurum-success/10",
};

function IconBtn({
  label,
  onClick,
  icon,
  tone = "default",
  active = false,
}: {
  label: string;
  onClick: () => void;
  icon: keyof typeof ICON_PATHS;
  tone?: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex items-center gap-1.5 shrink-0 px-3 py-2 text-xs font-semibold whitespace-nowrap transition active:scale-95 ${TONES[active ? "active" : tone]}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {ICON_PATHS[icon]}
      </svg>
      <span>{label}</span>
    </button>
  );
}

type SampelAction = (sampel: Sampel) => void;

export interface SampelCardHandlers {
  onEdit?: SampelAction;
  onEditPlan?: SampelAction;
  onDelete?: SampelAction;
  onReview?: SampelAction;
  onWoSampel?: SampelAction;
  onSampelJadi?: SampelAction;
  onApproveRepeat?: SampelAction;
  onOpenRiwayat?: SampelAction;
  onWorkOrder?: SampelAction;
  onWoSelesai?: (sampel: Sampel, selesai: boolean) => void;
  onMundur?: SampelAction;
}

export default function SampelCard({
  sampel,
  onEdit,
  onEditPlan,
  onDelete,
  onReview,
  onWoSampel,
  onSampelJadi,
  onApproveRepeat,
  onOpenRiwayat,
  onWorkOrder,
  onWoSelesai,
  onMundur,
}: SampelCardHandlers & { sampel: Sampel }) {
  const [expanded, setExpanded] = useState(false);
  const [fotoIdx, setFotoIdx] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const sedangDibuat = isSedangDibuat(sampel);
  const meta = (STATUS_META[sedangDibuat ? "sedang_dibuat" : sampel.status] ?? STATUS_META.draft)!;
  const fotos = sampel.foto ?? [];
  const mundurLabel = isWoSelesai(sampel)
    ? "Kembali ke Work Order"
    : sampel.status === "approved"
      ? "Kembali ke Sampel"
      : sampel.status === "draft" || sedangDibuat
        ? "Kembali ke Rencana"
        : null;
  const isPlanning = sampel.status === "planning";
  const modelFotos = sampel.model_foto ?? [];
  const bahanItems = sampel.bahan_items ?? [];
  const bahanFotos =
    bahanItems.length > 0
      ? bahanItems
          .map((b, i) => b.foto ?? (i === 0 ? sampel.bahan_foto : null))
          .filter((u): u is string => !!u)
      : [sampel.bahan_foto].filter((u): u is string => !!u);
  const thumbUrl = isPlanning ? (bahanFotos[0] ?? modelFotos[0]) : fotos[0];

  const planningGallery = [...bahanFotos, ...modelFotos].filter(Boolean);
  const galleryUrls = isPlanning ? planningGallery : [...fotos, ...bahanFotos, ...modelFotos];
  const refCount = bahanFotos.length + modelFotos.length;
  const totalFoto = fotos.length + refCount;
  const selesai = isWoSelesai(sampel);
  const lightboxImages = galleryUrls.map((url) => cldUrl(url, { width: 1400 }));
  const bahanOffset = bahanFotos.length;

  const menuItems: OverflowMenuItem[] = [
    { key: "riwayat", label: "Riwayat", onClick: () => onOpenRiwayat?.(sampel) },
    ...(onEditPlan && isPlanning
      ? [
          {
            key: "edit-plan",
            label: "Edit judul, bahan & foto acuan",
            onClick: () => onEditPlan(sampel),
          },
        ]
      : []),
    ...(sampel.status === "draft"
      ? [{ key: "edit", label: "Edit foto sampel", onClick: () => onEdit?.(sampel) }]
      : []),
    ...(isPlanning && sedangDibuat
      ? [{ key: "wo-sampel", label: "Lihat WO Sampel", onClick: () => onWoSampel?.(sampel) }]
      : []),
    ...(onMundur && mundurLabel
      ? [{ key: "mundur", label: mundurLabel, onClick: () => onMundur(sampel) }]
      : []),
    { key: "hapus", label: "Hapus", onClick: () => onDelete?.(sampel), destructive: true },
  ];

  return (
    <div className="bg-aurum-surface border border-aurum-border">
      <div className="p-4 space-y-2">
        <div className="flex items-start gap-3">
          {thumbUrl && (
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="relative shrink-0 w-12 h-16 border border-aurum-border overflow-hidden"
            >
              <img
                src={cldUrl(thumbUrl, { width: 96, height: 128, crop: "fill" })}
                className="w-full h-full object-cover"
                alt=""
              />
              <ZoomHint />
            </button>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-sm text-aurum-text">{sampel.nama}</p>
              <span className={`text-[9px] font-body px-2 py-0.5 ${meta.cls}`}>{meta.label}</span>
              {selesai && (
                <span className="text-[9px] font-body px-2 py-0.5 bg-aurum-success text-white">
                  ✓ WO Selesai
                </span>
              )}
              {sampel.is_repeat && (
                <span className="text-[9px] font-body px-1.5 py-0.5 border border-aurum-accent/40 text-aurum-accent">
                  ↻ Produksi Ulang
                </span>
              )}
              {sampel.pinned && (
                <span
                  title="Ditandai penting"
                  className="text-[9px] font-body px-1.5 py-0.5 border border-aurum-accent/50 text-aurum-accent bg-aurum-accent-soft"
                >
                  📌 Penting
                </span>
              )}
            </div>
            <p className="text-[10px] text-aurum-text-muted mt-0.5">
              {sampel.nomor} · {fmtDate(sampel.tanggal)}
            </p>
            {sampel.status === "approved" && (
              <p className="text-[10px] text-aurum-success mt-0.5">
                {sampel.perubahan ? "Ada perubahan · " : "Sesuai sampel · "}
                disetujui oleh {sampel.approved_by ?? "-"}
              </p>
            )}
            {sampel.status === "rejected" && sampel.rejection_note && (
              <p className="text-[10px] text-aurum-danger mt-0.5 truncate">
                Ditolak: {sampel.rejection_note}
              </p>
            )}
            {sampel.status === "ditahan" && (
              <p className="text-[10px] text-aurum-warning mt-0.5 truncate">
                {sampel.ditahan_note
                  ? `Catatan: ${sampel.ditahan_note}`
                  : "Ditahan untuk ditinjau lagi"}
              </p>
            )}
          </div>
        </div>

        {isPlanning && bahanItems.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {bahanItems.map((b, i) => (
              <span
                key={`${b.nama_bahan}-${i}`}
                className="text-[10px] font-body px-1.5 py-0.5 bg-aurum-surface-raised text-aurum-text border border-aurum-border"
              >
                {b.nama_bahan}
              </span>
            ))}
          </div>
        )}

        {isPlanning && (bahanFotos.length > 0 || modelFotos.length > 0) && (
          <div className="flex gap-1.5 flex-wrap pt-1">
            {bahanFotos.map((url, i) => (
              <button
                type="button"
                key={`bahan-${url}-${i}`}
                onClick={() => setLightboxIndex(i)}
                className="relative w-16 h-20 border border-aurum-accent/40 overflow-hidden"
              >
                <img
                  src={cldUrl(url, { width: 128, height: 160, crop: "fill" })}
                  className="w-full h-full object-cover"
                  alt={`bahan ${i + 1}`}
                />
                <span className="absolute bottom-0 inset-x-0 text-center text-[7px] text-white bg-aurum-accent/80 font-body truncate px-0.5">
                  {bahanItems[i]?.nama_bahan || "Bahan"}
                </span>
                <ZoomHint />
              </button>
            ))}
            {modelFotos.map((url, i) => (
              <button
                type="button"
                key={i}
                onClick={() => setLightboxIndex(bahanOffset + i)}
                className="relative w-16 h-20 border border-aurum-border overflow-hidden"
              >
                <img
                  src={cldUrl(url, { width: 128, height: 160, crop: "fill" })}
                  className="w-full h-full object-cover"
                  alt={`model ${i + 1}`}
                />
                <span className="absolute bottom-0 inset-x-0 text-center text-[7px] text-white bg-black/50 font-body">
                  Model {i + 1}
                </span>
                <ZoomHint />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {!isPlanning && totalFoto > 0 && (
            <IconBtn
              label={expanded ? "Tutup foto" : `Foto (${totalFoto})`}
              onClick={() => setExpanded((v) => !v)}
              active={expanded}
              icon="image"
            />
          )}
          <span className="flex-1" />

          {isPlanning && sampel.is_repeat && !sedangDibuat && onApproveRepeat && (
            <IconBtn
              label="Setujui Produksi Ulang"
              onClick={() => onApproveRepeat?.(sampel)}
              icon="repeat"
              tone="ok-outline"
            />
          )}
          {sampel.status === "approved" && (
            <IconBtn
              label={selesai ? "Lihat Work Order" : "Buat Work Order"}
              onClick={() => onWorkOrder?.(sampel)}
              icon="doc"
            />
          )}
          {isPlanning && !sedangDibuat && (
            <IconBtn
              label="Buat WO Sampel"
              onClick={() => onWoSampel?.(sampel)}
              icon="next"
              tone="primary"
            />
          )}
          {isPlanning && sedangDibuat && (
            <IconBtn
              label="Sampel Sudah Jadi"
              onClick={() => onSampelJadi?.(sampel)}
              icon="check"
              tone="primary"
            />
          )}
          {sampel.status === "draft" && (
            <IconBtn
              label="Review & Approval"
              onClick={() => onReview?.(sampel)}
              icon="check"
              tone="primary"
            />
          )}
          {sampel.status === "ditahan" && (
            <IconBtn
              label="Tinjau Ulang"
              onClick={() => onReview?.(sampel)}
              icon="next"
              tone="primary"
            />
          )}
          {sampel.status === "approved" && !selesai && onWoSelesai && (
            <IconBtn
              label="Tandai WO Selesai"
              onClick={() => onWoSelesai?.(sampel, true)}
              icon="check"
              tone="primary"
            />
          )}
          <OverflowMenu label={`Aksi lain untuk ${sampel.nama}`} items={menuItems} />
        </div>
      </div>

      {expanded && totalFoto > 0 && (
        <div className="border-t border-aurum-border px-4 pb-4 pt-3 space-y-2">
          {fotos.length > 0 && (
            <button
              type="button"
              onClick={() => setLightboxIndex(fotoIdx)}
              className="relative block w-full"
            >
              <img
                src={cldUrl(fotos[fotoIdx], { width: 700 })}
                className="w-full max-h-72 object-contain bg-aurum-surface-raised border border-aurum-border"
                alt={`foto ${fotoIdx + 1}`}
              />
              <ZoomHint />
            </button>
          )}
          {fotos.length > 1 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fotos.map((url, i) => (
                <button
                  key={i}
                  onClick={() => setFotoIdx(i)}
                  className={`w-16 h-20 border-2 overflow-hidden transition ${
                    i === fotoIdx ? "border-aurum-accent" : "border-aurum-border opacity-50"
                  }`}
                >
                  <img
                    src={cldUrl(url, { width: 128, height: 160, crop: "fill" })}
                    className="w-full h-full object-cover"
                    alt=""
                  />
                </button>
              ))}
            </div>
          )}
          {refCount > 0 && (
            <div className="space-y-1 pt-1">
              <p className="font-body text-[10px] text-aurum-text-muted">
                Foto Acuan (bahan & model)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[...bahanFotos, ...modelFotos].map((url, i) => (
                  <button
                    type="button"
                    key={`ref-${url}-${i}`}
                    onClick={() => setLightboxIndex(fotos.length + i)}
                    className="relative w-16 h-20 border border-aurum-border overflow-hidden"
                  >
                    <img
                      src={cldUrl(url, { width: 128, height: 160, crop: "fill" })}
                      className="w-full h-full object-cover"
                      alt=""
                    />
                    <span className="absolute bottom-0 inset-x-0 text-center text-[7px] text-white bg-black/50 font-body">
                      {i < bahanFotos.length ? "Bahan" : "Model"}
                    </span>
                    <ZoomHint />
                  </button>
                ))}
              </div>
            </div>
          )}
          {sampel.status === "approved" && sampel.perubahan && (
            <div className="mt-2 space-y-1">
              <p className="font-body text-[10px] text-aurum-text-muted">Catatan Perubahan</p>
              <p className="text-xs text-aurum-text bg-aurum-warning/5 border border-aurum-warning/20 px-3 py-2 whitespace-pre-wrap">
                {sampel.perubahan}
              </p>
            </div>
          )}
          {sampel.status === "approved" &&
            ((sampel.wo_sizes?.length ?? 0) > 0 || sampel.wo_catatan) && (
              <div className="mt-2 space-y-1">
                <p className="font-body text-[10px] text-aurum-text-muted">Work Order Terakhir</p>
                {(sampel.wo_sizes?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {sampel.wo_sizes?.map((sz) => (
                      <span
                        key={sz}
                        className="text-[10px] font-body px-1.5 py-0.5 border border-aurum-accent/50 text-aurum-accent"
                      >
                        {sz}
                      </span>
                    ))}
                  </div>
                )}
                {sampel.wo_catatan && (
                  <p className="text-xs text-aurum-text bg-aurum-surface-raised border border-aurum-border px-3 py-2 whitespace-pre-wrap">
                    {sampel.wo_catatan}
                  </p>
                )}
              </div>
            )}
          {sampel.status === "rejected" && sampel.rejection_note && (
            <div className="mt-2 space-y-1">
              <p className="font-body text-[10px] text-aurum-text-muted">Alasan Penolakan</p>
              <p className="text-xs text-aurum-danger bg-aurum-danger/5 border border-aurum-danger/20 px-3 py-2 whitespace-pre-wrap">
                {sampel.rejection_note}
              </p>
            </div>
          )}
        </div>
      )}

      <PhotoLightbox
        images={lightboxImages}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(delta: number) =>
          setLightboxIndex((i) =>
            Math.min(Math.max((i ?? 0) + delta, 0), lightboxImages.length - 1),
          )
        }
      />
    </div>
  );
}
