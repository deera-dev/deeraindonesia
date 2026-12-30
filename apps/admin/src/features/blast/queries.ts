import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sampelKeys } from "../ngorder/queries";
import {
  createCampaign,
  createMessageTemplate,
  deleteCampaign,
  deleteMessageTemplate,
  fetchCampaignDetail,
  fetchCampaigns,
  fetchMessageTemplates,
  fetchTargetCountsByCampaign,
  markCampaignSelesai,
  markTargetStatus,
  updateMessageTemplate,
} from "./api";
import type { BlastTargetStatus, CampaignDetail, CreateCampaignInput } from "./schema";
import { calcProgress } from "./utils";

export const blastKeys = {
  campaigns: ["blast", "campaigns"],
  targetCounts: ["blast", "target-counts"],
  detail: (id: string) => ["blast", "campaign", id],
  templates: ["blast", "templates"],
};

export function useCampaignsQuery() {
  return useQuery({ queryKey: blastKeys.campaigns, queryFn: fetchCampaigns });
}

export function useTargetCountsQuery() {
  return useQuery({ queryKey: blastKeys.targetCounts, queryFn: fetchTargetCountsByCampaign });
}

export function useCampaignDetailQuery(campaignId: string) {
  return useQuery({
    queryKey: blastKeys.detail(campaignId),
    queryFn: () => fetchCampaignDetail(campaignId),
    enabled: !!campaignId,
  });
}

export function useCreateCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCampaignInput) => createCampaign(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: blastKeys.campaigns });
      qc.invalidateQueries({ queryKey: blastKeys.targetCounts });
    },
  });
}

export function useMarkTargetMutation(campaignId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ targetId, status }: { targetId: string; status: string }) =>
      markTargetStatus(targetId, status),
    // Another campaign can be opened while this one is saving, which would change `campaignId` below.
    onMutate: () => ({ markedIn: campaignId }),
    onSuccess: async (_, { targetId, status }, { markedIn }) => {
      const queryKey = blastKeys.detail(markedIn);
      // fetchQuery would join a read that started before this mark and bring the person back.
      await qc.cancelQueries({ queryKey });
      qc.setQueryData<CampaignDetail>(
        queryKey,
        (old) =>
          old && {
            ...old,
            targets: old.targets.map((t) =>
              t.id === targetId ? { ...t, status: status as BlastTargetStatus } : t,
            ),
          },
      );
      const detail = await qc.fetchQuery({
        queryKey,
        queryFn: () => fetchCampaignDetail(markedIn),
        staleTime: 0,
      });
      const progress = calcProgress(detail.targets);
      if (progress.selesai && detail.campaign.status !== "selesai") {
        await markCampaignSelesai(markedIn);
      }
      qc.invalidateQueries({ queryKey: blastKeys.detail(markedIn) });
      qc.invalidateQueries({ queryKey: blastKeys.campaigns });
      qc.invalidateQueries({ queryKey: blastKeys.targetCounts });
      qc.invalidateQueries({ queryKey: sampelKeys.tokoList });
    },
  });
}

export function useDeleteCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCampaign,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: blastKeys.campaigns });
      qc.invalidateQueries({ queryKey: blastKeys.targetCounts });
    },
  });
}

export function useMessageTemplatesQuery() {
  return useQuery({ queryKey: blastKeys.templates, queryFn: fetchMessageTemplates });
}

export function useCreateMessageTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMessageTemplate,
    onSuccess: () => qc.invalidateQueries({ queryKey: blastKeys.templates }),
  });
}

export function useUpdateMessageTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: { nama?: string; pesan?: string } }) =>
      updateMessageTemplate(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: blastKeys.templates }),
  });
}

export function useDeleteMessageTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMessageTemplate,
    onSuccess: () => qc.invalidateQueries({ queryKey: blastKeys.templates }),
  });
}
