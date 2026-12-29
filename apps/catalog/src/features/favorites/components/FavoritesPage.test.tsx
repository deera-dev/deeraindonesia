import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";

const productsState = { products: [] as unknown[], loading: false };
vi.mock("../../../shared/products/hooks", () => ({
  useProducts: () => productsState,
}));

const favState = { favoriteKodes: new Set(), toggle: vi.fn(), clear: vi.fn(), count: 0 };
vi.mock("../hooks", () => ({
  useFavorites: () => favState,
}));

const trackEvent = vi.fn();
vi.mock("../../analytics", () => ({ trackEvent: (...args) => trackEvent(...args) }));

const shareFavoritesViaWA = vi.fn().mockResolvedValue({ method: "share-file" });
vi.mock("../utils", () => ({
  shareFavoritesViaWA: (...args) => shareFavoritesViaWA(...args),
}));

const { default: FavoritesPage } = await import("./FavoritesPage");

async function renderPage() {
  return renderWithRouter({
    initialPath: "/favorit",
    routes: { "/favorit": FavoritesPage },
  });
}

beforeEach(() => {
  productsState.products = [];
  productsState.loading = false;
  favState.favoriteKodes = new Set();
  favState.count = 0;
  favState.toggle.mockReset();
  favState.clear.mockReset();
  trackEvent.mockReset();
  shareFavoritesViaWA.mockReset().mockResolvedValue({ method: "share-file" });
});

describe("FavoritesPage", () => {
  it("menampilkan MEMUAT saat loading", async () => {
    productsState.loading = true;
    await renderPage();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("menampilkan pesan kosong & link Jelajahi Katalog saat belum ada favorit", async () => {
    await renderPage();
    expect(screen.getByText(/Belum ada produk favorit/)).toBeInTheDocument();
    expect(screen.getByText("Jelajahi Katalog")).toHaveAttribute("href", "/catalog");
  });

  it("hanya menampilkan produk yang ada di favoriteKodes", async () => {
    productsState.products = [
      { kode: "A", image: "a.jpg" },
      { kode: "B", image: "b.jpg" },
    ];
    favState.favoriteKodes = new Set(["A"]);
    favState.count = 1;
    await renderPage();
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.queryByText("B")).toBeNull();
    expect(screen.getByText("1 favorit")).toBeInTheDocument();
  });

  it("klik bintang pada kartu memanggil toggle(kode)", async () => {
    productsState.products = [{ kode: "A", image: "a.jpg" }];
    favState.favoriteKodes = new Set(["A"]);
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Hapus A dari favorit" }));
    expect(favState.toggle).toHaveBeenCalledWith("A");
  });

  it("klik Share memanggil shareFavoritesViaWA dengan daftar produk favorit", async () => {
    productsState.products = [
      { kode: "A", image: "a.jpg" },
      { kode: "B", image: "b.jpg" },
    ];
    favState.favoriteKodes = new Set(["A", "B"]);
    await renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Bagikan 2 produk" }));
    expect(shareFavoritesViaWA).toHaveBeenCalledWith([
      { kode: "A", image: "a.jpg" },
      { kode: "B", image: "b.jpg" },
    ]);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Bagikan 2 produk" })).toBeEnabled(),
    );
  });

  it("Hapus Semua minta konfirmasi dulu, baru memanggil clear()", async () => {
    productsState.products = [{ kode: "A", image: "a.jpg" }];
    favState.favoriteKodes = new Set(["A"]);
    await renderPage();
    fireEvent.click(screen.getByText("Hapus Semua"));
    expect(favState.clear).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog", { name: "Hapus semua favorit?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus Semua" }));
    expect(favState.clear).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("batal di konfirmasi tidak menghapus favorit", async () => {
    productsState.products = [{ kode: "A", image: "a.jpg" }];
    favState.favoriteKodes = new Set(["A"]);
    await renderPage();
    fireEvent.click(screen.getByText("Hapus Semua"));
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(favState.clear).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("tombol utama mengirim semua kode ke nomor Deera dalam satu pesan", async () => {
    productsState.products = [
      { kode: "A", image: "a.jpg" },
      { kode: "B", image: "b.jpg" },
    ];
    favState.favoriteKodes = new Set(["A", "B"]);
    await renderPage();

    const link = screen.getByRole("link", { name: "Tanya 2 model" });
    const href = decodeURIComponent(link.getAttribute("href") ?? "");
    expect(href).toContain("https://wa.me/62811947254?text=");
    expect(href).toMatch(/untuk 2 model:\n• A\n• B$/);
    fireEvent.click(link);
    expect(trackEvent).toHaveBeenCalledWith("click_wa", { place: "favorites", count: 2 });
  });

  it("kode yang sudah tidak ada di katalog tidak ikut dihitung", async () => {
    productsState.products = [{ kode: "A", image: "a.jpg" }];
    favState.favoriteKodes = new Set(["A", "SUDAH-DIHAPUS"]);
    favState.count = 2;
    await renderPage();
    expect(screen.getByText("1 favorit")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Tanya 1 model" });
    expect(link.getAttribute("href")).not.toContain("DIHAPUS");
  });
});
