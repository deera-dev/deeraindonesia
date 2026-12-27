import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("./GlobalFilterBar", () => ({ default: () => <div data-testid="filter-bar" /> }));
vi.mock("./kota/KotaTab", () => ({ default: () => <div data-testid="kota-tab" /> }));

import AnalyticsPage from "./AnalyticsPage";

beforeEach(() => vi.clearAllMocks());

describe("AnalyticsPage", () => {
  it("menampilkan judul Dasbor", () => {
    render(<AnalyticsPage />);
    expect(screen.getByText("Dasbor")).toBeInTheDocument();
  });

  it("menampilkan filter periode", () => {
    render(<AnalyticsPage />);
    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
  });

  it("menampilkan Kota Deera sebagai isi utama, tanpa deretan tab", () => {
    render(<AnalyticsPage />);
    expect(screen.getByTestId("kota-tab")).toBeInTheDocument();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
  });
});
