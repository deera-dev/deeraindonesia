import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";

const productsState = { products: [] as unknown[] };
vi.mock("../../../shared/products/hooks", () => ({ useProducts: () => productsState }));

const favState = { favoriteKodes: new Set<string>() };
vi.mock("../hooks", () => ({ useFavorites: () => favState }));

const trackEvent = vi.fn();
vi.mock("../../analytics", () => ({ trackEvent: (...args) => trackEvent(...args) }));

const { default: AskFavoritesBar } = await import("./AskFavoritesBar");

async function renderBar() {
  return renderWithRouter({
    initialPath: "/catalog",
    routes: { "/catalog": () => <AskFavoritesBar />, "/favorit": () => <div>FAVORIT-PAGE</div> },
  });
}

beforeEach(() => {
  trackEvent.mockReset();
  productsState.products = ["A", "B", "C", "D"].map((kode) => ({ kode, image: `${kode}.jpg` }));
  favState.favoriteKodes = new Set();
});

describe("AskFavoritesBar", () => {
  it("stays away until a star is on", async () => {
    await renderBar();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("asks the shop about every starred model in one message", async () => {
    favState.favoriteKodes = new Set(["A", "C", "GONE"]);
    await renderBar();
    const link = screen.getByRole("link", { name: "Tanya 2 model" });
    const href = decodeURIComponent(link.getAttribute("href") ?? "");
    expect(href).toContain("https://wa.me/62811947254?text=");
    expect(href).toMatch(/• A\n• C$/);
    fireEvent.click(link);
    expect(trackEvent).toHaveBeenCalledWith("click_wa", { place: "favorites_bar", count: 2 });
  });

  it("shows at most three photos and opens the favorites page", async () => {
    favState.favoriteKodes = new Set(["A", "B", "C", "D"]);
    const { container } = await renderBar();
    expect(container.querySelectorAll("img")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Lihat 4 favorit" }));
    await waitFor(() => expect(screen.getByText("FAVORIT-PAGE")).toBeInTheDocument());
  });
});
