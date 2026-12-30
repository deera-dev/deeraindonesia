import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { createQueryWrapper } from "../../../../../test/helpers/renderWithProviders";
import type { CampaignDetail } from "./schema";

const api = vi.hoisted(() => ({
  fetchCampaignDetail: vi.fn(),
  markTargetStatus: vi.fn(),
  markCampaignSelesai: vi.fn(),
}));
vi.mock("./api", () => api);

const { useCampaignDetailQuery, useMarkTargetMutation } = await import("./queries");

it("a mark that is still saving belongs to its own campaign after another one is opened", async () => {
  let status = "pending";
  api.fetchCampaignDetail.mockImplementation(
    async (id: string) =>
      ({
        campaign: { id, status: "berjalan" },
        targets: [{ id: `${id}-1`, status: id === "c1" ? status : "pending" }],
      }) as unknown as CampaignDetail,
  );
  let saved = () => {};
  api.markTargetStatus.mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        saved = () => {
          status = "terkirim";
          resolve();
        };
      }),
  );
  const { result, rerender } = renderHook(
    ({ id }) => ({ detail: useCampaignDetailQuery(id), mark: useMarkTargetMutation(id) }),
    { wrapper: createQueryWrapper(createAppQueryClient()), initialProps: { id: "c1" } },
  );
  await waitFor(() => expect(result.current.detail.isSuccess).toBe(true));
  act(() => result.current.mark.mutate({ targetId: "c1-1", status: "terkirim" }));
  await waitFor(() => expect(api.markTargetStatus).toHaveBeenCalled());
  rerender({ id: "c2" });
  act(() => saved());
  await waitFor(() => expect(api.markCampaignSelesai).toHaveBeenCalledWith("c1"));
  rerender({ id: "c1" });
  expect(result.current.detail.data?.targets[0]?.status).toBe("terkirim");
});
