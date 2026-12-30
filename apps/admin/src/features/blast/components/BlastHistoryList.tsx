import {
  Badge,
  type BadgeProps,
  ConfirmDialog,
  EmptyState,
  OverflowMenu,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useRef, useState } from "react";
import {
  useCampaignDetailQuery,
  useCampaignsQuery,
  useDeleteCampaignMutation,
  useTargetCountsQuery,
} from "../hooks";
import type { BlastCampaign, CampaignDetail } from "../schema";
import BlastCampaignDetail from "./BlastCampaignDetail";

const STATUS: Record<string, { label: string; tone: NonNullable<BadgeProps["status"]> }> = {
  draft: { label: "Draf", tone: "neutral" },
  berjalan: { label: "Berjalan", tone: "info" },
  selesai: { label: "Selesai", tone: "success" },
};

export default function BlastHistoryList({
  autoOpenId,
  onCreateNew,
}: {
  autoOpenId?: string | null;
  onCreateNew?: () => void;
} = {}) {
  const { data: campaigns = [], isLoading } = useCampaignsQuery();
  const { data: counts = {} } = useTargetCountsQuery();
  const deleteMutation = useDeleteCampaignMutation();
  const [openCampaignId, setOpenCampaignId] = useState<string | null>(autoOpenId ?? null);
  const [confirmDelete, setConfirmDelete] = useState<BlastCampaign | null>(null);

  useEffect(() => {
    if (autoOpenId) setOpenCampaignId(autoOpenId);
  }, [autoOpenId]);

  const { data: loaded } = useCampaignDetailQuery(openCampaignId ?? "");
  // Beside the list the next campaign can be opened straight away. The old one stays until the new
  // one is loaded, so the column doesn't close and open again.
  const lastDetail = useRef<CampaignDetail | null>(null);
  if (!openCampaignId) lastDetail.current = null;
  else if (loaded) lastDetail.current = loaded;
  const detail = lastDetail.current;
  const docked = useWideScreen();

  async function handleDelete() {
    if (!confirmDelete) return;
    try {
      await deleteMutation.mutateAsync(confirmDelete.id);
      setConfirmDelete(null);
    } catch (err) {
      toast.error(friendlyError("menghapus WA massal", err));
    }
  }

  return (
    <div className="px-4 pt-2">
      {isLoading && (
        <p className="font-body text-base text-aurum-text-muted py-8 text-center">Memuat...</p>
      )}
      {!isLoading && campaigns.length === 0 && (
        <EmptyState
          message="Belum ada WA massal yang dibuat."
          action={onCreateNew ? { label: "Buat WA Massal", onClick: onCreateNew } : undefined}
        />
      )}

      <RowList>
        {campaigns.map((c) => {
          const cnt = counts[c.id] ?? { total: 0, terkirim: 0, dilewati: 0, pending: 0 };
          const st = STATUS[c.status] ?? { label: c.status, tone: "neutral" as const };
          return (
            <PhotoRow
              key={c.id}
              showPhoto={false}
              className="pl-4"
              selected={docked && openCampaignId === c.id}
              title={c.nama}
              onOpen={() => setOpenCampaignId(c.id)}
              action={
                <OverflowMenu
                  label={`Menu ${c.nama}`}
                  items={[
                    {
                      key: "hapus",
                      label: "Hapus",
                      destructive: true,
                      onClick: () => setConfirmDelete(c),
                    },
                  ]}
                />
              }
            >
              <span className="flex flex-wrap items-center gap-x-2">
                <Badge status={st.tone}>{st.label}</Badge>
                <RowMeta>
                  {(c.product_kodes ?? []).length > 0
                    ? `${(c.product_kodes ?? []).length} produk · `
                    : ""}
                  {cnt.terkirim}/{cnt.total} terkirim
                </RowMeta>
              </span>
              <span className="block font-body text-sm font-bold text-aurum-accent underline underline-offset-4">
                {c.status === "selesai" ? "Lihat" : "Lanjut kirim"}
              </span>
            </PhotoRow>
          );
        })}
      </RowList>

      {openCampaignId && detail?.campaign && (
        <BlastCampaignDetail
          campaign={detail.campaign}
          targets={detail.targets}
          onClose={() => setOpenCampaignId(null)}
        />
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Hapus WA massal ini?"
        message={`${confirmDelete?.nama ?? ""} dan catatan siapa saja yang sudah dikirimi akan dihapus. Pesan yang sudah terkirim di WhatsApp tidak ikut terhapus.`}
        confirmLabel="Hapus"
        danger
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
