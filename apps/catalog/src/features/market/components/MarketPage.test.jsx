import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const { trackEvent, usePublicProducts } = vi.hoisted(() => ({ trackEvent: vi.fn(), usePublicProducts: vi.fn() }));
vi.mock("../../analytics", () => ({ trackEvent }));
vi.mock("@deera/shared/features/products/hooks", () => ({ usePublicProducts }));

const { default: MarketPage } = await import("./MarketPage");

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/pasar/:slug" element={<MarketPage />} />
        <Route path="/catalog" element={<div>CATALOG-PAGE</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("MarketPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePublicProducts.mockReturnValue({ products: [] });
  });

  it("shows the address, hours and wholesale terms, and sets the page title", () => {
    renderAt("/pasar/tasik-cideng");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Grosir Gamis di Pasar Tasik Cideng, Jakarta");
    expect(screen.getByText("Buka: 03.00 – 12.00 WIB · Senin & Kamis")).toBeInTheDocument();
    expect(screen.getByText("Beli per Seri")).toBeInTheDocument();
    expect(document.title).toBe("Grosir Gamis Pasar Tasik Cideng, Jakarta | Deera Indonesia");
    expect(screen.queryByText("Model Terbaru")).toBeNull();
  });

  it("links to the newest models that have a photo", () => {
    usePublicProducts.mockReturnValue({
      products: [
        { kode: "D-107-TEN", nama: "TENCEL", image: "a.jpg", created_at: "2026-12-01", variants: [{ size: "Midi" }] },
        { kode: "D-108-QUE", nama: "QUEEN", image: null, created_at: "2026-12-02" },
      ],
    });
    renderAt("/pasar/tegalgubug");
    expect(screen.getByAltText("Gamis Midi Tencel D-107-TEN").closest("a")).toHaveAttribute("href", "/code/D-107-TEN");
    expect(screen.queryByText("D-108-QUE")).toBeNull();
  });

  it("opens WhatsApp with the market name and links to the other market", () => {
    renderAt("/pasar/tegalgubug");
    const link = screen.getByText("Hubungi via WhatsApp").closest("a");
    expect(link.href).toContain("https://wa.me/62811947254");
    expect(decodeURIComponent(link.href)).toContain("Pasar Sandang Tegalgubug");
    fireEvent.click(link);
    expect(trackEvent).toHaveBeenCalledWith("click_wa", { place: "market_tegalgubug" });
    expect(screen.getByText(/Pasar Tasik Cideng · Senin & Kamis/)).toHaveAttribute("href", "/pasar/tasik-cideng");
  });

  it("redirects an unknown market to the catalog", () => {
    renderAt("/pasar/lain");
    expect(screen.getByText("CATALOG-PAGE")).toBeInTheDocument();
  });
});
