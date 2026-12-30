import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../../test/helpers/screenWidth";

vi.mock("../../hooks", async () => ({
  ...(await import("../../../../../../../test/helpers/analyticsHooks")).reportHooks,
  useAnalyticsMarkets: () => ({
    loading: false,
    markets: ["cideng", "gudang"].map((location) => ({
      location,
      revenue: 3000000,
      profit: 700000,
      qty: 15,
      customer: 5,
    })),
  }),
}));
vi.mock("./MarketDetailPanel", () => ({
  default: ({ market }: { market: string }) => <p>Detail: {market}</p>,
}));

const { default: MarketsTab } = await import("./MarketsTab");

afterEach(() => vi.unstubAllGlobals());

describe("MarketsTab on a wide screen", () => {
  it("opens one detail under the cards and swaps it for another market", () => {
    stubScreenWidth(1440);
    render(<MarketsTab />);
    fireEvent.click(screen.getByRole("button", { name: /Cideng/ }));
    expect(screen.getByText("Detail: cideng")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cideng" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Gudang/ }));
    expect(screen.getAllByText(/^Detail: /)).toHaveLength(1);
    expect(screen.getByText("Detail: gudang")).toBeInTheDocument();
  });
});
