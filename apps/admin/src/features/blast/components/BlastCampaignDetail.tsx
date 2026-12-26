import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import ProductCodeCard from "../../produk/components/ProductCodeCard";
import { useMarkTargetMutation } from "../hooks";
import type { BlastCampaign, BlastTarget, BlastTargetStatus } from "../schema";
import { applyTemplatePlaceholders, buildWaLink, calcProgress } from "../utils";
import { firstUkuranBerharga, useBlastFotoProduk } from "./useBlastFotoProduk";

const STATUS_LABEL: Record<BlastTargetStatus, string> = {
  pending: "Menunggu",
  terkirim: "Terkirim",
  dilewati: "Dilewati",
};
const STATUS_COLOR: Record<BlastTargetStatus, string> = {
  pending: "text-aurum-text-muted",
  terkirim: "text-[#25D366]",
  dilewati: "text-aurum-text-muted",
};

export default function BlastCampaignDetail({
  campaign,
  targets,
  onClose,
}: {
  campaign: BlastCampaign;
  targets: BlastTarget[];
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const markMutation = useMarkTargetMutation(campaign.id);
  const progress = calcProgress(targets);

  const { blastProducts, productFiles, preparingPhotos, cardRefs } = useBlastFotoProduk(
    campaign.id,
    campaign.product_kodes ?? [],
  );

  async function handleKirim(target: BlastTarget) {
    const message = applyTemplatePlaceholders(campaign.message, target);

    if (productFiles && productFiles.length > 0 && navigator.canShare?.({ files: productFiles })) {
      try {
        await navigator.share({ files: productFiles, text: message });
        markMutation.mutate({ targetId: target.id, status: "terkirim" });
        return;
      } catch (err: unknown) {
        const name = (err as { name?: string })?.name;
        if (name === "AbortError" || name === "InvalidStateError") return;
      }
    }

    const link = buildWaLink(target.no_hp, message);
    window.open(link, "_blank");
    markMutation.mutate({ targetId: target.id, status: "terkirim" });
  }

  function handleLewati(target: BlastTarget) {
    markMutation.mutate({ targetId: target.id, status: "dilewati" });
  }

  function handleUndo(target: BlastTarget) {
    markMutation.mutate({ targetId: target.id, status: "pending" });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-aurum-text truncate">{campaign.nama}</h2>
            <p className="text-xs text-aurum-text-muted mt-0.5">
              {progress.terkirim}/{progress.total} terkirim
              {progress.dilewati > 0 ? ` · ${progress.dilewati} dilewati` : ""}
            </p>
          </div>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex items-center justify-center flex-shrink-0"
          >
            ×
          </button>
        </div>

        <div className="h-1.5 bg-aurum-bg flex-shrink-0">
          <div
            className="h-full bg-[#25D366] transition-all"
            style={{
              width: progress.total
                ? `${((progress.terkirim + progress.dilewati) / progress.total) * 100}%`
                : "0%",
            }}
          />
        </div>

        {preparingPhotos && (
          <p className="px-4 py-2 text-xs text-aurum-text-muted font-body border-b border-aurum-border flex-shrink-0">
            Menyiapkan foto produk...
          </p>
        )}
        {!preparingPhotos && productFiles && productFiles.length > 0 && (
          <p className="px-4 py-2 text-xs text-aurum-text-muted font-body border-b border-aurum-border flex-shrink-0">
            {productFiles.length} foto produk akan ikut terkirim bersama pesan.
          </p>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-aurum-border">
          {targets.map((t) => (
            <div key={t.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-body text-base font-semibold text-aurum-text truncate">
                  {t.nama}
                </p>
                <p className="text-sm text-aurum-text-muted truncate">
                  {t.no_hp || "Belum ada no HP"}
                </p>
                <p className={`text-sm font-body mt-0.5 ${STATUS_COLOR[t.status]}`}>
                  {STATUS_LABEL[t.status]}
                </p>
              </div>
              {t.status === "pending" ? (
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLewati(t)}
                    className="min-h-11 px-3 rounded-lg text-sm font-body border border-aurum-border text-aurum-text hover:border-aurum-accent transition"
                  >
                    Lewati
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKirim(t)}
                    disabled={!t.no_hp || preparingPhotos}
                    className="min-h-11 px-4 rounded-lg text-sm font-semibold font-body text-white bg-[#25D366] hover:bg-[#20bb5a] transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Kirim WA
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleUndo(t)}
                  className="min-h-11 px-3 text-sm font-body text-aurum-text-muted hover:text-aurum-text underline flex-shrink-0"
                >
                  Kembalikan
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {blastProducts.length > 0 && (
        <div style={{ position: "fixed", top: 0, left: -9999, pointerEvents: "none" }}>
          {blastProducts.map((p, i) => (
            <ProductCodeCard
              key={p.kode}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              product={p}
              size={firstUkuranBerharga(p)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
