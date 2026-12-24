import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const searchState = { value: {} };
vi.mock("@tanstack/react-router", () => ({ useSearch: () => searchState.value }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("../../blast", () => ({ BlastPanel: () => <div>BlastPanel</div> }));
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
  it("tanpa query membuka tab Peta", () => {
    render(<TokoPage />);
    expect(screen.getByText("PetaTab")).toBeVisible();
    expect(screen.queryByText("BlastPanel")).not.toBeInTheDocument();
  });

  it("?tab=blast langsung membuka Blast", () => {
    searchState.value = { tab: "blast" };
    render(<TokoPage />);
    expect(screen.getByText("BlastPanel")).toBeInTheDocument();
    expect(screen.queryByText("PetaTab")).not.toBeInTheDocument();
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

  it("klik tab Blast berpindah tab", () => {
    render(<TokoPage />);
    fireEvent.click(screen.getByRole("button", { name: "Blast" }));
    expect(screen.getByText("BlastPanel")).toBeInTheDocument();
  });
});
