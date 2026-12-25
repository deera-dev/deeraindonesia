import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("./PengirimanTab", () => ({
  default: () => <div data-testid="pengiriman-tab">PengirimanTab</div>,
}));

const { default: PengirimanPage } = await import("./PengirimanPage");

describe("PengirimanPage", () => {
  it("halaman sendiri berjudul Kirim ke Ekspedisi dan memuat daftar pengiriman", () => {
    render(<PengirimanPage />);
    expect(screen.getByRole("heading", { name: "Kirim ke Ekspedisi" })).toBeInTheDocument();
    expect(screen.getByTestId("pengiriman-tab")).toBeInTheDocument();
  });
});
