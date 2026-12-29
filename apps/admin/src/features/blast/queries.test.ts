import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryWrapper } from "../../../../../test/helpers/renderWithProviders";
import type { BlastTarget, CampaignDetail } from "./schema";

const api = vi.hoisted(() => ({
  fetchCampaignDetail: vi.fn(),
  markTargetStatus: vi.fn(),
  markCampaignSelesai: vi.fn(),
}));
vi.mock("./api", () => api);

const { useCampaignDetailQuery, useMarkTargetMutation } = await import("./queries");

let server: Record<string, string>;
const read = (): CampaignDetail => ({
  campaign: { id: "c1", status: "berjalan" } as never,
  targets: Object.entries(server).map(([id, status]) => ({ id, status }) as BlastTarget),
});

beforeEach(() => {
  server = { a: "pending", b: "pending" };
  api.fetchCampaignDetail.mockReset().mockImplementation(async () => read());
  api.markTargetStatus.mockReset().mockImplementation(async (id: string, status: string) => {
    server[id] = status;
  });
  api.markCampaignSelesai.mockReset().mockResolvedValue(undefined);
});

async function open() {
  const { result } = renderHook(
    () => ({ detail: useCampaignDetailQuery("c1"), mark: useMarkTargetMutation("c1") }),
    { wrapper: createQueryWrapper(createAppQueryClient()) },
  );
  await waitFor(() => expect(result.current.detail.isSuccess).toBe(true));
  const pending = () =>
    result.current.detail.data!.targets.filter((t) => t.status === "pending").map((t) => t.id);
  return { result, pending };
}

describe("useMarkTargetMutation, with the app's 30 s staleTime", () => {
  it("closes the campaign once the last person is marked", async () => {
    const { result } = await open();
    await act(() => result.current.mark.mutateAsync({ targetId: "a", status: "terkirim" }));
    expect(api.markCampaignSelesai).not.toHaveBeenCalled();
    await act(() => result.current.mark.mutateAsync({ targetId: "b", status: "dilewati" }));
    expect(api.markCampaignSelesai).toHaveBeenCalledWith("c1");
  });

  it("the marked person is off the list before the buttons work again", async () => {
    const { result, pending } = await open();
    let finish = () => {};
    api.fetchCampaignDetail.mockImplementation(
      () => new Promise((resolve) => (finish = () => resolve(read()))),
    );
    act(() => result.current.mark.mutate({ targetId: "a", status: "terkirim" }));
    await waitFor(() => expect(pending()).toEqual(["b"]));
    expect(result.current.mark.isPending).toBe(true);
    await waitFor(() => expect(api.fetchCampaignDetail).toHaveBeenCalledTimes(2));
    act(() => finish());
    await waitFor(() => expect(result.current.mark.isPending).toBe(false));
    expect(pending()).toEqual(["b"]);
  });

  it("an older read that is still running never brings the marked person back", async () => {
    const { result, pending } = await open();
    let finishOld = () => {};
    const old = read();
    api.fetchCampaignDetail.mockImplementationOnce(
      () => new Promise((resolve) => (finishOld = () => resolve(old))),
    );
    api.fetchCampaignDetail.mockImplementation(() => new Promise(() => {}));
    act(() => void result.current.detail.refetch());
    act(() => result.current.mark.mutate({ targetId: "a", status: "terkirim" }));
    await waitFor(() => expect(pending()).toEqual(["b"]));
    await act(async () => {
      finishOld();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(pending()).toEqual(["b"]);
  });
});
