import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const searchState = { value: {} };
vi.mock("../../../shared/components/GroupChips", () => ({ default: () => null }));
vi.mock("@tanstack/react-router", () => ({ useSearch: () => searchState.value }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("../../ngorder-jadwal", () => ({ JadwalTab: () => <div>JadwalTab</div> }));
vi.mock("./PetaTab", () => ({ default: () => <div>PetaTab</div> }));
vi.mock("../hooks", () => ({
  useTokoListQuery: () => ({ data: [] }),
  distinctDaerahList: () => [],
}));

import TokoPage from "./TokoPage";

beforeEach(() => {
  searchState.value = {};
});

describe("TokoPage", () => {
  it("peta tampil di bawah judul dan tab, jadi tab Jadwal dan WA Massal tetap bisa diketuk", () => {
    render(<TokoPage />);
    const area = screen.getByTestId("peta-area");
    expect(area).toHaveClass("relative", "flex-1");
    expect(screen.getByRole("tablist").compareDocumentPosition(area)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Jadwal" }));
    expect(screen.getByText("JadwalTab")).toBeInTheDocument();
    expect(screen.getByTestId("peta-area")).toHaveClass("hidden");
  });

  it("tanpa query membuka tab Peta", () => {
    render(<TokoPage />);
    expect(screen.getByText("PetaTab")).toBeVisible();
  });

  it("?tab=jadwal langsung membuka Jadwal", () => {
    searchState.value = { tab: "jadwal" };
    render(<TokoPage />);
    expect(screen.getByText("JadwalTab")).toBeInTheDocument();
  });

  it("query tab yang tidak dikenal tetap membuka Peta", () => {
    searchState.value = { tab: "lain" };
    render(<TokoPage />);
    expect(screen.getByText("PetaTab")).toBeInTheDocument();
  });

  it("judul Ngorder dengan penjelasan satu kalimat dan tab Peta dan Jadwal", () => {
    render(<TokoPage />);
    expect(screen.getByRole("heading", { name: "Ngorder" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Peta", "Jadwal"]);
  });
});
