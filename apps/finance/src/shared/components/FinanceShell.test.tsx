import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./FinanceBottomNav", () => ({ default: () => <div data-testid="bottom-nav" /> }));
vi.mock("./FinanceSidebar", () => ({ default: () => <div data-testid="sidebar" /> }));

import FinanceShell from "./FinanceShell";

describe("FinanceShell", () => {
  it("renders the sidebar and bottom bar around the page", () => {
    render(
      <FinanceShell>
        <p>isi halaman</p>
      </FinanceShell>,
    );
    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("bottom-nav")).toBeInTheDocument();
    expect(screen.getByText("isi halaman")).toBeInTheDocument();
  });
});
