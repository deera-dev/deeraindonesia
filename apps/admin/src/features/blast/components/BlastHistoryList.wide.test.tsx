import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

const mounted = vi.fn();
vi.mock("./BlastCampaignDetail", async () => {
  const { useEffect } = await import("react");
  return {
    default: ({ campaign }: { campaign: { nama: string } }) => {
      useEffect(() => mounted(), []);
      return <div>Detail {campaign.nama}</div>;
    },
  };
});

const CAMPAIGNS = [
  { id: "a", nama: "Promo A", status: "berjalan", product_kodes: [] },
  { id: "b", nama: "Promo B", status: "selesai", product_kodes: [] },
];
const details = { current: new Map<string, unknown>() };
vi.mock("../hooks", () => ({
  useCampaignsQuery: () => ({ data: CAMPAIGNS, isLoading: false }),
  useTargetCountsQuery: () => ({ data: {} }),
  useCampaignDetailQuery: (id: string) => ({ data: details.current.get(id) }),
  useDeleteCampaignMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const { default: BlastHistoryList } = await import("./BlastHistoryList");

afterEach(() => vi.unstubAllGlobals());

describe("BlastHistoryList on a wide screen", () => {
  it("keeps the open column while the next campaign loads, then swaps it in place", () => {
    stubScreenWidth(1440);
    details.current = new Map([["a", { campaign: CAMPAIGNS[0], targets: [] }]]);
    const { rerender } = render(<BlastHistoryList />);
    fireEvent.click(screen.getByRole("button", { name: /^Promo A/ }));
    expect(screen.getByText("Detail Promo A")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Promo B/ }));
    expect(screen.getByText("Detail Promo A")).toBeInTheDocument();
    details.current.set("b", { campaign: CAMPAIGNS[1], targets: [] });
    rerender(<BlastHistoryList />);
    expect(screen.getByText("Detail Promo B")).toBeInTheDocument();
    expect(mounted).toHaveBeenCalledTimes(1);
  });
});
