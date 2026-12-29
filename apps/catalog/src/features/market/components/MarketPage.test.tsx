import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";

const { trackEvent, useProducts } = vi.hoisted(() => ({
  trackEvent: vi.fn(),
  useProducts: vi.fn(),
}));
vi.mock("../../analytics", () => ({ trackEvent }));
vi.mock("../../../shared/products/hooks", () => ({ useProducts }));

const { default: MarketPage } = await import("./MarketPage");

async function renderAt(path) {
  return renderWithRouter({
    initialPath: path,
    routes: { "/pasar/$slug": MarketPage, "/catalog": () => <div>CATALOG-PAGE</div> },
  });
}

describe("MarketPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProducts.mockReturnValue({ products: [] });
  });

  it("shows the address, hours and wholesale terms, and sets the page title", async () => {
    await renderAt("/pasar/tasik-cideng");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Grosir Gamis di Pasar Tasik Cideng, Jakarta",
    );
    expect(screen.getByText("Buka: 03.00 – 12.00 WIB · Senin & Kamis")).toBeInTheDocument();
    expect(screen.getByText("Beli per Seri")).toBeInTheDocument();
    expect(document.title).toBe("Grosir Gamis Pasar Tasik Cideng, Jakarta | Deera Indonesia");
    expect(screen.queryByText("Model Terbaru")).toBeNull();
  });

  it("links to the newest models that have a photo", async () => {
    useProducts.mockReturnValue({
      products: [
        {
          kode: "D-107-TEN",
          bahan: "TENCEL",
          image: "a.jpg",
          created_at: "2026-12-01",
          variants: [{ size: "Midi" }],
        },
        { kode: "D-108-QUE", image: null, created_at: "2026-12-02" },
      ],
    });
    await renderAt("/pasar/tegalgubug");
    expect(screen.getByAltText("Gamis Midi Tencel D-107-TEN").closest("a")).toHaveAttribute(
      "href",
      "/code/D-107-TEN",
    );
    expect(screen.queryByText("D-108-QUE")).toBeNull();
  });

  it("opens WhatsApp with the market name and links to the other market", async () => {
    await renderAt("/pasar/tegalgubug");
    const link = screen.getByText("Tanya via WhatsApp").closest("a")!;
    expect(link.href).toContain("https://wa.me/62811947254");
    expect(decodeURIComponent(link.href)).toContain("Pasar Sandang Tegalgubug");
    fireEvent.click(link);
    expect(trackEvent).toHaveBeenCalledWith("click_wa", { place: "market_tegalgubug" });
    expect(screen.getByText(/Pasar Tasik Cideng · Senin & Kamis/)).toHaveAttribute(
      "href",
      "/pasar/tasik-cideng",
    );
  });

  it("puts the address, the map and WhatsApp before everything else", async () => {
    await renderAt("/pasar/tasik-cideng");
    const card = screen.getByRole("region", { name: "Alamat dan jam buka" });
    expect(card).toHaveTextContent("Samping Pom Bensin");
    const map = screen.getByRole("link", { name: "Buka di Maps" });
    expect(card).toContainElement(map);
    expect(card).toContainElement(screen.getByRole("link", { name: "Tanya via WhatsApp" }));
    expect(map).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=Pasar%20Tasik%20Cideng%2C%20Jakarta%20Pusat",
    );
    expect(
      card.compareDocumentPosition(screen.getByText("Ketentuan Grosir")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("redirects an unknown market to the catalog", async () => {
    await renderAt("/pasar/lain");
    expect(await screen.findByText("CATALOG-PAGE")).toBeInTheDocument();
  });
});
