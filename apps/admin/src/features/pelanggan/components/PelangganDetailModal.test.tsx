import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: () => ({ products: [] }) }));
vi.mock("../hooks", () => ({ useSalesByPelanggan: () => ({ sales: [], loading: false }) }));

const { default: PelangganDetailModal } = await import("./PelangganDetailModal");

const orang = (no_hp: string | null) =>
  ({ id: "1", nama: "Bu Ani", no_hp, alamat: null, updated_at: "" }) as never;

describe("PelangganDetailModal", () => {
  it("tombol Chat di WA menempel di bawah", () => {
    render(<PelangganDetailModal pelanggan={orang("0812")} onClose={() => {}} />);
    const link = screen.getByRole("link", { name: "WA Bu Ani" });
    expect(link).toHaveTextContent("Chat di WA");
    expect(link).toHaveAttribute("href", "https://wa.me/62812?text=Halo%20Bu%20Ani");
  });

  it("tanpa nomor tidak ada tombol WA", () => {
    render(<PelangganDetailModal pelanggan={orang(null)} onClose={() => {}} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
