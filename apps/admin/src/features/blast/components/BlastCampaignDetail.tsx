import {
  Button,
  GroupLabel,
  Modal,
  OverflowMenu,
  PhotoRow,
  RowMeta,
} from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import ProductCodeCard from "../../produk/components/ProductCodeCard";
import { useMarkTargetMutation } from "../hooks";
import type { BlastCampaign, BlastTarget } from "../schema";
import { applyTemplatePlaceholders, buildWaLink, calcProgress, splitTargets } from "../utils";
import NextTargetCard from "./NextTargetCard";
import { firstUkuranBerharga, useBlastFotoProduk } from "./useBlastFotoProduk";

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
  const docked = useWideScreen();
  const markMutation = useMarkTargetMutation(campaign.id);
  const progress = calcProgress(targets);
  const { next, waiting, done } = splitTargets(targets);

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
    <>
      <Modal
        open
        compact
        dock
        size={docked ? "default" : "wide"}
        title={campaign.nama}
        onClose={onClose}
      >
        <p className="text-sm font-semibold text-aurum-text-muted mb-2">
          {progress.terkirim}/{progress.total} terkirim
          {progress.dilewati > 0 ? ` · ${progress.dilewati} dilewati` : ""}
        </p>
        <div className="h-1.5 rounded-full overflow-hidden bg-aurum-surface-raised mb-3">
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
          <p className="pb-3 text-sm text-aurum-text-muted font-body">Menyiapkan foto produk...</p>
        )}
        {!preparingPhotos && productFiles && productFiles.length > 0 && (
          <p className="pb-3 text-sm text-aurum-text-muted font-body">
            {productFiles.length} foto produk akan ikut terkirim bersama pesan.
          </p>
        )}

        {next ? (
          <NextTargetCard
            target={next}
            position={done.length + 1}
            total={progress.total}
            busy={preparingPhotos || markMutation.isPending}
            onKirim={handleKirim}
            onLewati={handleLewati}
          />
        ) : (
          <p className="rounded-[22px] bg-aurum-success-soft p-4 text-base font-bold text-aurum-success">
            Semua penerima sudah selesai.
          </p>
        )}

        {waiting.length > 0 && (
          <>
            <GroupLabel aside={waiting.length}>Menunggu giliran</GroupLabel>
            <div className="space-y-1">
              {waiting.map((t) => (
                <PhotoRow
                  key={t.id}
                  showPhoto={false}
                  title={t.nama}
                  action={
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Kirim WA ke ${t.nama}`}
                        disabled={!t.no_hp || preparingPhotos || markMutation.isPending}
                        onClick={() => handleKirim(t)}
                      >
                        Kirim
                      </Button>
                      <OverflowMenu
                        label={`Menu ${t.nama}`}
                        items={[{ key: "lewati", label: "Lewati", onClick: () => handleLewati(t) }]}
                      />
                    </>
                  }
                >
                  <RowMeta>{t.no_hp || "Belum ada no HP"}</RowMeta>
                </PhotoRow>
              ))}
            </div>
          </>
        )}

        {done.length > 0 && (
          <>
            <GroupLabel aside={done.length}>Sudah</GroupLabel>
            <div className="space-y-1">
              {done.map((t) => (
                <PhotoRow
                  key={t.id}
                  showPhoto={false}
                  title={t.nama}
                  action={
                    <Button size="sm" variant="ghost" onClick={() => handleUndo(t)}>
                      Kembalikan
                    </Button>
                  }
                >
                  <RowMeta tone={t.status === "terkirim" ? "success" : "muted"}>
                    {t.status === "terkirim" ? "Terkirim" : "Dilewati"}
                  </RowMeta>
                </PhotoRow>
              ))}
            </div>
          </>
        )}
      </Modal>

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
    </>
  );
}
