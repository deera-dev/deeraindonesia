import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("./BlastPanel", () => ({ default: () => <div>BlastPanel</div> }));

const { default: WaMassalPage } = await import("./WaMassalPage");

describe("WaMassalPage", () => {
  it("halaman sendiri berjudul WA Massal dan memuat panel WA Massal", () => {
    render(<WaMassalPage />);
    expect(screen.getByRole("heading", { name: "WA Massal" })).toBeInTheDocument();
    expect(screen.getByText("BlastPanel")).toBeInTheDocument();
  });
});
