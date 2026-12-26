import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockUseFalAccount = vi.fn();
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, useFalAccount: () => mockUseFalAccount() };
});

import { FalCreditCard } from "./FalCreditCard";

beforeEach(() => mockUseFalAccount.mockReset());

describe("FalCreditCard", () => {
  it("shows the balance and this month's real spend", () => {
    mockUseFalAccount.mockReturnValue({
      account: { balanceUsd: 12.4, currency: "USD", monthCostUsd: 3.25, checkedAt: "x" },
      loading: false,
      error: null,
    });
    render(<FalCreditCard />);
    expect(screen.getByText("$12.40")).toBeInTheDocument();
    expect(screen.getByText(/Sekitar Rp 221\.960/)).toBeInTheDocument();
    expect(screen.getByText(/menurut fal\.ai: \$3\.25/)).toBeInTheDocument();
  });

  it("shows loading and the reason it can't be read", () => {
    mockUseFalAccount.mockReturnValue({ account: null, loading: true, error: null });
    const { rerender } = render(<FalCreditCard />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
    mockUseFalAccount.mockReturnValue({
      account: null,
      loading: false,
      error: new Error("Kunci billing fal.ai belum dipasang di server."),
    });
    rerender(<FalCreditCard />);
    expect(screen.getByText("Kunci billing fal.ai belum dipasang di server.")).toBeInTheDocument();
  });
});
